"use client";

import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useReducer,
  type Dispatch,
  type ReactNode,
} from "react";
import { defaultWatchlistSymbols, stockMocks } from "@/data/stockData";
import {
  personalizationForProfile,
  sanitizeUIPersonalization,
} from "@/features/dashboard/personalization";
import {
  appTabs,
  defaultDynamicUIForProfile,
  defaultSubTabs,
  isSubTabForTab,
  resolveTabMode,
} from "@/features/dashboard/viewConfig";
import { resolveDefaultPreset } from "@/features/dashboard/presets";
import { componentCompositionsForProfile } from "@/features/uiComposition/componentSlotManifest";
import {
  sanitizeComponentComposition,
  sanitizeComponentCompositions,
} from "@/features/uiComposition/validateComposition";
import { confirmVirtualTrade } from "@/features/portfolio/tradeEngine";
import { calculateRecommendationsForMode } from "@/features/recommendations/scoring";
import { createId, isoNow } from "@/lib/ids";
import { clearPersistedState, loadPersistedState, savePersistedState } from "@/lib/storage";
import type {
  AppTabId,
  ChatMessage,
  DashboardSubTabId,
  DemoAppState,
  DemoEvent,
  DynamicUIState,
  LayoutPreset,
  ToastMessage,
  UIAction,
  UIChangeFeedback,
  UserProfile,
} from "@/types/domain";

const defaultProfile: UserProfile = {
  skillLevel: "INTERMEDIATE",
  riskProfile: "BALANCED",
  investmentHorizon: "MID",
  interestedSectors: ["반도체", "ETF", "금융"],
  preferredInfoTypes: ["AI_SUMMARY", "CHART", "NEWS"],
  uiDensity: "NORMAL",
  accessibilityMode: "DEFAULT",
};

const defaultTab: AppTabId = "ASSET_SUMMARY";

function isAppTab(value: unknown): value is AppTabId {
  return typeof value === "string" && appTabs.some((tab) => tab.id === value);
}

function sanitizeActiveSubTabs(
  activeSubTabs: Partial<Record<AppTabId, DashboardSubTabId>> | undefined,
) {
  const result: Partial<Record<AppTabId, DashboardSubTabId>> = {};
  for (const tab of appTabs) {
    const persisted = activeSubTabs?.[tab.id];
    result[tab.id] = isSubTabForTab(tab.id, persisted) ? persisted : defaultSubTabs[tab.id];
  }
  return result;
}

function mergeDynamicUI(profile: UserProfile, persisted?: Partial<DynamicUIState>): DynamicUIState {
  const fallback = defaultDynamicUIForProfile(profile);
  return {
    ...fallback,
    ...persisted,
    globalMode: {
      ...fallback.globalMode,
      ...persisted?.globalMode,
    },
    componentModes: persisted?.componentModes ?? fallback.componentModes,
  };
}

function assistantMessage(content: string, actionTypes?: ChatMessage["actionTypes"]): ChatMessage {
  return {
    id: createId("msg"),
    role: "ASSISTANT",
    content,
    createdAt: isoNow(),
    actionTypes,
  };
}

function toast(title: string, description?: string, variant: ToastMessage["variant"] = "info") {
  return { title, description, variant };
}

function actionFeedbackLabel(type: UIAction["type"]) {
  const labels: Partial<Record<UIAction["type"], string>> = {
    SET_LAYOUT_PRESET: "기본 화면",
    SET_ACTIVE_TAB: "탭 이동",
    SET_ACTIVE_SUB_TAB: "하위 탭",
    APPLY_VIEW_MODE: "보기 모드",
    SET_APP_THEME: "배경 테마",
    SET_APP_FONT_SCALE: "글자 크기",
    APPLY_UI_PERSONALIZATION: "화면 구성",
    APPLY_COMPONENT_COMPOSITION: "팝업 구성",
    OPEN_STOCK_DETAIL: "상세 팝업",
    OPEN_TRADE_TICKET: "거래 팝업",
    OPEN_COMPARISON_PANEL: "비교 팝업",
    OPEN_RISK_PANEL: "리스크 팝업",
    SHOW_MARKET_RANKING: "시장 랭킹",
    SHOW_PORTFOLIO: "포트폴리오",
    SHOW_WATCHLIST: "관심 목록",
    ADD_TO_WATCHLIST: "관심 추가",
    REMOVE_FROM_WATCHLIST: "관심 해제",
    UPDATE_RECOMMENDATIONS: "추천 갱신",
    SHOW_TOAST: "알림",
    ASK_CLARIFYING_QUESTION: "추가 질문",
  };
  return labels[type] ?? type;
}

