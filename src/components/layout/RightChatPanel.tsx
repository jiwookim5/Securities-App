"use client";

import {
  Bot,
  ChartNoAxesColumn,
  ListChecks,
  MessageCircle,
  Palette,
  PanelsTopLeft,
  Route,
  Send,
  SlidersHorizontal,
  Sparkles,
  Type,
  UserRound,
  X,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { FormEvent, useEffect, useMemo, useState } from "react";
import { Button } from "@/components/ui/Button";
import { actionsToEvent } from "@/features/chat/executeActions";
import { requestBackendAIChat } from "@/features/chat/backendClient";
import { mockAIChat } from "@/features/chat/mockRouter";
import { appThemes, modeLabel, resolveTabMode, tabLabel } from "@/features/dashboard/viewConfig";
import { calculateRecommendationsForMode } from "@/features/recommendations/scoring";
import { findStockBySymbol } from "@/features/stocks/stockLookup";
import { cn } from "@/lib/cn";
import { useDemoStore } from "@/lib/demoStore";
import { createId, isoNow } from "@/lib/ids";
import type { UIAction } from "@/types/domain";

const capabilityOptions: {
  label: string;
  detail: string;
  icon: LucideIcon;
  command: string;
}[] = [
  {
    label: "보기 모드",
    detail: "성향과 숙련도",
    icon: PanelsTopLeft,
    command: "전체를 안정형 초보자 화면으로 바꿔줘",
  },
  {
    label: "정보량",
    detail: "적게, 보통, 많이",
    icon: SlidersHorizontal,
    command: "추천 탭은 정보 많이로 보여줘",
  },
  {
    label: "테마",
    detail: "전체 분위기",
    icon: Palette,
    command: "어두운 테마로 바꿔줘",
  },
  {
    label: "글자",
    detail: "읽기 편하게",
    icon: Type,
    command: "글자를 크게 해줘",
  },
  {
    label: "동선",
    detail: "탭과 팝업 이동",
    icon: Route,
    command: "시장 채권 화면 보여줘",
  },
];

const commandGroups: {
  title: string;
  icon: LucideIcon;
  commands: string[];
}[] = [
  {
    title: "화면",
    icon: PanelsTopLeft,
    commands: ["전체를 초보자 화면으로 바꿔줘", "추천 탭은 전문가 정보 많이로 보여줘"],
  },
  {
    title: "테마",
    icon: Palette,
    commands: ["어두운 테마로 바꿔줘", "차분한 초록 테마로 바꿔줘"],
  },
  {
    title: "동선",
    icon: Route,
    commands: ["시장 채권 화면 보여줘", "추천 종목 바로 매수하고 싶어"],
  },
  {
    title: "접근성",
    icon: Type,
    commands: ["글자를 크게 해줘"],
  },
];

export function RightChatPanel() {
  const { state, dispatch } = useDemoStore();
  const [isOpen, setIsOpen] = useState(false);
  const [message, setMessage] = useState("");
  const [isThinking, setIsThinking] = useState(false);
  const theme = appThemes[state.dynamicUI.themeId];
  const recentStock = findStockBySymbol(state.stocks, state.recentStockSymbol);
  const currentMode = resolveTabMode(state.dynamicUI, state.activeTab);
  const dark = Boolean(theme.isDark);

  const disabledHints = useMemo(() => {
    return {
      risk: !state.recentStockSymbol,
      sell: state.portfolio.holdings.length === 0,
    };
  }, [state.portfolio.holdings.length, state.recentStockSymbol]);

  useEffect(() => {
    function openChat() {
      setIsOpen(true);
    }

    window.addEventListener("demo:open-ai-chat", openChat);
    return () => window.removeEventListener("demo:open-ai-chat", openChat);
  }, []);

  async function runMessage(text: string) {
    const trimmed = text.trim();
    if (!trimmed || isThinking) return;
    setIsOpen(true);
    setIsThinking(true);

    dispatch({
      type: "ADD_CHAT_MESSAGE",
      message: {
        id: createId("msg"),
        role: "USER",
        content: trimmed,
        createdAt: isoNow(),
      },
    });

    try {
      const response = await requestBackendAIChat(trimmed, state).catch(() => mockAIChat(trimmed, state));
      dispatch({
        type: "ADD_CHAT_MESSAGE",
        message: {
          id: createId("msg"),
          role: "ASSISTANT",
          content: response.message,
          createdAt: isoNow(),
          actionTypes: response.actions.map((action) => action.type),
        },
      });
      dispatch(actionsToEvent(response.actions));
    } catch {
      dispatch({
        type: "ADD_CHAT_MESSAGE",
        message: {
          id: createId("msg"),
          role: "ASSISTANT",
          content: "AI 응답을 만들지 못했습니다. 잠시 뒤 다시 요청해 주세요.",
          createdAt: isoNow(),
          actionTypes: [],
        },
      });
      dispatch({
        type: "SHOW_TOAST",
        toast: {
          title: "AI 연결 실패",
          description: "요청을 처리하지 못했습니다.",
          variant: "error",
        },
      });
    } finally {
      setIsThinking(false);
    }
  }

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void runMessage(message);
    setMessage("");
  }

  if (!isOpen) {
    return (
      <button
        data-testid="ai-widget"
        type="button"
        className={cn(
          "fixed right-[4.35rem] top-[calc(0.72rem+env(safe-area-inset-top))] z-40 flex h-9 w-9 items-center justify-center rounded-[0.95rem] shadow-[0_12px_26px_rgba(15,23,42,0.18)] ring-1 ring-white/50 transition-[transform,box-shadow] duration-200 ease-[cubic-bezier(0.32,0.72,0,1)] hover:scale-[1.03] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--app-accent-bg,#2563eb)]",
          "motion-safe:animate-[widgetPop_220ms_cubic-bezier(0.22,1,0.36,1)]",
          theme.accentClassName,
        )}
        aria-label="AI 채팅 열기"
        onClick={() => setIsOpen(true)}
      >
        <MessageCircle className="h-4 w-4" />
      </button>
    );
  }

  return (
    <aside
      data-testid="right-chat-panel"
      className={cn(
        "fixed inset-x-3 bottom-[calc(0.75rem+env(safe-area-inset-bottom))] z-40 mx-auto flex max-h-[min(86dvh,720px)] max-w-[560px] flex-col overflow-hidden rounded-[1.35rem] border shadow-[0_28px_74px_rgba(15,23,42,0.26)] backdrop-blur-2xl",
        "motion-safe:animate-[modalSheetUp_240ms_cubic-bezier(0.22,1,0.36,1)]",
        dark ? "border-slate-700/90 bg-[#0d1828]/96" : "border-white/88 bg-white/96",
      )}
    >
      <header
        className={cn(
          "border-b p-3.5",
          dark ? "border-slate-800 bg-[#07111f]/88" : "border-slate-100 bg-[linear-gradient(145deg,#ffffff_0%,#f4f8ff_100%)]",
        )}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 gap-3">
            <span className={cn("flex h-10 w-10 shrink-0 items-center justify-center rounded-[1rem] shadow-sm", theme.accentClassName)}>
              <Bot className="h-5 w-5" />
            </span>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <h2 className="font-black tracking-[0]">AI 도우미</h2>
                <Sparkles className={cn("h-3.5 w-3.5", dark ? "text-cyan-300" : "text-blue-500")} />
              </div>
              <p className={cn("mt-1 text-xs font-semibold leading-5", dark ? "text-slate-400" : "text-slate-500")}>
                {tabLabel(state.activeTab)} · {modeLabel(currentMode)}
              </p>
            </div>
          </div>
          <Button
            size="icon"
            variant="ghost"
            className={dark ? "text-slate-300 hover:bg-slate-800 hover:text-white" : undefined}
            aria-label="AI 채팅 닫기"
            onClick={() => setIsOpen(false)}
          >
            <X className="h-4 w-4" />
          </Button>
        </div>

        <div className={cn("mt-3 grid grid-cols-2 gap-2 rounded-[1rem] p-1.5", dark ? "bg-slate-950/42" : "bg-slate-100/78")}>
          <StatusPill label="최근 종목" value={recentStock?.name ?? "없음"} dark={dark} />
          <StatusPill label="테마" value={theme.label} dark={dark} />
        </div>
      </header>

      <div className={cn("border-b p-3", dark ? "border-slate-800" : "border-slate-100")}>
        <div className="flex items-center justify-between gap-3 px-1">
          <p className="text-xs font-black tracking-[0]">수정 가능 항목</p>
          <span className={cn("text-[10px] font-bold", dark ? "text-slate-500" : "text-slate-400")}>
            탭별 또는 전체
          </span>
        </div>
        <div className="mt-2 grid grid-cols-3 gap-1.5">
          {capabilityOptions.map((option) => (
            <CapabilityButton
              key={option.label}
              option={option}
              dark={dark}
              disabled={isThinking}
              onRun={runMessage}
            />
          ))}
        </div>

        <div className="mt-3">
          <div className="flex items-center justify-between gap-3 px-1">
            <p className="text-xs font-black tracking-[0]">바로 실행</p>
            <span className={cn("text-[10px] font-bold", dark ? "text-slate-500" : "text-slate-400")}>
              예시 명령
            </span>
          </div>
          <div className="mt-2 flex gap-1.5 overflow-x-auto pb-1">
            {commandGroups.flatMap((group) =>
              group.commands.map((command) => (
                <QuickCommandChip
                  key={`${group.title}-${command}`}
                  command={command}
                  icon={group.icon}
                  dark={dark}
                  disabled={isThinking}
                  onRun={runMessage}
                />
              )),
            )}
          </div>
        </div>

        <div className="mt-2 grid grid-cols-2 gap-2">
          <Button
            size="sm"
            variant="ghost"
            className={cn("min-h-9 text-xs", dark && "text-slate-300 hover:bg-slate-800")}
            disabled={isThinking || disabledHints.risk}
            onClick={() => {
              if (recentStock) void runMessage(`${recentStock.name} 리스크 보여줘`);
            }}
          >
            <ChartNoAxesColumn className="h-4 w-4" />
            최근 종목 리스크
          </Button>
          <Button
            size="sm"
            variant="ghost"
            className={cn("min-h-9 text-xs", dark && "text-slate-300 hover:bg-slate-800")}
            disabled={isThinking || disabledHints.sell}
            onClick={() => {
              const firstHolding = state.portfolio.holdings[0];
              const stock = firstHolding ? findStockBySymbol(state.stocks, firstHolding.symbol) : undefined;
              if (stock) void runMessage(`${stock.name} 매도하고 싶어`);
            }}
          >
            <ListChecks className="h-4 w-4" />
            보유 종목 매도
          </Button>
        </div>

        <Button
          size="sm"
          variant="ghost"
          className={cn("mt-1 min-h-9 w-full text-xs", dark && "text-slate-300 hover:bg-slate-800")}
          disabled={isThinking}
          onClick={() => {
            const recommendations = calculateRecommendationsForMode(
              state.stocks,
              state.profile,
              resolveTabMode(state.dynamicUI, "RECOMMENDATIONS"),
              [],
            );
            dispatch({
              type: "SET_RECOMMENDATIONS",
              recommendations,
              excludedSymbols: [],
            });
            dispatch({ type: "SET_ACTIVE_TAB", tab: "RECOMMENDATIONS" });
          }}
        >
          추천 초기화
        </Button>
      </div>

      <div className={cn("flex-1 space-y-4 overflow-auto p-3.5", dark ? "bg-slate-950/35" : "bg-slate-50/75")}>
        {state.chatMessages.map((chat) => (
          <div key={chat.id} className={cn("flex gap-2", chat.role === "USER" ? "justify-end" : "justify-start")}>
            {chat.role !== "USER" ? (
              <span className={cn("mt-1 flex h-7 w-7 shrink-0 items-center justify-center rounded-full", theme.mutedClassName)}>
                <Bot className="h-4 w-4" />
              </span>
            ) : null}
            <div className="max-w-[82%]">
              <div
                className={cn(
                  "rounded-[1rem] px-3 py-2 text-sm font-medium leading-6 shadow-sm",
                  chat.role === "USER"
                    ? theme.accentClassName
                    : dark
                      ? "border border-slate-700 bg-slate-900 text-slate-100"
                      : "border border-slate-200 bg-white text-slate-700",
                )}
              >
                {chat.content}
              </div>
              {chat.role === "ASSISTANT" && chat.actionTypes?.length ? (
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {chat.actionTypes.map((actionType) => (
                    <span
                      key={`${chat.id}-${actionType}`}
                      className={cn("rounded-full px-2 py-0.5 text-[10px] font-black", dark ? "bg-slate-800 text-slate-300" : "bg-[color:var(--app-accent-soft,#eff6ff)] text-[color:var(--app-accent-strong,#1d4ed8)]")}
                    >
                      {actionLabel(actionType)}
                    </span>
                  ))}
                </div>
              ) : null}
            </div>
            {chat.role === "USER" ? (
              <span className="mt-1 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-slate-100 text-slate-600">
                <UserRound className="h-4 w-4" />
              </span>
            ) : null}
          </div>
        ))}
        {isThinking ? <AIThinkingState dark={dark} /> : null}
      </div>

      <form onSubmit={onSubmit} className={cn("border-t p-3", dark ? "border-slate-800 bg-[#0d1828]" : "border-slate-100 bg-white")}>
        <div
          className={cn(
            "flex min-h-11 items-center gap-2 rounded-[1rem] border px-3 py-2 shadow-inner transition-[border-color,box-shadow,background-color] duration-150 focus-within:border-[color:var(--app-accent-bg,#2563eb)] focus-within:shadow-[0_0_0_3px_var(--app-accent-soft,rgba(37,99,235,0.14))]",
            dark ? "border-slate-700 bg-slate-950" : "border-slate-200 bg-slate-50",
          )}
        >
          <input
            data-testid="chat-input"
            value={message}
            onChange={(event) => setMessage(event.target.value)}
            placeholder={isThinking ? "AI 응답 생성 중..." : "화면이나 투자 작업을 요청해보세요"}
            disabled={isThinking}
            className={cn(
              "min-w-0 flex-1 bg-transparent text-[16px] outline-none sm:text-sm",
              dark ? "placeholder:text-slate-500" : "placeholder:text-slate-400",
            )}
          />
          <Button data-testid="chat-send" size="icon" variant="primary" aria-label="전송" disabled={isThinking}>
            <Send className="h-4 w-4" />
          </Button>
        </div>
      </form>
    </aside>
  );
}

