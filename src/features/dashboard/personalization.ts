import { resolveDefaultPreset } from "@/features/dashboard/presets";
import type {
  DashboardSectionId,
  LayoutPreset,
  UIAccentTone,
  UIBackgroundTone,
  UICardTone,
  UIDensity,
  UIEmphasis,
  UIFontScale,
  UIPersonalization,
  UserProfile,
} from "@/types/domain";

export const dashboardSections: DashboardSectionId[] = [
  "ASSET_SUMMARY",
  "PORTFOLIO",
  "RECOMMENDATIONS",
  "WATCHLIST",
  "MARKET",
];

const presetSectionOrder: Record<LayoutPreset, DashboardSectionId[]> = {
  BEGINNER_SAFE: ["ASSET_SUMMARY", "PORTFOLIO", "RECOMMENDATIONS", "WATCHLIST", "MARKET"],
  BEGINNER_GROWTH: ["ASSET_SUMMARY", "PORTFOLIO", "RECOMMENDATIONS", "WATCHLIST", "MARKET"],
  BALANCED_DASHBOARD: ["ASSET_SUMMARY", "PORTFOLIO", "RECOMMENDATIONS", "WATCHLIST", "MARKET"],
  NEWS_MOMENTUM: ["ASSET_SUMMARY", "PORTFOLIO", "RECOMMENDATIONS", "WATCHLIST", "MARKET"],
  FUNDAMENTAL_INVESTOR: ["ASSET_SUMMARY", "PORTFOLIO", "RECOMMENDATIONS", "WATCHLIST", "MARKET"],
  EXPERT_TRADING: ["ASSET_SUMMARY", "PORTFOLIO", "RECOMMENDATIONS", "WATCHLIST", "MARKET"],
};

function densityFor(profile: UserProfile, preset: LayoutPreset): UIDensity {
  if (profile.uiDensity === "SIMPLE") return "SIMPLE";
  if (profile.uiDensity === "DETAILED" || preset === "EXPERT_TRADING") return "COMPACT";
  return "NORMAL";
}

function fontScaleFor(profile: UserProfile): UIFontScale {
  return profile.accessibilityMode === "LARGE_TEXT" ? "LARGE" : "NORMAL";
}

function accentFor(profile: UserProfile, preset: LayoutPreset): UIAccentTone {
  if (preset === "EXPERT_TRADING") return "SLATE";
  if (preset === "NEWS_MOMENTUM" || profile.riskProfile === "AGGRESSIVE") return "AMBER";
  if (preset === "FUNDAMENTAL_INVESTOR" || profile.riskProfile === "SAFE") return "GREEN";
  return "BLUE";
}

function backgroundFor(profile: UserProfile, preset: LayoutPreset): UIBackgroundTone {
  if (profile.accessibilityMode === "HIGH_CONTRAST" || preset === "EXPERT_TRADING") return "DARK";
  if (preset === "NEWS_MOMENTUM" || profile.riskProfile === "AGGRESSIVE") return "WARM";
  if (preset === "FUNDAMENTAL_INVESTOR" || profile.riskProfile === "SAFE") return "COOL";
  return "SOFT";
}

function cardToneFor(profile: UserProfile, preset: LayoutPreset): UICardTone {
  if (profile.uiDensity === "SIMPLE") return "PLAIN";
  if (preset === "EXPERT_TRADING" || profile.uiDensity === "DETAILED") return "ELEVATED";
  return "TINTED";
}

type PersistedDashboardSectionId =
  | DashboardSectionId
  | "STATUS"
  | "MY_STOCKS_SUMMARY"
  | "MARKET_SIGNALS"
  | "AI_BRIEF"
  | "PROFILE_MODE";

function isDashboardSection(section: string): section is DashboardSectionId {
  return dashboardSections.includes(section as DashboardSectionId);
}

function uniqueKnownSections(sections: readonly string[]) {
  const seen = new Set<DashboardSectionId>();
  const migrated = sections.flatMap((section): DashboardSectionId[] => {
    const persisted = section as PersistedDashboardSectionId;
    if (persisted === "STATUS") return ["ASSET_SUMMARY", "PORTFOLIO"];
    if (persisted === "MY_STOCKS_SUMMARY") return ["WATCHLIST"];
    if (persisted === "MARKET_SIGNALS") return ["MARKET"];
    if (persisted === "AI_BRIEF" || persisted === "PROFILE_MODE") {
      return [];
    }
    return isDashboardSection(persisted) ? [persisted] : [];
  });
  return migrated.filter((section) => {
    if (seen.has(section)) return false;
    seen.add(section);
    return true;
  });
}

function sanitizeBackgroundTone(value: UIBackgroundTone | undefined, fallback: UIBackgroundTone) {
  return value && ["SOFT", "WHITE", "DARK", "WARM", "COOL"].includes(value) ? value : fallback;
}

function sanitizeCardTone(value: UICardTone | undefined, fallback: UICardTone) {
  return value && ["PLAIN", "TINTED", "ELEVATED"].includes(value) ? value : fallback;
}

function sanitizeSectionEmphasis(
  value: Partial<Record<DashboardSectionId, UIEmphasis>> | undefined,
  fallback: Partial<Record<DashboardSectionId, UIEmphasis>>,
) {
  const result: Partial<Record<DashboardSectionId, UIEmphasis>> = {};
  const source = value ?? fallback;
  for (const section of dashboardSections) {
    const emphasis = source[section];
    if (emphasis && ["LOW", "NORMAL", "HIGH"].includes(emphasis)) {
      result[section] = emphasis;
    }
  }
  return result;
}

export function sanitizeUIPersonalization(
  personalization: Partial<UIPersonalization> | undefined,
  fallback: UIPersonalization,
): UIPersonalization {
  const sectionOrder = uniqueKnownSections(personalization?.sectionOrder ?? fallback.sectionOrder);
  const visibleSections = uniqueKnownSections(personalization?.visibleSections ?? fallback.visibleSections);

  return {
    sectionOrder: sectionOrder.length > 0 ? sectionOrder : fallback.sectionOrder,
    visibleSections: visibleSections.length > 0 ? visibleSections : fallback.visibleSections,
    density: personalization?.density ?? fallback.density,
    fontScale: personalization?.fontScale ?? fallback.fontScale,
    accentTone: personalization?.accentTone ?? fallback.accentTone,
    backgroundTone: sanitizeBackgroundTone(personalization?.backgroundTone, fallback.backgroundTone),
    cardTone: sanitizeCardTone(personalization?.cardTone, fallback.cardTone),
    sectionEmphasis: sanitizeSectionEmphasis(personalization?.sectionEmphasis, fallback.sectionEmphasis),
    highContrast: personalization?.highContrast ?? fallback.highContrast,
    reason: personalization?.reason ?? fallback.reason,
  };
}

export function personalizationForProfile(
  profile: UserProfile,
  preset: LayoutPreset = resolveDefaultPreset(profile),
  reason = "profile preset",
): UIPersonalization {
  return {
    sectionOrder: presetSectionOrder[preset],
    visibleSections: dashboardSections,
    density: densityFor(profile, preset),
    fontScale: fontScaleFor(profile),
    accentTone: accentFor(profile, preset),
    backgroundTone: backgroundFor(profile, preset),
    cardTone: cardToneFor(profile, preset),
    sectionEmphasis: {},
    highContrast: profile.accessibilityMode === "HIGH_CONTRAST",
    reason,
  };
}
