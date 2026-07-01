"use client";

import {
  BarChart3,
  Bot,
  Eye,
  Layers3,
  PieChart,
  RefreshCcw,
  Sparkles,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/Button";
import { appThemes, resolveTabMode } from "@/features/dashboard/viewConfig";
import { calculateRecommendationsForMode } from "@/features/recommendations/scoring";
import { cn } from "@/lib/cn";
import { useDemoStore } from "@/lib/demoStore";
import type { AppTabId } from "@/types/domain";

export function MobileActionDock() {
  const { state, dispatch } = useDemoStore();
  const [isVisible, setIsVisible] = useState(false);
  const theme = appThemes[state.dynamicUI.themeId];
  const dark = Boolean(theme.isDark);
  const firstRecommendation = state.recommendations[0];

  function refreshRecommendations() {
    dispatch({
      type: "SET_RECOMMENDATIONS",
      recommendations: calculateRecommendationsForMode(
        state.stocks,
        state.profile,
        resolveTabMode(state.dynamicUI, "RECOMMENDATIONS"),
        state.excludedRecommendationSymbols,
      ),
      excludedSymbols: state.excludedRecommendationSymbols,
    });
    dispatch({ type: "SET_ACTIVE_TAB", tab: "RECOMMENDATIONS" });
  }

  const actions = actionConfig(state.activeTab);

  useEffect(() => {
    function syncVisibility() {
      setIsVisible(window.scrollY > 160);
    }

    syncVisibility();
    window.addEventListener("scroll", syncVisibility, { passive: true });
    return () => window.removeEventListener("scroll", syncVisibility);
  }, []);

  if (!isVisible || state.activeTab === "RECOMMENDATIONS" || state.activeTab === "WATCHLIST") return null;

  return (
    <aside
      data-testid="mobile-action-dock"
      className="fixed bottom-[calc(0.85rem+env(safe-area-inset-bottom))] right-3 z-30"
    >
      <div
        className={cn(
          "flex items-center gap-1.5 rounded-[1rem] border p-1.5 shadow-[0_20px_52px_rgba(15,23,42,0.18)] backdrop-blur-2xl",
          dark ? "border-slate-700/90 bg-[#0d1828]/94 text-slate-100" : "border-white/88 bg-white/94 text-slate-950",
        )}
      >
        <Button
          size="icon"
          variant="primary"
          className="h-9 w-9 rounded-[0.85rem]"
          aria-label={actions.primary.label}
          title={actions.primary.label}
          onClick={() => {
            if (actions.primary.type === "RECOMMEND") refreshRecommendations();
            if (actions.primary.type === "TAB") dispatch({ type: "SET_ACTIVE_TAB", tab: actions.primary.tab });
            if (actions.primary.type === "MODAL") dispatch({ type: "OPEN_MODAL", modal: actions.primary.modal });
            if (actions.primary.type === "BUY" && firstRecommendation) {
              dispatch({
                type: "SET_TRADE_TICKET",
                ticket: {
                  symbol: firstRecommendation.symbol,
                  side: "BUY",
                  quantity: 1,
                  priceType: "CURRENT_PRICE",
                },
              });
            }
          }}
          disabled={actions.primary.type === "BUY" && !firstRecommendation}
        >
          <DockIcon icon={actions.primary.icon} />
        </Button>
        <Button
          size="icon"
          variant="secondary"
          className="h-9 w-9 rounded-[0.85rem]"
          aria-label={actions.secondary.label}
          title={actions.secondary.label}
          onClick={() => {
            if (actions.secondary.type === "RECOMMEND") refreshRecommendations();
            if (actions.secondary.type === "TAB") dispatch({ type: "SET_ACTIVE_TAB", tab: actions.secondary.tab });
            if (actions.secondary.type === "MODAL") dispatch({ type: "OPEN_MODAL", modal: actions.secondary.modal });
          }}
        >
          <DockIcon icon={actions.secondary.icon} />
        </Button>
        <Button
          size="icon"
          variant="ghost"
          className={cn(
            "h-9 w-9 shrink-0 rounded-[0.9rem]",
            dark ? "text-cyan-200 hover:bg-slate-800" : "bg-slate-50 text-blue-700",
          )}
          aria-label="AI 채팅 열기"
          onClick={() => window.dispatchEvent(new Event("demo:open-ai-chat"))}
        >
          <Bot className="h-4 w-4" />
        </Button>
      </div>
    </aside>
  );
}

type DockModal = { type: "PORTFOLIO" } | { type: "WATCHLIST" } | { type: "MARKET_RANKING" };

type ResolvedDockAction =
  | { type: "TAB"; tab: AppTabId; label: string; icon: LucideIcon }
  | { type: "MODAL"; modal: DockModal; label: string; icon: LucideIcon }
  | { type: "RECOMMEND"; label: string; icon: LucideIcon }
  | { type: "BUY"; label: string; icon: LucideIcon };

function actionConfig(tab: AppTabId): { primary: ResolvedDockAction; secondary: ResolvedDockAction } {
  if (tab === "ASSET_SUMMARY") {
    return {
      primary: { type: "TAB", tab: "PORTFOLIO", label: "포트폴리오", icon: PieChart },
      secondary: { type: "TAB", tab: "RECOMMENDATIONS", label: "추천 보기", icon: Sparkles },
    };
  }
  if (tab === "PORTFOLIO") {
    return {
      primary: { type: "TAB", tab: "RECOMMENDATIONS", label: "추천 보기", icon: Sparkles },
      secondary: { type: "MODAL", modal: { type: "PORTFOLIO" }, label: "전체 보기", icon: Layers3 },
    };
  }
  if (tab === "RECOMMENDATIONS") {
    return {
      primary: { type: "BUY", label: "첫 후보 매수", icon: Sparkles },
      secondary: { type: "RECOMMEND", label: "추천 갱신", icon: RefreshCcw },
    };
  }
  if (tab === "WATCHLIST") {
    return {
      primary: { type: "TAB", tab: "RECOMMENDATIONS", label: "추천 보기", icon: Sparkles },
      secondary: { type: "MODAL", modal: { type: "WATCHLIST" }, label: "전체 관심", icon: Eye },
    };
  }
  return {
    primary: { type: "MODAL", modal: { type: "MARKET_RANKING" }, label: "시장 랭킹", icon: BarChart3 },
    secondary: { type: "TAB", tab: "RECOMMENDATIONS", label: "추천 보기", icon: Sparkles },
  };
}

function DockIcon({ icon: Icon }: { icon: LucideIcon }) {
  return <Icon className="h-4 w-4" />;
}
