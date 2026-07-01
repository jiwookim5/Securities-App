# State & Action Design: AI Trading Demo

## Current State And Action Addendum

This section reflects the current implemented state contract.

### Added State Fields

`DemoAppState` now persists the active tab and dynamic UI state.

```ts
type DemoAppState = {
  activeTab: AppTabId;
  dynamicUI: DynamicUIState;
};

type DynamicUIState = {
  globalMode: ViewMode;
  componentModes: Partial<Record<AppTabId, Partial<ViewMode>>>;
  themeId: AppThemeId;
  fontScale: "NORMAL" | "LARGE";
};
```

`dynamicUI` controls the global view mode, optional tab-specific overrides, the global theme, and global font size.

### Added UI Actions

```ts
type UIAction =
  | { type: "SET_ACTIVE_TAB"; payload: { tab: AppTabId } }
  | { type: "APPLY_VIEW_MODE"; payload: { scope: "GLOBAL" | AppTabId; mode: Partial<ViewMode> } }
  | { type: "SET_APP_THEME"; payload: { themeId: AppThemeId } }
  | { type: "SET_APP_FONT_SCALE"; payload: { fontScale: "NORMAL" | "LARGE" } }
  | { type: "APPLY_UI_PERSONALIZATION"; payload: UIPersonalization }
  | { type: "APPLY_COMPONENT_COMPOSITION"; payload: ComponentComposition };
```

The first four actions are the current dynamic UI contract. The older personalization/composition actions remain in the type system for compatibility.

### Routing Contract

The backend router extracts exactly one action-like intent. Dynamic UI requests are routed to `navigation_worker`, `view_mode_worker`, `theme_worker`, or `font_worker`.

### Current Behavior

- `포트폴리오 보여줘` activates the portfolio tab.
- `전체를 초보자 화면으로 바꿔줘` changes the global view mode.
- `포트폴리오는 전문가처럼 보여줘` changes only the portfolio tab mode.
- `추천 탭은 정보를 자세히 보여줘` changes only the recommendation tab density.
- `배경을 어둡게 해줘` applies the global focus dark theme.
- `글자를 크게 해줘` applies the large font token.
- action-like multi-intent messages clarify and return `actions: []`.

### Verification Contract

The Playwright 10x30 feedback gate validates both the AI action payload and the resulting frontend state/DOM for every turn.

## 1. Purpose

이 문서는 데모 앱의 client state, reducer event, AI action 실행 규칙을 정의한다.

현재 데모는 DB 없이 브라우저 상태로 동작하지만, FastAPI + LangGraph + Gemini Flash AI runtime은 연결되어 있다. 이후 Next.js API와 Postgres로 확장할 수 있도록 상태와 action의 경계를 유지한다.

핵심 원칙은 다음과 같다.

- 메인 대시보드는 요약과 진입점만 보여준다.
- 종목, 뉴스, 차트, 재무, 리스크, 비교 상세는 팝업에서 보여준다.
- AI는 미리 정의된 UI action만 반환한다.
- AI는 가상 체결을 실행하지 않는다.
- 가상 체결은 사용자가 주문 모달의 버튼을 직접 클릭할 때만 실행된다.

## 2. State Ownership

### v0 Client State

v0에서는 모든 데모 상태를 브라우저에 둔다. 구현은 React reducer + Context를 기본으로 한다. 상태가 커지면 Zustand로 옮길 수 있지만, 첫 구현은 reducer가 추적하기 쉽다.

```ts
type DemoAppState = {
  appStage: AppStage;
  profile: UserProfile;
  layoutPreset: LayoutPreset;
  stocks: StockMock[];
  recommendations: Recommendation[];
  excludedRecommendationSymbols: string[];
  portfolio: PortfolioState;
  watchlistSymbols: string[];
  chatMessages: ChatMessage[];
  recentStockSymbol?: string;
  activeModal?: ActiveModal;
  tradeTicket?: TradeTicketDraft;
  comparisonSymbols: string[];
  toast?: ToastMessage;
};
```

### Later Server State

v1 이후 서버/DB로 옮길 상태는 다음이다.

| State | v0 owner | v1 owner |
| --- | --- | --- |
| `profile` | client | DB |
| `portfolio` | client | DB |
| `watchlistSymbols` | client | DB |
| `recommendations` | client | recommendation cache |
| `excludedRecommendationSymbols` | client | AI session context |
| `layoutPreset` | client | AI session |
| `recentStockSymbol` | client | AI session context |
| `chatMessages` | client | client only or optional log |

