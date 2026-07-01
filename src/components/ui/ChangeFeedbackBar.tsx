"use client";

import { CheckCircle2, Sparkles, X } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { appThemes, modeLabel, resolveTabMode, subTabLabel, tabLabel } from "@/features/dashboard/viewConfig";
import { cn } from "@/lib/cn";
import { useDemoStore } from "@/lib/demoStore";
import type { UIAction } from "@/types/domain";

function actionLabel(type: UIAction["type"]) {
  const labels: Partial<Record<UIAction["type"], string>> = {
    SET_ACTIVE_TAB: "탭 이동",
    SET_ACTIVE_SUB_TAB: "하위 탭",
    APPLY_VIEW_MODE: "모드 변경",
    SET_APP_THEME: "테마 변경",
    SET_APP_FONT_SCALE: "글자 크기",
    APPLY_UI_PERSONALIZATION: "화면 구성",
    APPLY_COMPONENT_COMPOSITION: "팝업 구성",
    OPEN_TRADE_TICKET: "거래",
    OPEN_COMPARISON_PANEL: "비교",
    OPEN_RISK_PANEL: "리스크",
    SHOW_MARKET_RANKING: "랭킹",
    SHOW_PORTFOLIO: "포트폴리오",
    SHOW_WATCHLIST: "관심",
    ADD_TO_WATCHLIST: "관심 추가",
    REMOVE_FROM_WATCHLIST: "관심 해제",
    UPDATE_RECOMMENDATIONS: "추천 갱신",
    ASK_CLARIFYING_QUESTION: "재질문",
  };
  return labels[type] ?? type;
}

export function ChangeFeedbackBar() {
  const { state, dispatch } = useDemoStore();
  const feedback = state.changeFeedback;
  const theme = appThemes[state.dynamicUI.themeId];
  const dark = Boolean(theme.isDark);
  const activeSubTab = state.activeSubTabs[state.activeTab];
  const currentMode = resolveTabMode(state.dynamicUI, state.activeTab);

  if (!feedback) return null;
  const impacts = impactItemsFor(feedback.actionTypes);

  return (
    <aside
      data-testid="ai-change-feedback"
      aria-live="polite"
      className="fixed inset-x-3 bottom-[calc(5.2rem+env(safe-area-inset-bottom))] z-40 mx-auto max-w-[560px] motion-safe:animate-[feedbackSlide_220ms_cubic-bezier(0.22,1,0.36,1)]"
    >
      <div
        className={cn(
          "overflow-hidden rounded-[1.2rem] border shadow-[0_22px_54px_rgba(15,23,42,0.22)] backdrop-blur-xl",
          dark ? "border-slate-700/90 bg-[#0d1828]/96 text-slate-100" : "border-white/90 bg-white/96 text-slate-950",
        )}
      >
        <div className="flex items-start gap-3 p-3.5">
          <span className={cn("flex h-9 w-9 shrink-0 items-center justify-center rounded-[0.9rem]", theme.accentClassName)}>
            <CheckCircle2 className="h-4.5 w-4.5" />
          </span>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5">
              <p className="text-sm font-black tracking-[0]">{feedback.title}</p>
              <Sparkles className={cn("h-3.5 w-3.5", dark ? "text-cyan-300" : "text-blue-500")} />
            </div>
            {feedback.description ? (
              <p className={cn("mt-1 text-xs font-semibold leading-5", dark ? "text-slate-400" : "text-slate-500")}>
                {feedback.description}
              </p>
            ) : null}

            <div className={cn("mt-2 grid gap-1.5 rounded-[0.9rem] p-2", dark ? "bg-slate-950/42" : "bg-slate-50/88")}>
              <FeedbackLine
                label="현재 위치"
                value={`${tabLabel(state.activeTab)}${activeSubTab ? ` · ${subTabLabel(state.activeTab, activeSubTab)}` : ""}`}
                dark={dark}
              />
              <FeedbackLine label="현재 모드" value={modeLabel(currentMode)} dark={dark} />
            </div>

            {impacts.length ? (
              <div className="mt-2 grid grid-cols-3 gap-1.5">
                {impacts.map((impact) => (
                  <div
                    key={impact.label}
                    className={cn(
                      "rounded-[0.8rem] px-2 py-1.5",
                      dark ? "bg-slate-900 text-slate-300" : "bg-white text-slate-600",
                    )}
                  >
                    <p className={cn("text-[9px] font-black", dark ? "text-slate-500" : "text-slate-400")}>{impact.label}</p>
                    <p className="truncate text-[11px] font-black">{impact.value}</p>
                  </div>
                ))}
              </div>
            ) : null}

            <div className="mt-2 flex flex-wrap gap-1.5">
              {feedback.actionTypes.slice(0, 5).map((type) => (
                <span
                  key={`${feedback.createdAt}-${type}`}
                  className={cn(
                    "rounded-full px-2 py-0.5 text-[10px] font-black",
                    dark ? "bg-slate-800 text-slate-300" : "bg-slate-100 text-slate-700",
                  )}
                >
                  {actionLabel(type)}
                </span>
              ))}
            </div>
          </div>
          <Button
            size="icon"
            variant="ghost"
            className={cn("h-8 w-8 shrink-0", dark && "text-slate-300 hover:bg-slate-800 hover:text-white")}
            aria-label="AI 변경 피드백 닫기"
            onClick={() => dispatch({ type: "CLEAR_CHANGE_FEEDBACK" })}
          >
            <X className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </aside>
  );
}

function FeedbackLine({ label, value, dark }: { label: string; value: string; dark: boolean }) {
  return (
    <div className="flex items-center justify-between gap-3 text-[11px]">
      <span className={cn("shrink-0 font-bold", dark ? "text-slate-500" : "text-slate-400")}>{label}</span>
      <span className="min-w-0 truncate font-black">{value}</span>
    </div>
  );
}

function impactItemsFor(actionTypes: UIAction["type"][]) {
  const set = new Set(actionTypes);
  const items: { label: string; value: string }[] = [];
  if (set.has("SET_ACTIVE_TAB") || set.has("SET_ACTIVE_SUB_TAB")) {
    items.push({ label: "동선", value: "화면 이동" });
  }
  if (set.has("APPLY_VIEW_MODE")) {
    items.push({ label: "구성", value: "모드 반영" });
  }
  if (set.has("SET_APP_THEME")) {
    items.push({ label: "분위기", value: "테마 변경" });
  }
  if (set.has("SET_APP_FONT_SCALE")) {
    items.push({ label: "가독성", value: "글자 조정" });
  }
  if (set.has("UPDATE_RECOMMENDATIONS")) {
    items.push({ label: "데이터", value: "추천 갱신" });
  }
  if (set.has("OPEN_STOCK_DETAIL") || set.has("OPEN_TRADE_TICKET") || set.has("OPEN_RISK_PANEL")) {
    items.push({ label: "팝업", value: "작업 열림" });
  }
  return items.slice(0, 3);
}