function buildChangeFeedback(actions: UIAction[]): UIChangeFeedback | undefined {
  if (!actions.length) return undefined;

  const uniqueTypes = Array.from(new Set(actions.map((action) => action.type)));
  const isClarifyingOnly =
    uniqueTypes.length === 1 && uniqueTypes[0] === "ASK_CLARIFYING_QUESTION";

  if (isClarifyingOnly) {
    return {
      title: "추가 확인이 필요해요",
      description: "여러 작업이 섞여 있어 한 가지 작업만 선택하도록 다시 물어봤습니다.",
      actionTypes: uniqueTypes,
      createdAt: isoNow(),
    };
  }

  const labels = uniqueTypes.slice(0, 3).map(actionFeedbackLabel);
  const restCount = Math.max(uniqueTypes.length - labels.length, 0);
  return {
    title: "AI가 화면에 반영했어요",
    description: restCount
      ? `${labels.join(", ")} 외 ${restCount}개 변경을 적용했습니다.`
      : `${labels.join(", ")} 변경을 적용했습니다.`,
    actionTypes: uniqueTypes,
    createdAt: isoNow(),
  };
}

export function createInitialState(): DemoAppState {
  const layoutPreset = resolveDefaultPreset(defaultProfile);
  const uiPersonalization = personalizationForProfile(defaultProfile, layoutPreset);
  const dynamicUI = defaultDynamicUIForProfile(defaultProfile);
  const componentCompositions = componentCompositionsForProfile(defaultProfile);
  const recommendations = calculateRecommendationsForMode(
    stockMocks,
    defaultProfile,
    resolveTabMode(dynamicUI, "RECOMMENDATIONS"),
    [],
  );

  return {
    appStage: "DASHBOARD",
    profile: defaultProfile,
    layoutPreset,
    activeTab: defaultTab,
    activeSubTabs: defaultSubTabs,
    dynamicUI,
    uiPersonalization,
    componentCompositions,
    stocks: stockMocks,
    recommendations,
    excludedRecommendationSymbols: [],
    portfolio: {
      initialCash: 10_000_000,
      cashBalance: 10_000_000,
      holdings: [],
      tradeHistory: [],
    },
    watchlistSymbols: defaultWatchlistSymbols,
    chatMessages: [
      assistantMessage(
        "프로필에 맞춰 추천 종목 8개를 준비했어요. 종목을 눌러 근거를 보거나 AI에게 화면 변경을 요청할 수 있습니다.",
      ),
    ],
    recentStockSymbol: recommendations[0]?.symbol,
    activeModal: undefined,
    tradeTicket: undefined,
    comparisonSymbols: [],
    toast: undefined,
    changeFeedback: undefined,
  };
}

function applyPreset(profile: UserProfile, preset?: LayoutPreset) {
  return preset ?? resolveDefaultPreset(profile);
}

function recommendationsForMode(
  state: DemoAppState,
  dynamicUI: DynamicUIState = state.dynamicUI,
  excludedSymbols = state.excludedRecommendationSymbols,
) {
  return calculateRecommendationsForMode(
    state.stocks,
    state.profile,
    resolveTabMode(dynamicUI, "RECOMMENDATIONS"),
    excludedSymbols,
  );
}

function sameMode(a: ReturnType<typeof resolveTabMode>, b: ReturnType<typeof resolveTabMode>) {
  return a.riskMode === b.riskMode && a.skillMode === b.skillMode && a.density === b.density;
}