### Browser-only State

아래 값은 v1에서도 브라우저 상태로 둔다.

- `activeModal`
- `tradeTicket`
- `comparisonSymbols`
- `toast`
- 채팅 입력 중 텍스트
- 팝업 내부 탭 상태
- 차트 기간 탭

## 3. Core Types

```ts
type AppStage = "ENTRY" | "ONBOARDING" | "DASHBOARD";

type LayoutPreset =
  | "BEGINNER_SAFE"
  | "BEGINNER_GROWTH"
  | "BALANCED_DASHBOARD"
  | "NEWS_MOMENTUM"
  | "FUNDAMENTAL_INVESTOR"
  | "EXPERT_TRADING";

type ActiveModal =
  | { type: "STOCK_DETAIL"; symbol: string }
  | { type: "TRADE_TICKET" }
  | { type: "COMPARISON"; symbols: string[] }
  | { type: "RISK"; symbol: string }
  | { type: "PORTFOLIO" }
  | { type: "WATCHLIST" }
  | { type: "MARKET_RANKING"; rankingType?: RankingType };

type UserProfile = {
  skillLevel: "BEGINNER" | "INTERMEDIATE" | "EXPERT";
  riskProfile: "SAFE" | "BALANCED" | "AGGRESSIVE";
  investmentHorizon: "SHORT" | "MID" | "LONG";
  interestedSectors: string[];
  preferredInfoTypes: string[];
  uiDensity: "SIMPLE" | "NORMAL" | "DETAILED";
  accessibilityMode: "DEFAULT" | "LARGE_TEXT" | "HIGH_CONTRAST";
};
```

## 4. Portfolio Types

```ts
type PortfolioState = {
  initialCash: number;
  cashBalance: number;
  holdings: Holding[];
  tradeHistory: TradeHistoryItem[];
};

type Holding = {
  symbol: string;
  quantity: number;
  averagePrice: number;
};

type TradeHistoryItem = {
  id: string;
  symbol: string;
  side: "BUY" | "SELL";
  quantity: number;
  price: number;
  totalAmount: number;
  executedAt: string;
};

type TradeTicketDraft = {
  symbol: string;
  side: "BUY" | "SELL";
  quantity?: number;
  priceType: "CURRENT_PRICE";
  inlineError?: string;
};
```

## 5. Stock and Recommendation Types

```ts
type StockMock = {
  symbol: string;
  name: string;
  market: "KOSPI" | "KOSDAQ";
  assetType: "STOCK" | "ETF";
  sector: string;
  currentPrice: number;
  changeRate: number;
  volume: number;
  marketCap: number;
  per: number | null;
  pbr: number | null;
  roe: number | null;
  dividendYield: number | null;
  riskLevel: "LOW" | "MEDIUM" | "HIGH";
  volatilityScore: number;
  momentumScore: number;
  fundamentalScore: number;
  dividendScore: number;
  stabilityScore: number;
  news: StockNews[];
  prices: StockPricePoint[];
  aiSummary: string;
};

type Recommendation = {
  rank: number;
  symbol: string;
  fitScore: number;
  riskLevel: "LOW" | "MEDIUM" | "HIGH";
  reason: string;
  profileFitReason: string;
  keyRisks: string[];
};
```

## 6. Chat Types

```ts
type ChatMessage = {
  id: string;
  role: "USER" | "ASSISTANT" | "SYSTEM";
  content: string;
  createdAt: string;
  actionTypes?: UIAction["type"][];
};

type AIChatResponse = {
  message: string;
  actions: UIAction[];
  latestContext: AISessionContext;
};

type AISessionContext = {
  currentLayoutPreset: LayoutPreset;
  recentStockSymbol?: string;
  recentRecommendationSymbols: string[];
  excludedRecommendationSymbols: string[];
  activePanel?: "stockDetail" | "tradeTicket" | "comparison" | "risk" | "portfolio" | "watchlist" | "marketRanking";
};
```

## 7. UI Action Contract

AI action은 화면 상태를 바꾸는 명령이다. 거래 실행, 현금 변경, 보유 수량 변경은 action contract에 포함하지 않는다.

