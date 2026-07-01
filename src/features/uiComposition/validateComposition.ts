import {
  componentCompositionsForProfile,
  componentSlotManifest,
  stockDetailScopeDecision,
  stockDetailCompositionForProfile,
  surfaceCapabilityMatrix,
} from "@/features/uiComposition/componentSlotManifest";
import type {
  ComponentCompositions,
  ComponentComposition,
  ComponentSlotId,
  ComponentSurfaceId,
  UICopyMode,
  UIDensity,
  UIOperation,
  UIScope,
  UIScopeDecision,
  UserProfile,
} from "@/types/domain";

const densities: UIDensity[] = ["SIMPLE", "NORMAL", "COMPACT"];
const copyModes: UICopyMode[] = ["BEGINNER", "BALANCED", "EXPERT"];
const scopes: UIScope[] = [
  "GLOBAL_DASHBOARD",
  "DASHBOARD_SECTION",
  "MODAL.STOCK_DETAIL",
  "MODAL.RISK",
  "MODAL.COMPARISON",
  "SLOT",
];
const operations: UIOperation[] = [
  "REORDER",
  "SHOW_HIDE",
  "CHANGE_DENSITY",
  "CHANGE_COPY_MODE",
  "GENERATE_BLOCK",
];

function isKnownSurface(surface: string | undefined): surface is ComponentSurfaceId {
  return Boolean(surface && surface in componentSlotManifest);
}

function uniqueKnownSlots(slots: ComponentSlotId[] | undefined, knownSlots: ComponentSlotId[]) {
  const known = new Set(knownSlots);
  const seen = new Set<ComponentSlotId>();
  return (slots ?? []).filter((slot) => {
    if (!known.has(slot) || seen.has(slot)) return false;
    seen.add(slot);
    return true;
  });
}

function withMissingFallbackSlots(slots: ComponentSlotId[], fallbackSlots: ComponentSlotId[]) {
  return [...slots, ...fallbackSlots.filter((slot) => !slots.includes(slot))];
}

function safeReason(reason: string | undefined, fallbackReason: string | undefined) {
  const source = reason ?? fallbackReason;
  if (!source) return undefined;
  return source.slice(0, 140);
}

function sanitizeScopeDecision(
  decision: Partial<UIScopeDecision> | undefined,
  fallback: UIScopeDecision,
  surface: ComponentSurfaceId,
  knownSlots: ComponentSlotId[],
): UIScopeDecision {
  const capability = surfaceCapabilityMatrix[surface];

  if (!decision) {
    return fallback;
  }

  const scope = decision.scope && scopes.includes(decision.scope) ? decision.scope : fallback.scope;
  const operation =
    decision.operation && operations.includes(decision.operation)
      ? decision.operation
      : fallback.operation;
  const confidence =
    typeof decision.confidence === "number" && Number.isFinite(decision.confidence)
      ? Math.max(0, Math.min(1, decision.confidence))
      : fallback.confidence;
  const slot = decision.slot && knownSlots.includes(decision.slot) ? decision.slot : undefined;

  const isAllowed =
    decision.surface === surface &&
    capability.allowedScopes.includes(scope) &&
    capability.allowedOperations.includes(operation) &&
    confidence >= capability.minConfidence &&
    decision.requiresClarification === false &&
    (scope !== "SLOT" || Boolean(slot));

  if (!isAllowed) {
    return fallback;
  }

  return {
    scope,
    surface,
    slot,
    operation,
    confidence,
    requiresClarification: false,
    reason: safeReason(decision.reason, fallback.reason) ?? fallback.reason,
  };
}

export function sanitizeComponentComposition(
  composition: Partial<ComponentComposition> | undefined,
  fallback: ComponentComposition,
): ComponentComposition {
  const surface = isKnownSurface(composition?.surface) ? composition.surface : fallback.surface;
  const manifest = componentSlotManifest[surface];
  const knownSlots = manifest.slots.map((slot) => slot.id);

  const slotOrder = withMissingFallbackSlots(
    uniqueKnownSlots(composition?.slotOrder, knownSlots),
    fallback.slotOrder,
  );
  const visibleSlots = uniqueKnownSlots(composition?.visibleSlots, knownSlots);

  return {
    surface,
    scopeDecision: sanitizeScopeDecision(
      composition?.scopeDecision,
      fallback.scopeDecision ?? stockDetailScopeDecision(),
      surface,
      knownSlots,
    ),
    slotOrder: slotOrder.length > 0 ? slotOrder : fallback.slotOrder,
    visibleSlots: visibleSlots.length > 0 ? visibleSlots : fallback.visibleSlots,
    density: composition?.density && densities.includes(composition.density) ? composition.density : fallback.density,
    copyMode:
      composition?.copyMode && copyModes.includes(composition.copyMode)
        ? composition.copyMode
        : fallback.copyMode,
    blocks: undefined,
    reason: safeReason(composition?.reason, fallback.reason),
  };
}

export function sanitizeComponentCompositions(
  compositions: ComponentCompositions | undefined,
  profile: UserProfile,
): ComponentCompositions {
  const fallback = componentCompositionsForProfile(profile);
  return {
    "MODAL.STOCK_DETAIL": sanitizeComponentComposition(
      compositions?.["MODAL.STOCK_DETAIL"],
      fallback["MODAL.STOCK_DETAIL"] ?? stockDetailCompositionForProfile(profile),
    ),
  };
}