function AIThinkingState({ dark }: { dark: boolean }) {
  return (
    <div
      className={cn(
        "rounded-[1rem] border p-3",
        dark ? "border-slate-700 bg-slate-900 text-slate-300" : "border-slate-200 bg-white text-slate-500",
      )}
      aria-live="polite"
    >
      <div className="flex items-center gap-2">
        <span className={cn("h-2.5 w-2.5 rounded-full bg-[color:var(--app-accent-bg,#2563eb)] motion-safe:animate-pulse")} />
        <p className="text-xs font-black tracking-[0]">AI가 요청을 해석하는 중</p>
      </div>
      <div className="mt-3 space-y-2">
        <span className={cn("block h-2.5 w-11/12 rounded-full motion-safe:animate-pulse", dark ? "bg-slate-700" : "bg-slate-100")} />
        <span className={cn("block h-2.5 w-8/12 rounded-full motion-safe:animate-pulse", dark ? "bg-slate-700" : "bg-slate-100")} />
      </div>
    </div>
  );
}

function CapabilityButton({
  option,
  dark,
  disabled,
  onRun,
}: {
  option: { label: string; detail: string; icon: LucideIcon; command: string };
  dark: boolean;
  disabled: boolean;
  onRun: (command: string) => void;
}) {
  const Icon = option.icon;
  return (
    <button
      type="button"
      className={cn(
        "min-w-0 rounded-[0.9rem] border px-2 py-2.5 text-center transition-[transform,background-color,border-color] duration-200 ease-[cubic-bezier(0.32,0.72,0,1)] active:scale-[0.98]",
        dark ? "border-slate-700 bg-slate-900/62 hover:bg-slate-800" : "border-slate-200 bg-white/82 hover:bg-slate-50",
      )}
      disabled={disabled}
      onClick={() => onRun(option.command)}
    >
      <Icon className="mx-auto h-4 w-4" />
      <span className="mt-1 block truncate text-[10.5px] font-black">{option.label}</span>
      <span className={cn("mt-0.5 block truncate text-[9.5px] font-bold", dark ? "text-slate-500" : "text-slate-400")}>
        {option.detail}
      </span>
    </button>
  );
}

