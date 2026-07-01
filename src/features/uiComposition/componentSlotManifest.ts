import { resolveDefaultPreset } from "@/features/dashboard/presets";
import type {
  ComponentCompositions,
  ComponentComposition,
  ComponentSlotId,
  ComponentSurfaceId,
  StockDetailSlotId,
  UICopyMode,
  UIDensity,
  UIOperation,
  UIScope,
  UIScopeDecision,
  UIBlock,
  UserProfile,
} from "@/types/domain";

export type ComponentSlotRegion = "MAIN" | "SIDE" | "FOOTER";

export type ComponentSlotDefinition = {
  id: ComponentSlotId;
  label: string;
  region: ComponentSlotRegion;
  allowedBlockKinds: UIBlock["kind"][];
};

export type ComponentSurfaceManifest = {
  id: ComponentSurfaceId;
  label: string;
  slots: ComponentSlotDefinition[];
};

export type SurfaceCapability = {
  surface: ComponentSurfaceId;
  allowedScopes: UIScope[];
  allowedOperations: UIOperation[];
  allowedSlots: ComponentSlotId[];
  minConfidence: number;
};

export const stockDetailSlotOrder: StockDetailSlotId[] = [
  "PRICE_SUMMARY",
  "PRICE_CHART",
  "AI_SUMMARY",
  "BEGINNER_EXPLANATION",
  "NEWS_IMPACT",
  "NEWS_LIST",
  "FINANCIAL_METRICS",
  "MOMENTUM_METRICS",
  "HOLDING_CONTEXT",
  "PROFILE_FIT",
  "ACTION_BUTTONS",
  "DATA_NOTICE",
];

export const stockDetailSlotDefinitions: Record<StockDetailSlotId, ComponentSlotDefinition> = {
  PRICE_SUMMARY: {
    id: "PRICE_SUMMARY",
    label: "Price summary",
    region: "MAIN",
    allowedBlockKinds: ["metricGrid", "insight"],
  },
  PRICE_CHART: {
    id: "PRICE_CHART",
    label: "Price chart",
    region: "MAIN",
    allowedBlockKinds: [],
  },
  AI_SUMMARY: {
    id: "AI_SUMMARY",
    label: "AI summary",
    region: "MAIN",
    allowedBlockKinds: ["insight"],
  },
  BEGINNER_EXPLANATION: {
    id: "BEGINNER_EXPLANATION",
    label: "Beginner explanation",
    region: "MAIN",
    allowedBlockKinds: ["insight"],
  },
  NEWS_IMPACT: {
    id: "NEWS_IMPACT",
    label: "News impact",
    region: "MAIN",
    allowedBlockKinds: ["insight", "checklist"],
  },
  NEWS_LIST: {
    id: "NEWS_LIST",
    label: "News list",
    region: "MAIN",
    allowedBlockKinds: ["newsList"],
  },
  FINANCIAL_METRICS: {
    id: "FINANCIAL_METRICS",
    label: "Financial metrics",
    region: "SIDE",
    allowedBlockKinds: ["metricGrid"],
  },
  MOMENTUM_METRICS: {
    id: "MOMENTUM_METRICS",
    label: "Momentum metrics",
    region: "SIDE",
    allowedBlockKinds: ["metricGrid"],
  },
  HOLDING_CONTEXT: {
    id: "HOLDING_CONTEXT",
    label: "Holding context",
    region: "SIDE",
    allowedBlockKinds: ["insight", "metricGrid"],
  },
  PROFILE_FIT: {
    id: "PROFILE_FIT",
    label: "Profile fit",
    region: "SIDE",
    allowedBlockKinds: ["insight", "checklist"],
  },
  ACTION_BUTTONS: {
    id: "ACTION_BUTTONS",
    label: "Action buttons",
    region: "SIDE",
    allowedBlockKinds: ["actionGroup"],
  },
  DATA_NOTICE: {
    id: "DATA_NOTICE",
    label: "Data notice",
    region: "FOOTER",
    allowedBlockKinds: ["dataNotice"],
  },
};

export const componentSlotManifest: Record<ComponentSurfaceId, ComponentSurfaceManifest> = {
  "MODAL.STOCK_DETAIL": {
    id: "MODAL.STOCK_DETAIL",
    label: "Stock detail modal",
    slots: stockDetailSlotOrder.map((slot) => stockDetailSlotDefinitions[slot]),
  },
};

