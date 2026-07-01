import { resolveTabMode } from "@/features/dashboard/viewConfig";
import { calculateRecommendationsForMode } from "@/features/recommendations/scoring";
import { findAllStocksByText, findStockByText } from "@/features/stocks/stockLookup";
import type {
  AIChatResponse,
  AppTabId,
  AppThemeId,
  DashboardSubTabId,
  DemoAppState,
  InformationDensity,
  InvestmentRiskMode,
  RankingType,
  SkillMode,
  UIAction,
} from "@/types/domain";

const subTabKeywords: { tab: AppTabId; subTab: DashboardSubTabId; keywords: string[] }[] = [
  { tab: "ASSET_SUMMARY", subTab: "ASSET_SUMMARY.SUMMARY", keywords: ["자산 요약", "자산현황", "총 평가금액", "요약"] },
  { tab: "ASSET_SUMMARY", subTab: "ASSET_SUMMARY.ALLOCATION", keywords: ["자산 배분", "배분", "비중", "섹터 비중"] },
  { tab: "ASSET_SUMMARY", subTab: "ASSET_SUMMARY.PERFORMANCE", keywords: ["성과", "수익률 흐름", "성과 탭"] },
  { tab: "PORTFOLIO", subTab: "PORTFOLIO.HOLDINGS", keywords: ["보유", "보유 종목"] },
  { tab: "PORTFOLIO", subTab: "PORTFOLIO.TRADES", keywords: ["체결", "거래 기록", "매수 기록", "매도 기록"] },
  { tab: "PORTFOLIO", subTab: "PORTFOLIO.DIAGNOSIS", keywords: ["진단", "포트폴리오 진단", "집중도"] },
  { tab: "RECOMMENDATIONS", subTab: "RECOMMENDATIONS.PICKS", keywords: ["추천 목록", "추천 종목"] },
  { tab: "RECOMMENDATIONS", subTab: "RECOMMENDATIONS.POPULAR", keywords: ["인기", "인기 종목", "인기주", "핫한 종목", "많이 보는 종목"] },
  { tab: "RECOMMENDATIONS", subTab: "RECOMMENDATIONS.RATIONALE", keywords: ["추천 근거", "근거", "왜 추천"] },
  { tab: "RECOMMENDATIONS", subTab: "RECOMMENDATIONS.EXCLUDED", keywords: ["제외", "제외 목록", "추천 제외"] },
  { tab: "WATCHLIST", subTab: "WATCHLIST.LIST", keywords: ["관심 목록", "관심 종목"] },
  { tab: "WATCHLIST", subTab: "WATCHLIST.SIGNALS", keywords: ["관심 신호", "신호", "모멘텀 변화"] },
  { tab: "WATCHLIST", subTab: "WATCHLIST.NOTES", keywords: ["메모", "관찰 메모", "관찰 포인트"] },
  { tab: "MARKET", subTab: "MARKET.STOCKS", keywords: ["주식 시장", "주식"] },
  { tab: "MARKET", subTab: "MARKET.ETF", keywords: ["ETF", "etf"] },
  { tab: "MARKET", subTab: "MARKET.BONDS", keywords: ["채권", "금리"] },
  { tab: "MARKET", subTab: "MARKET.RANKING", keywords: ["랭킹", "순위", "시장 랭킹"] },
];

function subTabFrom(message: string) {
  return subTabKeywords.find((item) => item.keywords.some((keyword) => message.includes(keyword)));
}

function quantityFrom(message: string) {
  const match = message.match(/(\d+)\s*(주|개)?/);
  return match ? Number(match[1]) : undefined;
}

function rankingTypeFrom(message: string): RankingType | undefined {
  if (message.includes("급등")) return "GAINERS";
  if (message.includes("급락")) return "LOSERS";
  if (message.includes("거래량")) return "VOLUME";
  if (message.toLowerCase().includes("etf")) return "ETF";
  return undefined;
}

function tradeSideFrom(message: string): "BUY" | "SELL" | undefined {
  if (/(사고|사줘|매수|사고싶|살래|구매)/.test(message)) return "BUY";
  if (/(팔고|팔아|매도|팔고싶)/.test(message)) return "SELL";
  return undefined;
}

function tabFrom(message: string): AppTabId | undefined {
  if (/자산|현금|총평가|총 수익률/.test(message)) return "ASSET_SUMMARY";
  if (/포트폴리오|보유|체결/.test(message)) return "PORTFOLIO";
  if (/추천/.test(message)) return "RECOMMENDATIONS";
  if (/관심/.test(message)) return "WATCHLIST";
  if (/시장|급등|급락|거래량|ETF|채권|금리/.test(message)) return "MARKET";
  return undefined;
}

