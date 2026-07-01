import type { DemoAppState } from "@/types/domain";

const storageKey = "ai-trading-demo-state-v1";

export type PersistedDemoState = Pick<
  DemoAppState,
  | "profile"
  | "layoutPreset"
  | "activeTab"
  | "activeSubTabs"
  | "dynamicUI"
  | "uiPersonalization"
  | "componentCompositions"
  | "recommendations"
  | "portfolio"
  | "watchlistSymbols"
  | "excludedRecommendationSymbols"
  | "recentStockSymbol"
>;

export function loadPersistedState(): Partial<DemoAppState> | undefined {
  if (typeof window === "undefined") return undefined;
  const raw = window.localStorage.getItem(storageKey);
  if (!raw) return undefined;
  try {
    return JSON.parse(raw) as PersistedDemoState;
  } catch {
    window.localStorage.removeItem(storageKey);
    return undefined;
  }
}

export function savePersistedState(state: DemoAppState) {
  if (typeof window === "undefined") return;
  const persisted: PersistedDemoState = {
    profile: state.profile,
    layoutPreset: state.layoutPreset,
    activeTab: state.activeTab,
    activeSubTabs: state.activeSubTabs,
    dynamicUI: state.dynamicUI,
    uiPersonalization: state.uiPersonalization,
    componentCompositions: state.componentCompositions,
    recommendations: state.recommendations,
    portfolio: state.portfolio,
    watchlistSymbols: state.watchlistSymbols,
    excludedRecommendationSymbols: state.excludedRecommendationSymbols,
    recentStockSymbol: state.recentStockSymbol,
  };
  window.localStorage.setItem(storageKey, JSON.stringify(persisted));
}

export function clearPersistedState() {
  if (typeof window === "undefined") return;
  window.localStorage.removeItem(storageKey);
}