```ts
type UIAction =
  | { type: "SET_ACTIVE_TAB"; payload: { tab: AppTabId } }
  | { type: "APPLY_VIEW_MODE"; payload: { scope: "GLOBAL" | AppTabId; mode: Partial<ViewMode> } }
  | { type: "SET_APP_THEME"; payload: { themeId: AppThemeId } }
  | { type: "SET_APP_FONT_SCALE"; payload: { fontScale: "NORMAL" | "LARGE" } }
  | { type: "OPEN_STOCK_DETAIL"; payload: { symbol: string } }
  | { type: "OPEN_TRADE_TICKET"; payload: TradeTicketDraft }
  | { type: "OPEN_COMPARISON_PANEL"; payload: { symbols: string[] } }
  | { type: "OPEN_RISK_PANEL"; payload: { symbol: string; explanation?: string } }
  | { type: "SHOW_MARKET_RANKING"; payload: { rankingType?: RankingType } }
  | { type: "SHOW_PORTFOLIO"; payload: Record<string, never> }
  | { type: "SHOW_WATCHLIST"; payload: Record<string, never> }
  | { type: "ADD_TO_WATCHLIST"; payload: { symbol: string } }
  | { type: "REMOVE_FROM_WATCHLIST"; payload: { symbol: string } }
  | { type: "UPDATE_RECOMMENDATIONS"; payload: { recommendations: Recommendation[]; excludedSymbols?: string[] } }
  | { type: "SHOW_TOAST"; payload: ToastMessage }
  | { type: "ASK_CLARIFYING_QUESTION"; payload: { question: string } };
```

### Explicitly Forbidden AI Actions

아래 action은 만들지 않는다.

```ts
type ForbiddenAction =
  | "EXECUTE_VIRTUAL_TRADE"
  | "UPDATE_CASH_BALANCE"
  | "UPDATE_HOLDINGS"
  | "CHANGE_CURRENT_PRICE"
  | "HIDE_RISK_NOTICE"
  | "CHANGE_USER_PROFILE_WITHOUT_CONFIRMATION";
```

## 8. Reducer Events

Reducer event는 UI action보다 넓다. 사용자 클릭, 온보딩, 채팅 입력, 체결 버튼 클릭 등 앱 내부 이벤트를 모두 처리한다.

```ts
type DemoEvent =
  | { type: "ENTER_DEMO" }
  | { type: "COMPLETE_ONBOARDING"; profile: UserProfile }
  | { type: "SET_ACTIVE_TAB"; tab: AppTabId }
  | { type: "APPLY_VIEW_MODE"; scope: "GLOBAL" | AppTabId; mode: Partial<ViewMode> }
  | { type: "SET_APP_THEME"; themeId: AppThemeId }
  | { type: "SET_APP_FONT_SCALE"; fontScale: "NORMAL" | "LARGE" }
  | { type: "ADD_CHAT_MESSAGE"; message: ChatMessage }
  | { type: "APPLY_AI_ACTIONS"; actions: UIAction[] }
  | { type: "OPEN_MODAL"; modal: ActiveModal }
  | { type: "CLOSE_MODAL" }
  | { type: "SET_TRADE_TICKET"; ticket: TradeTicketDraft }
  | { type: "UPDATE_TRADE_QUANTITY"; quantity?: number }
  | { type: "CONFIRM_VIRTUAL_TRADE" }
  | { type: "ADD_TO_WATCHLIST"; symbol: string }
  | { type: "REMOVE_FROM_WATCHLIST"; symbol: string }
  | { type: "SET_RECOMMENDATIONS"; recommendations: Recommendation[]; excludedSymbols?: string[] }
  | { type: "SET_RECENT_STOCK"; symbol?: string }
  | { type: "SHOW_TOAST"; toast: ToastMessage }
  | { type: "CLEAR_TOAST" }
  | { type: "RESET_DEMO" };
```

## 9. Event Flow: Chat Input

```txt
User submits chat text
-> ADD_CHAT_MESSAGE(user)
-> mockAIChat(message, state)
-> ADD_CHAT_MESSAGE(assistant)
-> APPLY_AI_ACTIONS(actions)
-> each action maps to reducer events
-> update latest context fields
```

### Example

```txt
사용자: "삼성전자 5주 사고 싶어"
```

mock AI response:

```json
{
  "message": "삼성전자 현재가 기준 매수창을 열었어요. 수량을 확인한 뒤 가상 체결을 눌러주세요.",
  "actions": [
    {
      "type": "OPEN_TRADE_TICKET",
      "payload": {
        "symbol": "005930",
        "side": "BUY",
        "quantity": 5,
        "priceType": "CURRENT_PRICE"
      }
    }
  ],
  "latestContext": {
    "currentLayoutPreset": "BALANCED_DASHBOARD",
    "recentStockSymbol": "005930",
    "recentRecommendationSymbols": ["005930", "000660", "069500", "005380", "105560"],
    "excludedRecommendationSymbols": [],
    "activePanel": "tradeTicket"
  }
}
```

state result:

```txt
tradeTicket = { symbol: "005930", side: "BUY", quantity: 5, priceType: "CURRENT_PRICE" }
activeModal = { type: "TRADE_TICKET" }
recentStockSymbol = "005930"
```

## 10. Action Execution Mapping

| UIAction | Reducer result |
| --- | --- |
| `SET_ACTIVE_TAB` | `activeTab` 변경 |
| `APPLY_VIEW_MODE` | `dynamicUI.globalMode` 또는 `dynamicUI.componentModes` 변경 |
| `SET_APP_THEME` | `dynamicUI.themeId` 변경 |
| `SET_APP_FONT_SCALE` | `dynamicUI.fontScale` 변경 |
| `OPEN_STOCK_DETAIL` | `activeModal = STOCK_DETAIL`, `recentStockSymbol` 갱신 |
| `OPEN_TRADE_TICKET` | `tradeTicket` 설정, `activeModal = TRADE_TICKET`, `recentStockSymbol` 갱신 |
| `OPEN_COMPARISON_PANEL` | `comparisonSymbols` 설정, `activeModal = COMPARISON` |
| `OPEN_RISK_PANEL` | `activeModal = RISK`, `recentStockSymbol` 갱신 |
| `SHOW_MARKET_RANKING` | `activeModal = MARKET_RANKING` |
| `SHOW_PORTFOLIO` | `activeModal = PORTFOLIO` |
| `SHOW_WATCHLIST` | `activeModal = WATCHLIST` |
| `ADD_TO_WATCHLIST` | 관심 종목 추가, toast 표시 |
| `REMOVE_FROM_WATCHLIST` | 관심 종목 제거, toast 표시 |
| `UPDATE_RECOMMENDATIONS` | 추천 목록과 제외 목록 갱신 |
| `SHOW_TOAST` | toast 표시 |
| `ASK_CLARIFYING_QUESTION` | assistant chat message 추가 |

## 11. Virtual Trade Flow

가상 체결은 AI action으로 실행되지 않는다.

```txt
AI or user opens trade ticket
-> activeModal = TRADE_TICKET
-> user changes quantity if needed
-> user clicks "가상 체결"
-> CONFIRM_VIRTUAL_TRADE reducer event
-> validate
-> update portfolio
-> insert trade history
-> close modal
-> show toast
```

### Buy validation

```ts
quantity >= 1
stock exists
quantity * stock.currentPrice <= portfolio.cashBalance
```

### Sell validation

```ts
quantity >= 1
stock exists
holding exists
quantity <= holding.quantity
```

### Buy update

```ts
cashBalance -= totalAmount;

if holding exists:
  newAveragePrice =
    ((oldAveragePrice * oldQuantity) + (currentPrice * buyQuantity))
    / (oldQuantity + buyQuantity)
  quantity += buyQuantity
else:
  create holding

append trade history
```

### Sell update

```ts
cashBalance += totalAmount;
holding.quantity -= sellQuantity;

if holding.quantity === 0:
  remove holding

append trade history
```

## 12. Recommendation Refresh Flow

```txt
User clicks "추천 다시" or asks chat
-> mock AI/router determines exclusion if any
-> scoring engine computes recommendations
-> SET_RECOMMENDATIONS
-> assistant message explains refresh
```

### Exclusion examples

```txt
"삼성전자는 빼고 다시 추천해줘"
-> excludedSymbols += ["005930"]

"1위 종목 제외하고 다시 추천해줘"
-> excludedSymbols += [recommendations[0].symbol]
```

추천 제외는 현재 세션 범위다. 데모 초기화 시 사라진다.

## 13. Watchlist Flow

관심 종목은 거래가 아니므로 AI action으로 바로 처리할 수 있다.

```txt
User: "삼성전자 관심 종목에 추가해줘"
-> ADD_TO_WATCHLIST action
-> watchlistSymbols includes "005930"
-> toast: "관심 종목에 추가했어요"
```

