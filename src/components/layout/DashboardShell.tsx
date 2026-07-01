"use client";

import { BarChart3, Eye, PieChart, Sparkles, WalletCards } from "lucide-react";
import { MarketSignalBoard } from "@/components/dashboard/MarketSignalBoard";
import { MyStatusPanel } from "@/components/dashboard/MyStatusPanel";
import { PortfolioTab } from "@/components/dashboard/PortfolioTab";
import { RecommendationList } from "@/components/dashboard/RecommendationList";
import { WatchlistTab } from "@/components/dashboard/WatchlistTab";
import { MobileActionDock } from "@/components/layout/DashboardAssistPanels";
import {
  appSubTabs,
  appTabs,
  appThemes,
  defaultSubTabs,
} from "@/features/dashboard/viewConfig";
import { cn } from "@/lib/cn";
import { useDemoStore } from "@/lib/demoStore";
import type { AppTabId, DashboardSubTabId } from "@/types/domain";

const tabIcons = {
  ASSET_SUMMARY: WalletCards,
  PORTFOLIO: PieChart,
  RECOMMENDATIONS: Sparkles,
  WATCHLIST: Eye,
  MARKET: BarChart3,
} satisfies Record<AppTabId, typeof WalletCards>;

export function DashboardShell() {
  const { state, dispatch } = useDemoStore();
  const theme = appThemes[state.dynamicUI.themeId];
  const activeSubTab = state.activeSubTabs[state.activeTab] ?? defaultSubTabs[state.activeTab];
  const subTabs = appSubTabs[state.activeTab];
  const highlightSection = Boolean(
    state.changeFeedback?.actionTypes.some((type) =>
      [
        "SET_ACTIVE_TAB",
        "SET_ACTIVE_SUB_TAB",
        "APPLY_VIEW_MODE",
        "SET_APP_THEME",
        "SET_APP_FONT_SCALE",
        "APPLY_UI_PERSONALIZATION",
        "UPDATE_RECOMMENDATIONS",
      ].includes(type),
    ),
  );

  function setMainTab(tab: AppTabId) {
    dispatch({ type: "SET_ACTIVE_TAB", tab });
  }

  function setSubTab(subTab: DashboardSubTabId) {
    dispatch({ type: "SET_ACTIVE_SUB_TAB", tab: state.activeTab, subTab });
  }

  return (
    <main
      id="dashboard-main-content"
      data-testid="dashboard-main"
      className="mx-auto min-h-[calc(100dvh-74px)] w-full max-w-[560px] px-3 pb-[calc(6.5rem+env(safe-area-inset-bottom))] pt-2 sm:px-4"
    >
      <div className="sticky top-[82px] z-20 mb-3 space-y-1.5">
        <nav
          data-testid="app-tabs"
          aria-label="주요 화면"
          className={cn(
            "grid grid-cols-5 gap-1 rounded-[1.15rem] border p-1.5 backdrop-blur-2xl",
            theme.isDark
              ? "border-slate-700/80 bg-[#07111f]/92 shadow-[0_16px_36px_rgba(0,0,0,0.26)]"
              : "border-white/88 bg-white/90 shadow-[0_16px_34px_rgba(29,48,83,0.11)]",
          )}
        >
          {appTabs.map((tab) => {
            const selected = state.activeTab === tab.id;
            const Icon = tabIcons[tab.id];

            return (
              <button
                key={tab.id}
                data-testid={`tab-${tab.id}`}
                type="button"
                className={cn(
                  "group relative flex min-h-10 flex-col items-center justify-center gap-0.5 overflow-hidden rounded-[0.9rem] px-0.5 text-[10px] font-black leading-none whitespace-nowrap transition-[transform,background-color,color,box-shadow] duration-200 ease-[cubic-bezier(0.32,0.72,0,1)] outline-none active:scale-[0.98] focus-visible:ring-2 focus-visible:ring-[color:var(--app-accent-bg,#2563eb)] focus-visible:ring-offset-2 focus-visible:ring-offset-transparent sm:px-1",
                  selected
                    ? `${theme.accentClassName} shadow-[0_12px_24px_rgba(31,94,255,0.22)]`
                    : theme.isDark
                      ? "text-slate-400 hover:bg-slate-800/80 hover:text-white"
                      : "text-slate-500 hover:bg-slate-100/90 hover:text-slate-950",
                )}
                aria-current={selected ? "page" : undefined}
                onClick={() => setMainTab(tab.id)}
              >
                <Icon className="h-3.5 w-3.5 transition-transform duration-200 ease-[cubic-bezier(0.32,0.72,0,1)] group-hover:-translate-y-0.5" strokeWidth={selected ? 2.35 : 2} />
                <span>{tab.shortLabel}</span>
              </button>
            );
          })}
        </nav>

        <nav
          data-testid="app-sub-tabs"
          aria-label="세부 화면"
          className={cn(
            "flex gap-1.5 overflow-x-auto rounded-[1.05rem] border p-1.5 backdrop-blur-2xl [scrollbar-width:none] [&::-webkit-scrollbar]:hidden",
            theme.isDark ? "border-slate-700/80 bg-[#0d1828]/90" : "border-white/86 bg-white/88",
          )}
        >
          {subTabs.map((subTab) => {
            const selected = activeSubTab === subTab.id;
            return (
              <button
                key={subTab.id}
                data-testid={`sub-tab-${subTab.id}`}
                type="button"
                title={subTab.description}
                className={cn(
                  "min-h-9 shrink-0 appearance-none rounded-[0.85rem] border border-transparent px-3.5 text-xs font-bold transition-[transform,background-color,color,box-shadow] duration-150 ease-[cubic-bezier(0.32,0.72,0,1)] outline-none active:scale-[0.98] focus-visible:ring-2 focus-visible:ring-[color:var(--app-accent-bg,#2563eb)] focus-visible:ring-offset-2 focus-visible:ring-offset-transparent",
                  selected
                    ? `${theme.accentClassName} shadow-[0_8px_18px_rgba(15,23,42,0.14)]`
                    : theme.isDark
                      ? "!bg-transparent !text-slate-400 hover:!bg-slate-800/85 hover:!text-white"
                      : "!bg-transparent !text-slate-500 hover:!bg-slate-100/90 hover:!text-slate-950",
                )}
                aria-current={selected ? "page" : undefined}
                onClick={() => setSubTab(subTab.id)}
              >
                {subTab.label}
              </button>
            );
          })}
        </nav>
      </div>

      <section
        data-testid={`tab-panel-${state.activeTab}`}
        data-section-id={state.activeTab}
        data-sub-tab-id={activeSubTab}
        className="space-y-4"
      >
        <div
          key={state.changeFeedback?.createdAt ?? `${state.activeTab}-${activeSubTab}`}
          data-testid={`dashboard-section-${state.activeTab}`}
          className={cn(
            "rounded-[1.45rem]",
            highlightSection && "motion-safe:animate-[sectionChangePulse_920ms_cubic-bezier(0.22,1,0.36,1)]",
          )}
        >
          {renderActiveTab(state.activeTab, activeSubTab)}
        </div>
      </section>
      <MobileActionDock />
    </main>
  );
}

function renderActiveTab(tab: AppTabId, subTab: DashboardSubTabId) {
  switch (tab) {
    case "ASSET_SUMMARY":
      return <MyStatusPanel subTab={subTab} />;
    case "PORTFOLIO":
      return <PortfolioTab subTab={subTab} />;
    case "RECOMMENDATIONS":
      return <RecommendationList subTab={subTab} />;
    case "WATCHLIST":
      return <WatchlistTab subTab={subTab} />;
    case "MARKET":
      return <MarketSignalBoard subTab={subTab} />;
    default:
      return null;
  }
}