export const surfaceCapabilityMatrix: Record<ComponentSurfaceId, SurfaceCapability> = {
  "MODAL.STOCK_DETAIL": {
    surface: "MODAL.STOCK_DETAIL",
    allowedScopes: ["MODAL.STOCK_DETAIL", "SLOT"],
    allowedOperations: [
      "REORDER",
      "SHOW_HIDE",
      "CHANGE_DENSITY",
      "CHANGE_COPY_MODE",
      "GENERATE_BLOCK",
    ],
    allowedSlots: stockDetailSlotOrder,
    minConfidence: 0.6,
  },
};

export function stockDetailScopeDecision(
  operation: UIOperation = "SHOW_HIDE",
  reason = "profile-based stock detail slots",
): UIScopeDecision {
  return {
    scope: "MODAL.STOCK_DETAIL",
    surface: "MODAL.STOCK_DETAIL",
    operation,
    confidence: 0.95,
    requiresClarification: false,
    reason,
  };
}

function copyModeForProfile(profile: UserProfile): UICopyMode {
  if (profile.skillLevel === "BEGINNER") return "BEGINNER";
  if (profile.skillLevel === "EXPERT") return "EXPERT";
  return "BALANCED";
}

function densityForProfile(profile: UserProfile): UIDensity {
  if (profile.uiDensity === "SIMPLE") return "SIMPLE";
  if (profile.uiDensity === "DETAILED") return "COMPACT";
  return "NORMAL";
}

function stockDetailVisibleSlotsForProfile(profile: UserProfile): StockDetailSlotId[] {
  const preset = resolveDefaultPreset(profile);

  if (profile.skillLevel === "BEGINNER") {
    return [
      "PRICE_SUMMARY",
      "BEGINNER_EXPLANATION",
      "PROFILE_FIT",
      "NEWS_IMPACT",
      "HOLDING_CONTEXT",
      "ACTION_BUTTONS",
      "DATA_NOTICE",
    ];
  }

  if (profile.skillLevel === "EXPERT" || preset === "EXPERT_TRADING") {
    return [
      "PRICE_SUMMARY",
      "PRICE_CHART",
      "MOMENTUM_METRICS",
      "FINANCIAL_METRICS",
      "NEWS_LIST",
      "ACTION_BUTTONS",
      "DATA_NOTICE",
    ];
  }

  if (profile.investmentHorizon === "LONG" || profile.riskProfile === "SAFE") {
    return [
      "PRICE_SUMMARY",
      "PRICE_CHART",
      "AI_SUMMARY",
      "FINANCIAL_METRICS",
      "PROFILE_FIT",
      "NEWS_IMPACT",
      "ACTION_BUTTONS",
      "DATA_NOTICE",
    ];
  }

  if (profile.investmentHorizon === "SHORT" || profile.riskProfile === "AGGRESSIVE") {
    return [
      "PRICE_SUMMARY",
      "PRICE_CHART",
      "NEWS_IMPACT",
      "NEWS_LIST",
      "MOMENTUM_METRICS",
      "ACTION_BUTTONS",
      "DATA_NOTICE",
    ];
  }

  return [
    "PRICE_SUMMARY",
    "PRICE_CHART",
    "AI_SUMMARY",
    "PROFILE_FIT",
    "NEWS_IMPACT",
    "FINANCIAL_METRICS",
    "ACTION_BUTTONS",
    "DATA_NOTICE",
  ];
}

export function stockDetailCompositionForProfile(
  profile: UserProfile,
  reason = "profile-based stock detail slots",
): ComponentComposition {
  const visibleSlots = stockDetailVisibleSlotsForProfile(profile);
  const prioritySlots = [...visibleSlots, ...stockDetailSlotOrder.filter((slot) => !visibleSlots.includes(slot))];

  return {
    surface: "MODAL.STOCK_DETAIL",
    scopeDecision: stockDetailScopeDecision("SHOW_HIDE", reason),
    slotOrder: prioritySlots,
    visibleSlots,
    density: densityForProfile(profile),
    copyMode: copyModeForProfile(profile),
    reason,
  };
}

export function componentCompositionsForProfile(profile: UserProfile): ComponentCompositions {
  return {
    "MODAL.STOCK_DETAIL": stockDetailCompositionForProfile(profile),
  };
}
