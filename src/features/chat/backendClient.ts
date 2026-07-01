import type { AIChatResponse, DemoAppState } from "@/types/domain";

type AIStateSnapshot = Pick<
  DemoAppState,
  | "layoutPreset"
  | "activeTab"
  | "activeSubTabs"
  | "dynamicUI"
  | "uiPersonalization"
  | "componentCompositions"
  | "profile"
  | "stocks"
  | "recommendations"
  | "excludedRecommendationSymbols"
  | "portfolio"
  | "watchlistSymbols"
  | "recentStockSymbol"
  | "activeModal"
>;

function buildSnapshot(state: DemoAppState): AIStateSnapshot {
  return {
    layoutPreset: state.layoutPreset,
    activeTab: state.activeTab,
    activeSubTabs: state.activeSubTabs,
    dynamicUI: state.dynamicUI,
    uiPersonalization: state.uiPersonalization,
    componentCompositions: state.componentCompositions,
    profile: state.profile,
    stocks: state.stocks,
    recommendations: state.recommendations,
    excludedRecommendationSymbols: state.excludedRecommendationSymbols,
    portfolio: state.portfolio,
    watchlistSymbols: state.watchlistSymbols,
    recentStockSymbol: state.recentStockSymbol,
    activeModal: state.activeModal,
  };
}

export async function requestBackendAIChat(
  message: string,
  state: DemoAppState,
): Promise<AIChatResponse> {
  const response = await fetch("/api/ai/chat", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      message,
      state: buildSnapshot(state),
    }),
  });

  if (!response.ok) {
    throw new Error(`AI backend failed with ${response.status}`);
  }

  return response.json() as Promise<AIChatResponse>;
}