중복 추가는 성공으로 취급하되 toast 문구만 다르게 한다.

## 14. Modal Rules

- 한 번에 하나의 primary modal만 열린다.
- 새 modal action이 실행되면 기존 modal은 교체된다.
- trade ticket modal이 열려 있는 상태에서 stock detail을 열면 trade ticket은 닫힌다.
- trade ticket의 수량 입력값은 modal이 닫히면 초기화한다.
- comparison modal은 2~3개 종목만 허용한다.
- risk modal은 recent stock이 없으면 clarifying question을 표시한다.

## 15. Persistence

v0에서는 localStorage를 선택적으로 사용한다.

```ts
type PersistedDemoState = Pick<
  DemoAppState,
  | "profile"
  | "layoutPreset"
  | "portfolio"
  | "watchlistSymbols"
  | "excludedRecommendationSymbols"
  | "recentStockSymbol"
>;
```

저장하지 않는 값:

- `activeModal`
- `tradeTicket`
- `toast`
- transient chat input

데모 발표 중 상태가 꼬였을 때를 위해 `RESET_DEMO` 버튼 또는 개발용 hidden command를 둔다.

## 16. Initial State

```ts
const initialDemoState: DemoAppState = {
  appStage: "ENTRY",
  profile: defaultProfile,
  layoutPreset: "BALANCED_DASHBOARD",
  stocks: stockMocks,
  recommendations: [],
  excludedRecommendationSymbols: [],
  portfolio: {
    initialCash: 10_000_000,
    cashBalance: 10_000_000,
    holdings: [],
    tradeHistory: [],
  },
  watchlistSymbols: [],
  chatMessages: [],
  recentStockSymbol: undefined,
  activeModal: undefined,
  tradeTicket: undefined,
  comparisonSymbols: [],
  toast: undefined,
};
```

온보딩 완료 후 추천 8개를 즉시 생성한다.

## 17. Preset Mapping

프로필 저장 시 기본 프리셋을 계산한다.

```ts
function resolveDefaultPreset(profile: UserProfile): LayoutPreset {
  if (profile.skillLevel === "EXPERT") return "EXPERT_TRADING";
  if (
    profile.investmentHorizon === "LONG" &&
    (profile.preferredInfoTypes.includes("FINANCIALS") ||
      profile.preferredInfoTypes.includes("DIVIDEND"))
  ) {
    return "FUNDAMENTAL_INVESTOR";
  }
  if (
    profile.investmentHorizon === "SHORT" &&
    (profile.preferredInfoTypes.includes("NEWS") ||
      profile.preferredInfoTypes.includes("CHART"))
  ) {
    return "NEWS_MOMENTUM";
  }
  if (profile.skillLevel === "BEGINNER" && profile.riskProfile === "SAFE") {
    return "BEGINNER_SAFE";
  }
  if (profile.skillLevel === "BEGINNER") {
    return "BEGINNER_GROWTH";
  }
  return "BALANCED_DASHBOARD";
}
```

## 18. Error Handling

| Case | Behavior |
| --- | --- |
| Unknown stock | assistant message + warning toast |
| Missing recent stock for risk | clarifying question |
| Buy amount exceeds cash | inline modal error |
| Sell quantity exceeds holding | inline modal error |
| Empty recommendation pool | reset exclusions suggestion |
| Unsupported chat command | fallback assistant message |
| Invalid AI action payload | ignore action + error toast |

## 19. Testing Targets

Unit-level checks:

- default preset mapping
- stock lookup by name/symbol
- recommendation exclusion
- buy validation
- sell validation
- average price calculation
- UI action to reducer event mapping

Manual demo checks:

- `"삼성전자 보여줘"` opens stock detail.
- `"삼성전자 5주 사고 싶어"` opens trade ticket but does not trade.
- Clicking `가상 체결` updates portfolio.
- `"전문가 화면으로 바꿔줘"` changes layout preset.
- `"1위 종목 제외하고 다시 추천해줘"` updates recommendation list.
- `"삼성전자 관심 종목에 추가해줘"` updates watchlist.

## 20. Next Design Task

다음 설계는 `MOCK_DATA_DESIGN.md`다.

필요한 결정:

- 60개 종목/ETF 목록 확정
- mock price series 생성 규칙
- 뉴스/AI 요약 문장 톤
- 추천 점수 필드의 숫자 범위
- 시장 시그널 보드 계산 방식