function isTabNavigation(message: string) {
  return (
    Boolean(tabFrom(message)) &&
    /탭|화면|보여|열어|이동|가줘|켜줘/.test(message) &&
    !/랭킹|급등|급락|거래량급증/.test(message) &&
    !tradeSideFrom(message) &&
    !(message.includes("추천") && /다시|새로|제외|빼/.test(message))
  );
}

function themeFrom(message: string): AppThemeId | undefined {
  if (!/테마|배경|색|색감|분위기|어둡|다크|초록|그린|아이보리|블루/.test(message)) return undefined;
  if (/어둡|다크|검정|블랙/.test(message)) return "FOCUS_DARK";
  if (/초록|그린|안정/.test(message)) return "SOFT_GREEN";
  if (/아이보리|따뜻|웜/.test(message)) return "WARM_IVORY";
  if (/블루|파랑|차분/.test(message)) return "CALM_BLUE";
  return undefined;
}

function fontScaleFrom(message: string): "NORMAL" | "LARGE" | undefined {
  if (!/글자|폰트|텍스트|글씨/.test(message)) return undefined;
  if (/크게|키워|큰/.test(message)) return "LARGE";
  if (/보통|기본|원래|작게/.test(message)) return "NORMAL";
  return undefined;
}

function viewModeFrom(message: string) {
  const mode: Partial<{
    riskMode: InvestmentRiskMode;
    skillMode: SkillMode;
    density: InformationDensity;
  }> = {};

  if (/안정형|안정 모드|방어적/.test(message)) mode.riskMode = "SAFE";
  else if (/균형형|균형 모드/.test(message)) mode.riskMode = "BALANCED";
  else if (/공격형|공격 모드/.test(message)) mode.riskMode = "AGGRESSIVE";

  if (/초보자|초보 모드|초보 화면|쉽게|쉬운/.test(message)) mode.skillMode = "BEGINNER";
  else if (/중급자|중급 모드|중급 화면/.test(message)) mode.skillMode = "INTERMEDIATE";
  else if (/전문가|전문가 모드|전문가 화면|고급|상급/.test(message)) mode.skillMode = "EXPERT";

  if (/정보량|정보|내용|자세히|간단|압축|많이|조금/.test(message)) {
    if (/조금|간단|압축|줄여|적게/.test(message)) mode.density = "LOW";
    else if (/중간|보통|기본/.test(message)) mode.density = "MEDIUM";
    else if (/많이|자세히|상세|늘려|풍부/.test(message)) mode.density = "HIGH";
  }

  return Object.keys(mode).length > 0 ? mode : undefined;
}

function viewScopeFrom(message: string, state: DemoAppState): "GLOBAL" | AppTabId {
  if (/전체|앱|전역|모든/.test(message)) return "GLOBAL";
  return tabFrom(message) ?? state.activeTab ?? "ASSET_SUMMARY";
}

function isPersonalizationRequest(message: string) {
  return /개인화|맞춤|맞춰|성향/.test(message);
}

function buildContext(state: DemoAppState, recentStockSymbol?: string): AIChatResponse["latestContext"] {
  return {
    currentLayoutPreset: state.layoutPreset,
    recentStockSymbol: recentStockSymbol ?? state.recentStockSymbol,
    recentRecommendationSymbols: state.recommendations.map((item) => item.symbol),
    excludedRecommendationSymbols: state.excludedRecommendationSymbols,
  };
}