export function demoReducer(state: DemoAppState, event: DemoEvent): DemoAppState {
  switch (event.type) {
    case "ENTER_DEMO":
      return { ...state, appStage: "DASHBOARD" };

    case "COMPLETE_ONBOARDING": {
      const layoutPreset = applyPreset(event.profile);
      const uiPersonalization = personalizationForProfile(event.profile, layoutPreset, "onboarding profile");
      const dynamicUI = defaultDynamicUIForProfile(event.profile);
      const componentCompositions = componentCompositionsForProfile(event.profile);
      const recommendations = calculateRecommendationsForMode(
        state.stocks,
        event.profile,
        resolveTabMode(dynamicUI, "RECOMMENDATIONS"),
        [],
      );
      return {
        ...state,
        appStage: "DASHBOARD",
        profile: event.profile,
        layoutPreset,
        activeTab: defaultTab,
        dynamicUI,
        uiPersonalization,
        componentCompositions,
        recommendations,
        excludedRecommendationSymbols: [],
        recentStockSymbol: recommendations[0]?.symbol,
        toast: toast("프로필이 저장됐어요", "프로필에 맞춰 추천과 화면 모드를 다시 계산했습니다.", "success"),
      };
    }

    case "SET_LAYOUT_PRESET":
      return {
        ...state,
        layoutPreset: event.preset,
        uiPersonalization: personalizationForProfile(state.profile, event.preset, "layout preset"),
        toast: toast("화면 모드 변경", `${event.preset} 프리셋으로 전환했습니다.`, "success"),
      };

    case "SET_ACTIVE_TAB":
      return { ...state, activeTab: event.tab };

    case "SET_ACTIVE_SUB_TAB":
      return {
        ...state,
        activeTab: event.tab,
        activeSubTabs: {
          ...state.activeSubTabs,
          [event.tab]: isSubTabForTab(event.tab, event.subTab) ? event.subTab : defaultSubTabs[event.tab],
        },
      };

    case "APPLY_VIEW_MODE":
      if (event.scope === "GLOBAL") {
        const dynamicUI = {
          ...state.dynamicUI,
          globalMode: {
            ...state.dynamicUI.globalMode,
            ...event.mode,
          },
        };
        const recommendationModeChanged = !sameMode(
          resolveTabMode(state.dynamicUI, "RECOMMENDATIONS"),
          resolveTabMode(dynamicUI, "RECOMMENDATIONS"),
        );
        const recommendations = recommendationModeChanged
          ? recommendationsForMode(state, dynamicUI)
          : state.recommendations;
        return {
          ...state,
          dynamicUI,
          recommendations,
          recentStockSymbol: recommendationModeChanged
            ? recommendations[0]?.symbol ?? state.recentStockSymbol
            : state.recentStockSymbol,
          toast: toast(
            "화면 모드 변경",
            recommendationModeChanged
              ? "전체 화면 모드와 추천 기준이 함께 적용되었습니다."
              : "전체 화면 모드가 적용되었습니다.",
            "success",
          ),
        };
      }
      const dynamicUI = {
        ...state.dynamicUI,
        componentModes: {
          ...state.dynamicUI.componentModes,
          [event.scope]: {
            ...state.dynamicUI.componentModes[event.scope],
            ...event.mode,
          },
        },
      };
      const recommendationModeChanged = !sameMode(
        resolveTabMode(state.dynamicUI, "RECOMMENDATIONS"),
        resolveTabMode(dynamicUI, "RECOMMENDATIONS"),
      );
      const recommendations = recommendationModeChanged
        ? recommendationsForMode(state, dynamicUI)
        : state.recommendations;
      return {
        ...state,
        dynamicUI,
        recommendations,
        recentStockSymbol: recommendationModeChanged
          ? recommendations[0]?.symbol ?? state.recentStockSymbol
          : state.recentStockSymbol,
        toast: toast(
          "탭 모드 변경",
          recommendationModeChanged
            ? "현재 탭의 보기 방식과 추천 기준이 함께 적용되었습니다."
            : "현재 탭의 보기 방식이 적용되었습니다.",
          "success",
        ),
      };

    case "SET_APP_THEME":
      return {
        ...state,
        dynamicUI: {
          ...state.dynamicUI,
          themeId: event.themeId,
        },
        toast: toast("테마 변경", "전체 배경 테마가 적용되었습니다.", "success"),
      };

    case "SET_APP_FONT_SCALE":
      return {
        ...state,
        dynamicUI: {
          ...state.dynamicUI,
          fontScale: event.fontScale,
        },
        uiPersonalization: {
          ...state.uiPersonalization,
          fontScale: event.fontScale,
        },
        toast: toast("글자 크기 변경", "전체 글자 크기가 적용되었습니다.", "success"),
      };

    case "APPLY_UI_PERSONALIZATION":
      return {
        ...state,
        uiPersonalization: sanitizeUIPersonalization(
          event.personalization,
          state.uiPersonalization,
        ),
        toast: toast("UI 개인화 적용", event.personalization.reason, "success"),
      };

    case "APPLY_COMPONENT_COMPOSITION": {
      const composition = sanitizeComponentComposition(
        event.composition,
        componentCompositionsForProfile(state.profile)["MODAL.STOCK_DETAIL"] ?? event.composition,
      );
      return {
        ...state,
        componentCompositions: {
          ...state.componentCompositions,
          [composition.surface]: composition,
        },
        toast: toast("컴포넌트 구성 적용", composition.reason, "success"),
      };
    }

    case "ADD_CHAT_MESSAGE":
      return { ...state, chatMessages: [...state.chatMessages, event.message] };

    case "OPEN_MODAL":
      return { ...state, activeModal: event.modal };

    case "CLOSE_MODAL":
      return { ...state, activeModal: undefined, tradeTicket: undefined };

    case "SET_TRADE_TICKET":
      return {
        ...state,
        tradeTicket: event.ticket,
        activeModal: { type: "TRADE_TICKET" },
        recentStockSymbol: event.ticket.symbol,
      };

    case "UPDATE_TRADE_QUANTITY":
      return {
        ...state,
        tradeTicket: state.tradeTicket
          ? {
              ...state.tradeTicket,
              quantity: event.quantity,
              inlineError: undefined,
            }
          : undefined,
      };

    case "CONFIRM_VIRTUAL_TRADE": {
      const result = confirmVirtualTrade(state);
      if (!result.ok) {
        return {
          ...state,
          tradeTicket: state.tradeTicket
            ? {
                ...state.tradeTicket,
                inlineError: result.error,
              }
            : state.tradeTicket,
          toast: toast("가상 체결 실패", result.error, "error"),
        };
      }
      const stock = state.stocks.find((item) => item.symbol === result.trade.symbol);
      return {
        ...state,
        portfolio: result.portfolio,
        activeModal: undefined,
        tradeTicket: undefined,
        recentStockSymbol: result.trade.symbol,
        toast: toast(
          "가상 체결 완료",
          `${stock?.name ?? result.trade.symbol} ${result.trade.quantity}주 ${result.trade.side === "BUY" ? "매수" : "매도"}가 반영되었습니다.`,
          "success",
        ),
      };
    }

    case "ADD_TO_WATCHLIST": {
      if (state.watchlistSymbols.includes(event.symbol)) {
        return {
          ...state,
          toast: toast("이미 관심 종목입니다", "관심 목록에 같은 종목이 있습니다.", "info"),
        };
      }
      return {
        ...state,
        watchlistSymbols: [...state.watchlistSymbols, event.symbol],
        toast: toast("관심 종목 추가", "관심 목록에 추가했습니다.", "success"),
      };
    }

    case "REMOVE_FROM_WATCHLIST":
      return {
        ...state,
        watchlistSymbols: state.watchlistSymbols.filter((symbol) => symbol !== event.symbol),
        toast: toast("관심 종목 해제", "관심 목록에서 제거했습니다.", "success"),
      };

    case "SET_RECOMMENDATIONS":
      return {
        ...state,
        recommendations: event.recommendations,
        excludedRecommendationSymbols:
          event.excludedSymbols ?? state.excludedRecommendationSymbols,
        recentStockSymbol: event.recommendations[0]?.symbol ?? state.recentStockSymbol,
        toast: toast("추천 갱신", "추천 종목을 다시 계산했습니다.", "success"),
      };

    case "SET_RECENT_STOCK":
      return { ...state, recentStockSymbol: event.symbol };

    case "SHOW_TOAST":
      return { ...state, toast: event.toast };

    case "CLEAR_TOAST":
      return { ...state, toast: undefined };

    case "CLEAR_CHANGE_FEEDBACK":
      return { ...state, changeFeedback: undefined };

    case "HYDRATE_STATE": {
      const merged = {
        ...state,
        ...event.state,
        stocks: state.stocks,
        chatMessages: state.chatMessages,
        activeModal: undefined,
        tradeTicket: undefined,
        toast: undefined,
        changeFeedback: undefined,
      };
      const layoutPreset = merged.layoutPreset ?? applyPreset(merged.profile);
      const dynamicUI = mergeDynamicUI(merged.profile, merged.dynamicUI);
      return {
        ...merged,
        layoutPreset,
        activeTab: isAppTab(merged.activeTab) ? merged.activeTab : defaultTab,
        activeSubTabs: sanitizeActiveSubTabs(merged.activeSubTabs),
        dynamicUI,
        uiPersonalization: sanitizeUIPersonalization(
          merged.uiPersonalization,
          personalizationForProfile(merged.profile, layoutPreset, "hydrated profile"),
        ),
        componentCompositions: sanitizeComponentCompositions(
          merged.componentCompositions,
          merged.profile,
        ),
        recommendations: calculateRecommendationsForMode(
          state.stocks,
          merged.profile,
          resolveTabMode(dynamicUI, "RECOMMENDATIONS"),
          merged.excludedRecommendationSymbols,
        ),
      };
    }

    case "RESET_DEMO": {
      clearPersistedState();
      return createInitialState();
    }

    case "APPLY_AI_ACTIONS": {
      const nextState = event.actions.reduce<DemoAppState>((current, action) => {
        switch (action.type) {
          case "SET_LAYOUT_PRESET":
            return demoReducer(current, {
              type: "SET_LAYOUT_PRESET",
              preset: action.payload.preset,
            });
          case "SET_ACTIVE_TAB":
            return demoReducer(current, {
              type: "SET_ACTIVE_TAB",
              tab: action.payload.tab,
            });
          case "SET_ACTIVE_SUB_TAB":
            return demoReducer(current, {
              type: "SET_ACTIVE_SUB_TAB",
              tab: action.payload.tab,
              subTab: action.payload.subTab,
            });
          case "APPLY_VIEW_MODE":
            return demoReducer(current, {
              type: "APPLY_VIEW_MODE",
              scope: action.payload.scope,
              mode: action.payload.mode,
            });
          case "SET_APP_THEME":
            return demoReducer(current, {
              type: "SET_APP_THEME",
              themeId: action.payload.themeId,
            });
          case "SET_APP_FONT_SCALE":
            return demoReducer(current, {
              type: "SET_APP_FONT_SCALE",
              fontScale: action.payload.fontScale,
            });
          case "APPLY_UI_PERSONALIZATION":
            return demoReducer(current, {
              type: "APPLY_UI_PERSONALIZATION",
              personalization: action.payload,
            });
          case "APPLY_COMPONENT_COMPOSITION":
            return demoReducer(current, {
              type: "APPLY_COMPONENT_COMPOSITION",
              composition: action.payload,
            });
          case "OPEN_STOCK_DETAIL":
            return {
              ...current,
              activeModal: { type: "STOCK_DETAIL", symbol: action.payload.symbol },
              recentStockSymbol: action.payload.symbol,
            };
          case "OPEN_TRADE_TICKET":
            return demoReducer(current, {
              type: "SET_TRADE_TICKET",
              ticket: action.payload,
            });
          case "OPEN_COMPARISON_PANEL":
            return {
              ...current,
              comparisonSymbols: action.payload.symbols,
              activeModal: { type: "COMPARISON", symbols: action.payload.symbols },
            };
          case "OPEN_RISK_PANEL":
            return {
              ...current,
              activeModal: { type: "RISK", symbol: action.payload.symbol },
              recentStockSymbol: action.payload.symbol,
            };
          case "SHOW_MARKET_RANKING":
            return {
              ...current,
              activeTab: "MARKET",
              activeModal: {
                type: "MARKET_RANKING",
                rankingType: action.payload.rankingType,
              },
            };
          case "SHOW_PORTFOLIO":
            return { ...current, activeTab: "PORTFOLIO" };
          case "SHOW_WATCHLIST":
            return { ...current, activeTab: "WATCHLIST" };
          case "ADD_TO_WATCHLIST":
            return demoReducer(current, { type: "ADD_TO_WATCHLIST", symbol: action.payload.symbol });
          case "REMOVE_FROM_WATCHLIST":
            return demoReducer(current, {
              type: "REMOVE_FROM_WATCHLIST",
              symbol: action.payload.symbol,
            });
          case "UPDATE_RECOMMENDATIONS":
            return demoReducer(current, {
              type: "SET_RECOMMENDATIONS",
              recommendations: action.payload.recommendations,
              excludedSymbols: action.payload.excludedSymbols,
            });
          case "SHOW_TOAST":
            return demoReducer(current, { type: "SHOW_TOAST", toast: action.payload });
          case "ASK_CLARIFYING_QUESTION":
            return {
              ...current,
              chatMessages: [
                ...current.chatMessages,
                assistantMessage(action.payload.question, [action.type]),
              ],
            };
          default:
            return current;
        }
      }, state);
      const feedback = buildChangeFeedback(event.actions);
      return feedback ? { ...nextState, changeFeedback: feedback } : nextState;
    }

    default:
      return state;
  }
}

type DemoContextValue = {
  state: DemoAppState;
  dispatch: Dispatch<DemoEvent>;
};

const DemoContext = createContext<DemoContextValue | undefined>(undefined);

export function DemoProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(demoReducer, undefined, createInitialState);

  useEffect(() => {
    const persisted = loadPersistedState();
    if (persisted) dispatch({ type: "HYDRATE_STATE", state: persisted });
  }, []);

  useEffect(() => {
    savePersistedState(state);
  }, [state]);

  const value = useMemo(() => ({ state, dispatch }), [state]);

  return <DemoContext.Provider value={value}>{children}</DemoContext.Provider>;
}

export function useDemoStore() {
  const value = useContext(DemoContext);
  if (!value) throw new Error("useDemoStore must be used inside DemoProvider");
  return value;
}