function QuickCommandChip({
  command,
  icon: Icon,
  dark,
  disabled,
  onRun,
}: {
  command: string;
  icon: LucideIcon;
  dark: boolean;
  disabled: boolean;
  onRun: (command: string) => void;
}) {
  return (
    <button
      type="button"
      className={cn(
        "inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full border px-3 text-[11px] font-black transition-colors",
        dark ? "border-slate-700 bg-slate-900/70 text-slate-300 hover:bg-slate-800" : "border-slate-200 bg-white/84 text-slate-600 hover:bg-slate-50",
      )}
      disabled={disabled}
      onClick={() => onRun(command)}
    >
      <Icon className="h-3.5 w-3.5" />
      {command}
    </button>
  );
}

function StatusPill({ label, value, dark }: { label: string; value: string; dark: boolean }) {
  return (
    <div className={cn("min-w-0 rounded-[0.85rem] px-2.5 py-2", dark ? "bg-slate-900/80" : "bg-white/86")}>
      <p className={cn("text-[10px] font-bold", dark ? "text-slate-500" : "text-slate-400")}>{label}</p>
      <p className="truncate text-xs font-black">{value}</p>
    </div>
  );
}

function actionLabel(type: UIAction["type"]) {
  const labels: Partial<Record<UIAction["type"], string>> = {
    SET_ACTIVE_TAB: "탭 이동",
    SET_ACTIVE_SUB_TAB: "하위 탭",
    APPLY_VIEW_MODE: "모드 변경",
    SET_APP_THEME: "테마 변경",
    SET_APP_FONT_SCALE: "글자 변경",
    APPLY_COMPONENT_COMPOSITION: "팝업 구성",
    OPEN_TRADE_TICKET: "거래",
    OPEN_RISK_PANEL: "리스크",
    SHOW_MARKET_RANKING: "랭킹",
    ASK_CLARIFYING_QUESTION: "재질문",
    UPDATE_RECOMMENDATIONS: "추천 갱신",
    ADD_TO_WATCHLIST: "관심 추가",
    REMOVE_FROM_WATCHLIST: "관심 해제",
  };
  return labels[type] ?? type;
}