export function mockAIChat(message: string, state: DemoAppState): AIChatResponse {
  const normalized = message.trim();
  const actions: UIAction[] = [];
  const stock = findStockByText(state.stocks, normalized);
  const tradeSide = tradeSideFrom(normalized);
  const quantity = quantityFrom(normalized);
  const lower = normalized.toLowerCase();
  const requestedSubTab = subTabFrom(normalized);

  if (
    requestedSubTab &&
    /(보여|열어|이동|가줘|켜줘|탭|화면)/.test(normalized) &&
    !tradeSide
  ) {
    actions.push({
      type: "SET_ACTIVE_SUB_TAB",
      payload: { tab: requestedSubTab.tab, subTab: requestedSubTab.subTab },
    });
    return {
      message: `${requestedSubTab.subTab} 화면으로 이동했어요.`,
      actions,
      latestContext: buildContext(state),
    };
  }

  if (isTabNavigation(normalized)) {
    actions.push({ type: "SET_ACTIVE_TAB", payload: { tab: tabFrom(normalized) ?? "ASSET_SUMMARY" } });
    return {
      message: "요청한 탭으로 이동했어요.",
      actions,
      latestContext: buildContext(state),
    };
  }

  const themeId = themeFrom(normalized);
  if (themeId) {
    actions.push({ type: "SET_APP_THEME", payload: { themeId } });
    return {
      message: "전체 배경 테마를 바꿨어요.",
      actions,
      latestContext: buildContext(state),
    };
  }

  const fontScale = fontScaleFrom(normalized);
  if (fontScale) {
    actions.push({ type: "SET_APP_FONT_SCALE", payload: { fontScale } });
    return {
      message: "전체 글자 크기를 바꿨어요.",
      actions,
      latestContext: buildContext(state),
    };
  }

  const viewMode = viewModeFrom(normalized);
  if (viewMode && /화면|모드|보기|정보량|탭|전체|컴포넌트|자세히|간단|초보|중급|전문가|안정형|균형형|공격형/.test(normalized)) {
    actions.push({
      type: "APPLY_VIEW_MODE",
      payload: { scope: viewScopeFrom(normalized, state), mode: viewMode },
    });
    return {
      message: "요청한 보기 모드를 적용했어요.",
      actions,
      latestContext: buildContext(state),
    };
  }

  if (actions.length === 0 && isPersonalizationRequest(normalized)) {
    actions.push({
      type: "APPLY_VIEW_MODE",
      payload: {
        scope: "GLOBAL",
        mode: {
          riskMode: state.profile.riskProfile,
          skillMode: state.profile.skillLevel,
          density:
            state.profile.uiDensity === "SIMPLE"
              ? "LOW"
              : state.profile.uiDensity === "DETAILED"
                ? "HIGH"
                : "MEDIUM",
        },
      },
    });
    return {
      message: "사용자 성향에 맞춰 보기 모드를 다시 적용했어요.",
      actions,
      latestContext: buildContext(state),
    };
  }

  if (normalized.includes("1위") && (normalized.includes("제외") || normalized.includes("빼"))) {
    const excludedSymbol = state.recommendations[0]?.symbol;
    const excludedSymbols = excludedSymbol
      ? Array.from(new Set([...state.excludedRecommendationSymbols, excludedSymbol]))
      : state.excludedRecommendationSymbols;
    const recommendations = calculateRecommendationsForMode(
      state.stocks,
      state.profile,
      resolveTabMode(state.dynamicUI, "RECOMMENDATIONS"),
      excludedSymbols,
    );
    actions.push({
      type: "UPDATE_RECOMMENDATIONS",
      payload: { recommendations, excludedSymbols },
    });
    return {
      message: "현재 추천 1위 종목을 제외하고 추천 목록을 다시 계산했어요.",
      actions,
      latestContext: buildContext(state, recommendations[0]?.symbol),
    };
  }

  if (stock && (normalized.includes("제외") || normalized.includes("빼")) && normalized.includes("추천")) {
    const excludedSymbols = Array.from(new Set([...state.excludedRecommendationSymbols, stock.symbol]));
    const recommendations = calculateRecommendationsForMode(
      state.stocks,
      state.profile,
      resolveTabMode(state.dynamicUI, "RECOMMENDATIONS"),
      excludedSymbols,
    );
    actions.push({
      type: "UPDATE_RECOMMENDATIONS",
      payload: { recommendations, excludedSymbols },
    });
    return {
      message: `${stock.name}을 제외하고 추천 목록을 다시 계산했어요.`,
      actions,
      latestContext: buildContext(state, recommendations[0]?.symbol),
    };
  }

  if (normalized.includes("추천") && (normalized.includes("다시") || normalized.includes("새로"))) {
    const recommendations = calculateRecommendationsForMode(
      state.stocks,
      state.profile,
      resolveTabMode(state.dynamicUI, "RECOMMENDATIONS"),
      state.excludedRecommendationSymbols,
    );
    actions.push({
      type: "UPDATE_RECOMMENDATIONS",
      payload: { recommendations, excludedSymbols: state.excludedRecommendationSymbols },
    });
    return {
      message: "프로필과 제외 목록을 기준으로 추천 종목을 다시 계산했어요.",
      actions,
      latestContext: buildContext(state, recommendations[0]?.symbol),
    };
  }

  if (normalized.includes("비교")) {
    const stocks = findAllStocksByText(state.stocks, normalized);
    const symbols =
      stocks.length >= 2
        ? stocks.slice(0, 3).map((item) => item.symbol)
        : state.recommendations.slice(0, 2).map((item) => item.symbol);
    if (symbols.length >= 2) {
      actions.push({ type: "OPEN_COMPARISON_PANEL", payload: { symbols } });
      return {
        message: "선택한 종목들을 비교 팝업으로 열었어요.",
        actions,
        latestContext: buildContext(state, symbols[0]),
      };
    }
  }

  if (normalized.includes("관심")) {
    if (!stock) {
      actions.push({
        type: "SET_ACTIVE_TAB",
        payload: { tab: "WATCHLIST" },
      });
      return { message: "관심 탭으로 이동했어요.", actions, latestContext: buildContext(state) };
    }
    const actionType = normalized.includes("해제") || normalized.includes("삭제") ? "REMOVE_FROM_WATCHLIST" : "ADD_TO_WATCHLIST";
    actions.push({ type: actionType, payload: { symbol: stock.symbol } } as UIAction);
    return {
      message:
        actionType === "ADD_TO_WATCHLIST"
          ? `${stock.name}을 관심 종목에 추가했어요.`
          : `${stock.name}을 관심 종목에서 해제했어요.`,
      actions,
      latestContext: buildContext(state, stock.symbol),
    };
  }

  if (normalized.includes("포트폴리오") || normalized.includes("내 자산")) {
    actions.push({ type: "SET_ACTIVE_TAB", payload: { tab: "PORTFOLIO" } });
    return {
      message: "포트폴리오 탭으로 이동했어요.",
      actions,
      latestContext: { ...buildContext(state), activePanel: "portfolio" },
    };
  }

  if (normalized.includes("랭킹") || normalized.includes("시장")) {
    actions.push({ type: "SHOW_MARKET_RANKING", payload: { rankingType: rankingTypeFrom(lower) } });
    return {
      message: "시장 랭킹을 팝업으로 열었어요.",
      actions,
      latestContext: { ...buildContext(state), activePanel: "marketRanking" },
    };
  }

  if (normalized.includes("위험") || normalized.includes("리스크")) {
    const symbol = stock?.symbol ?? state.recentStockSymbol;
    if (!symbol) {
      actions.push({
        type: "ASK_CLARIFYING_QUESTION",
        payload: { question: "리스크를 확인할 종목명을 알려주세요." },
      });
      return {
        message: "종목명이 필요해요.",
        actions,
        latestContext: buildContext(state),
      };
    }
    actions.push({ type: "OPEN_RISK_PANEL", payload: { symbol } });
    return {
      message: "선택한 종목의 리스크 팝업을 열었어요.",
      actions,
      latestContext: { ...buildContext(state, symbol), activePanel: "risk" },
    };
  }

  if (stock && tradeSide) {
    actions.push({
      type: "OPEN_TRADE_TICKET",
      payload: {
        symbol: stock.symbol,
        side: tradeSide,
        quantity,
        priceType: "CURRENT_PRICE",
      },
    });
    return {
      message: `${stock.name} 현재가 기준 ${tradeSide === "BUY" ? "매수" : "매도"}창을 열었어요. 체결은 버튼을 직접 눌러야 합니다.`,
      actions,
      latestContext: { ...buildContext(state, stock.symbol), activePanel: "tradeTicket" },
    };
  }

  if (!stock && tradeSide && normalized.includes("추천") && state.recommendations[0]) {
    const symbol = state.recommendations[0].symbol;
    actions.push({
      type: "OPEN_TRADE_TICKET",
      payload: {
        symbol,
        side: tradeSide,
        quantity,
        priceType: "CURRENT_PRICE",
      },
    });
    return {
      message: "추천 1위 종목 기준으로 주문창을 열었어요.",
      actions,
      latestContext: { ...buildContext(state, symbol), activePanel: "tradeTicket" },
    };
  }

  if (stock && /(보여|상세|정보|열어)/.test(normalized)) {
    actions.push({ type: "OPEN_STOCK_DETAIL", payload: { symbol: stock.symbol } });
    return {
      message: `${stock.name} 상세 팝업을 열었어요.`,
      actions,
      latestContext: { ...buildContext(state, stock.symbol), activePanel: "stockDetail" },
    };
  }

  if (actions.length > 0) {
    return {
      message: "요청한 화면 모드로 전환했어요.",
      actions,
      latestContext: buildContext(state),
    };
  }

  return {
    message:
      "지금 데모에서는 종목 상세, 가상 주문창, 추천 다시 계산, 시장 랭킹, 관심 종목, 보기 모드 변경을 할 수 있어요.",
    actions: [],
    latestContext: buildContext(state),
  };
}
