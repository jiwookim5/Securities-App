# Demo Design: AI Chat-Based Stock Trading Demo Platform

## Current Implementation Addendum

The implemented demo now uses a fixed-tab, mobile-style dashboard:

```txt
자산 현황 -> 포트폴리오 -> 추천 -> 관심 -> 시장
```

The AI chat is an open/close widget. The dynamic UI system uses whitelisted actions for tab navigation, global or tab-scoped view mode changes, global app theme changes, and global font-size changes.

The 9 base modes come from investment risk `SAFE | BALANCED | AGGRESSIVE` and skill level `BEGINNER | INTERMEDIATE | EXPERT`. Information density is `LOW | MEDIUM | HIGH`.

The current verification gate is a Playwright feedback loop with `10 profiles * 30 feature turns`, checking both AI route/action/payload and actual frontend reflection.

## 1. Purpose

이 문서는 `PRD.md`를 바로 구현 가능한 데모 설계로 좁힌다.

데모의 목표는 실제 증권 서비스 완성이 아니라, 사용자가 "채팅으로 증권 대시보드를 조작한다"는 경험을 선명하게 보여주는 것이다. 따라서 1차 데모는 인프라 완성도보다 화면 흐름, AI action contract, 가상 거래 안전 규칙, 추천/팝업/프리셋 전환 경험을 우선한다.

## 2. Demo Strategy

1차 데모는 다음 구조로 만든다.

```txt
Next.js single web app
-> static stock mock JSON
-> FastAPI + LangGraph + Gemini Flash
-> in-memory or localStorage demo state
-> dashboard, chat panel, modal, toast
```

2차 확장 시 아래 구성으로 교체한다.

```txt
deterministic fallback -> Gemini-assisted structured routing
local demo state       -> optional Next.js API + Prisma + Postgres later
static recommendation text -> scoring engine + Gemini explanation
```

핵심은 1차 데모에서도 나중에 교체할 경계를 미리 맞춰두는 것이다. 특히 `AIChatResponse`, `UIAction`, `StockMock`, `PortfolioState` 타입은 이후 서버 구현에서도 그대로 사용한다.

## 3. Demo Principles

- AI는 화면을 조작하지만, 가상 체결은 실행하지 않는다.
- AI는 미리 정의된 action만 반환한다.
- 모든 주식 데이터는 mock 데이터이며, 화면에 이를 명확히 표시한다.
- 모든 추천은 투자 조언이 아니라 데모용 참고 정보로 표시한다.
- 모바일과 동일한 단일 컬럼 화면을 모든 viewport에서 안정적으로 보여준다.
- 투자 성향과 숙련도 기반 9개 기본 보기 모드, 정보량 3단계, 테마 4개, 글자 크기 2단계를 제공한다.
- 실제 로그인/DB가 없어도 핵심 시나리오는 끊기지 않아야 하며, Gemini 장애 시 deterministic fallback으로 동작한다.

## 4. Primary Demo Flow

시연자가 보여줄 핵심 흐름은 하나의 완성된 사용자 여정으로 고정한다.

```txt
1. 데모 계정으로 진입
2. 온보딩에서 프로필 선택
3. 프로필에 맞는 기본 보기 모드 적용
4. 추천 종목 8개 표시
5. 채팅: "삼성전자 보여줘"
6. 삼성전자 상세 팝업 표시
7. 채팅: "삼성전자 5주 사고 싶어"
8. 수량 5가 입력된 가상 매수 모달 표시
9. 사용자가 직접 "가상 체결" 클릭
10. 토스트 표시, 현금/보유 종목/체결 내역 갱신
11. 채팅: "전문가 화면으로 바꿔줘"
12. 전체 보기 모드가 전문가 기준으로 전환
13. 채팅: "1위 종목 제외하고 다시 추천해줘"
14. 추천 목록 갱신, 제외 태그 표시
```

이 흐름이 1차 데모의 성공 기준이다.

## 5. Secondary Demo Commands

핵심 흐름 외에 아래 명령은 데모 완성도를 높이는 보조 시나리오로 구현한다.

| User utterance | Expected action |
| --- | --- |
| `초보자 화면으로 바꿔줘` | `APPLY_VIEW_MODE` with `skillMode: BEGINNER` |
| `전문가 화면으로 바꿔줘` | `APPLY_VIEW_MODE` with `skillMode: EXPERT` |
| `배경을 어둡게 해줘` | `SET_APP_THEME` to `FOCUS_DARK` |
| `글자를 크게 해줘` | `SET_APP_FONT_SCALE` to `LARGE` |
| `삼성전자 보여줘` | `OPEN_STOCK_DETAIL` with `005930` |
| `삼성전자 5주 사고 싶어` | `OPEN_TRADE_TICKET` buy, quantity 5 |
| `삼성전자 팔고 싶어` | `OPEN_TRADE_TICKET` sell |
| `삼성전자랑 SK하이닉스 비교해줘` | `OPEN_COMPARISON_PANEL` |
| `이 종목 위험해?` | `OPEN_RISK_PANEL` for recent stock |
| `내 포트폴리오 보여줘` | `SHOW_PORTFOLIO` |
| `시장 랭킹 보여줘` | `SHOW_MARKET_RANKING` |
| `삼성전자 관심 종목에 추가해줘` | `ADD_TO_WATCHLIST` |
| `1위 종목 제외하고 다시 추천해줘` | `UPDATE_RECOMMENDATIONS` with exclusion |

## 6. Demo Scope

### Included in v0

- Next.js App Router 기반 단일 웹 앱
- 데모 진입 화면 또는 데모 로그인 화면
- 온보딩/프로필 선택 UI
- 투자 성향/숙련도 기반 9개 기본 보기 모드
- 열고 닫을 수 있는 AI 채팅 위젯
- FastAPI + LangGraph + Gemini Flash with deterministic fallback
- stock mock JSON 60개
- 추천 8개 생성 및 재추천
- 추천 제외 기능
- 종목 상세 모달
- 종목 비교 모달
- 리스크 패널
- 시장 랭킹 컴포넌트
- 관심 종목 추가/해제/조회
- 가상 매수/매도 모달
- 가상 체결 버튼 클릭 시 포트폴리오 갱신
- 토스트 피드백
- mock 데이터/가상 거래/투자 조언 아님 고지

### Deferred after v0

- 실제 회원가입 이메일
- 실제 DB-backed session
- Postgres/Prisma persistence
- 실제 시세 API
- Vercel Services 멀티서비스 배포
- 모바일 전용 최적화
- 전체 대화 전문 저장

## 7. Screen Architecture

```txt
AppRoot
├─ DemoEntry or LoginPage
├─ OnboardingPage
└─ DashboardPage
   ├─ TopBar
   ├─ DashboardShell
   │  ├─ PresetDashboard
   │  └─ ModalHost
   ├─ RightChatPanel
   └─ ToastHost
```

### TopBar

- 서비스명
- 현재 프리셋명
- 가상 현금
- 총 평가금액
- 프로필 버튼
- mock 데이터 고지 배지

### DashboardShell

- 현재 프리셋에 따라 다른 섹션 구성 렌더링
- 추천, 시장 랭킹, 포트폴리오, 차트, 뉴스, 리스크 섹션 배치
- 우측 채팅 패널과 겹치지 않는 데스크톱 레이아웃

### RightChatPanel

- 메시지 히스토리
- 빠른 명령 버튼
- 최근 선택 종목
- 현재 프리셋
- 채팅 입력창
- action 실행 결과 메시지

### ModalHost

- StockDetailModal
- TradeTicketModal
- ComparisonModal
- RiskPanel
- PortfolioPanel

### ToastHost

- 가상 체결 완료
- 관심 종목 추가/해제
- 추천 갱신
- action 실패

## 8. Layout Preset Design

| Preset | Demo role | v0 visual priority |
| --- | --- | --- |
| `BEGINNER_SAFE` | 쉬운 설명과 낮은 정보 밀도 | High |
| `BEGINNER_GROWTH` | 성장 테마와 쉬운 차트 | Medium |
| `BALANCED_DASHBOARD` | 기본 데모 진입 화면 | High |
| `NEWS_MOMENTUM` | 뉴스/거래량 중심 스캔 화면 | Medium |
| `FUNDAMENTAL_INVESTOR` | 장기/재무 중심 화면 | Medium |
| `EXPERT_TRADING` | 어두운 고밀도 전문가 화면 | High |

프리셋은 하드코딩된 컴포넌트 분기가 아니라 설정 객체로 관리한다.

```ts
type LayoutPresetConfig = {
  id: LayoutPreset;
  label: string;
  theme: "light" | "dark";
  density: "low" | "medium" | "high";
  sections: DashboardSectionId[];
  recommendationPlacement: "hero" | "main" | "side" | "compact";
  marketRankingPlacement: "top" | "side" | "bottom" | "compact";
};
```

## 9. State Model

1차 데모는 하나의 client-side store로 충분하다. 구현은 React reducer, Zustand, 또는 Context로 가능하지만 v0에서는 reducer 기반이 가장 단순하다.

```ts
type DemoAppState = {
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

### Server-ready state

아래 값은 v0에서는 client state에 있지만, v1에서는 서버/DB로 이동한다.

- `profile`
- `portfolio`
- `watchlistSymbols`
- `recommendations`
- `excludedRecommendationSymbols`
- `layoutPreset`
- `recentStockSymbol`

### Browser-only state

아래 값은 v1에서도 브라우저에 남긴다.

- `activeModal`
- `tradeTicket`
- `comparisonSymbols`
- `toast`
- 채팅 입력 중 텍스트
- 차트 기간 탭

## 10. Core Domain Types

```ts
type LayoutPreset =
  | "BEGINNER_SAFE"
  | "BEGINNER_GROWTH"
  | "BALANCED_DASHBOARD"
  | "NEWS_MOMENTUM"
  | "FUNDAMENTAL_INVESTOR"
  | "EXPERT_TRADING";

type UserProfile = {
  skillLevel: "BEGINNER" | "INTERMEDIATE" | "EXPERT";
  riskProfile: "SAFE" | "BALANCED" | "AGGRESSIVE";
  investmentHorizon: "SHORT" | "MID" | "LONG";
  interestedSectors: string[];
  preferredInfoTypes: string[];
  uiDensity: "SIMPLE" | "NORMAL" | "DETAILED";
  accessibilityMode: "DEFAULT" | "LARGE_TEXT" | "HIGH_CONTRAST";
};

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

type PortfolioState = {
  initialCash: number;
  cashBalance: number;
  holdings: Holding[];
  tradeHistory: TradeHistoryItem[];
};
```

## 11. AI Action Contract

현재 FastAPI/LangGraph 응답도 동일한 `AIChatResponse` 모양을 사용한다.

```ts
type AIChatResponse = {
  message: string;
  actions: UIAction[];
  latestContext: AISessionContext;
};
```

```ts
type UIAction =
  | { type: "SET_ACTIVE_TAB"; payload: { tab: AppTabId } }
  | { type: "APPLY_VIEW_MODE"; payload: { scope: "GLOBAL" | AppTabId; mode: Partial<ViewMode> } }
  | { type: "SET_APP_THEME"; payload: { themeId: AppThemeId } }
  | { type: "SET_APP_FONT_SCALE"; payload: { fontScale: "NORMAL" | "LARGE" } }
  | { type: "OPEN_STOCK_DETAIL"; payload: { symbol: string } }
  | { type: "OPEN_TRADE_TICKET"; payload: TradeTicketActionPayload }
  | { type: "OPEN_COMPARISON_PANEL"; payload: { symbols: string[] } }
  | { type: "OPEN_RISK_PANEL"; payload: { symbol: string; explanation?: string } }
  | { type: "SHOW_MARKET_RANKING"; payload: { rankingType?: RankingType } }
  | { type: "SHOW_PORTFOLIO"; payload: Record<string, never> }
  | { type: "UPDATE_RECOMMENDATIONS"; payload: { recommendations: Recommendation[]; excludedSymbols?: string[] } }
  | { type: "ADD_TO_WATCHLIST"; payload: { symbol: string } }
  | { type: "REMOVE_FROM_WATCHLIST"; payload: { symbol: string } }
  | { type: "SHOW_WATCHLIST"; payload: Record<string, never> }
  | { type: "SHOW_TOAST"; payload: ToastMessage }
  | { type: "ASK_CLARIFYING_QUESTION"; payload: { question: string } };
```

### Action execution rules

- `actions`는 배열 순서대로 실행한다.
- 존재하지 않는 symbol은 toast와 챗봇 메시지로 실패 처리한다.
- `OPEN_TRADE_TICKET`은 주문 모달만 연다.
- `EXECUTE_VIRTUAL_TRADE` action은 만들지 않는다.
- 가상 체결은 사용자가 모달의 버튼을 클릭할 때만 실행한다.
- 관심 종목 추가/해제는 거래가 아니므로 AI action으로 바로 반영 가능하다.

## 12. Mock AI Router Design

현재 router는 Gemini Flash structured routing을 사용하되, schema conflict나 실패 시 deterministic parser로 보정한다.

입력 문자열에서 다음을 추출한다.

- 보기 모드 키워드: `초보자`, `중급자`, `전문가`, `안정형`, `균형형`, `공격형`, `자세히`, `간단히`
- 테마/글자 키워드: `어둡게`, `초록`, `아이보리`, `글자 크게`
- 종목명/종목코드: `삼성전자`, `SK하이닉스`, `005930`
- 거래 방향: `사고`, `매수`, `팔고`, `매도`
- 수량: `5주`, `3개`
- 추천 제외: `1위`, `빼고`, `제외`
- 비교: `비교`
- 리스크: `위험`, `리스크`
- 포트폴리오: `포트폴리오`, `내 자산`

router는 action성 발화에서 하나의 action만 실행한다. 복수 action 의도는 재질문한다.

예시:

```txt
초보자 화면으로 바꾸고 삼성전자 5주 사고 싶어
```

반환:

```json
{
  "message": "한 번에 하나만 실행할 수 있어요. 초보자 화면 변경과 삼성전자 매수창 열기 중 무엇을 먼저 할까요?",
  "actions": [],
  "latestContext": {
    "recentStockSymbol": "005930"
  }
}
```

## 13. Recommendation Design

v0 추천은 규칙 기반 점수화와 고정 문장 템플릿으로 생성한다.

```txt
fitScore =
  riskProfileMatch * 0.25
  + horizonMatch * 0.15
  + sectorMatch * 0.15
  + skillLevelSuitability * 0.10
  + fundamentalScore * 0.15
  + momentumScore * 0.10
  + stabilityOrGrowthBias * 0.10
```

### Recommendation object

```ts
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

### Exclusion behavior

- 제외 목록은 현재 추천 세션에 한정한다.
- `1위 종목 제외하고 다시 추천해줘`는 현재 추천 목록의 rank 1 symbol을 제외한다.
- 제외된 종목은 추천 영역 상단에 작은 태그로 표시한다.
- 제외 결과로 추천이 8개 미만이 되면 남은 universe에서 다음 점수 순으로 채운다.

## 14. Virtual Trade Design

가상 거래는 UI event이며 AI action이 아니다.

### Buy validation

- 수량은 1 이상이어야 한다.
- `quantity * currentPrice <= cashBalance`여야 한다.
- 성공 시 현금 차감, holdings upsert, tradeHistory insert.

### Sell validation

- 수량은 1 이상이어야 한다.
- 보유 수량 이상 매도할 수 없다.
- 성공 시 현금 증가, holdings 차감, 수량 0이면 holding 제거, tradeHistory insert.

### Average price

```txt
newAveragePrice =
  ((oldAveragePrice * oldQuantity) + (currentPrice * buyQuantity))
  / (oldQuantity + buyQuantity)
```

### Feedback

- 성공: toast only
- 실패: modal inline error + optional toast
- 챗봇 메시지로 체결을 대신 실행하지 않는다.

## 15. Mock Data Requirements

`data/stocks.mock.json`은 60개 종목/ETF를 포함한다.

최소 포함 후보:

- 삼성전자
- SK하이닉스
- NAVER
- 카카오
- 현대차
- 기아
- LG에너지솔루션
- 삼성SDI
- 셀트리온
- 삼성바이오로직스
- KB금융
- 신한지주
- POSCO홀딩스
- HD현대중공업
- 한화오션
- 한국전력
- 하이브
- 크래프톤
- KODEX 200
- TIGER 미국S&P500
- KODEX 반도체
- TIGER 2차전지테마

각 종목은 차트 표시를 위해 30개 이상의 가격 포인트를 가진다. 실제 값일 필요는 없지만, 등락률/가격 흐름/리스크 설명이 어색하지 않게 일관성을 유지한다.

## 16. Component Plan

```txt
src/
├─ app/
│  ├─ page.tsx
│  └─ globals.css
├─ components/
│  ├─ layout/
│  │  ├─ TopBar.tsx
│  │  ├─ DashboardShell.tsx
│  │  └─ RightChatPanel.tsx
│  ├─ modals/
│  │  ├─ StockDetailModal.tsx
│  │  ├─ TradeTicketModal.tsx
│  │  ├─ ComparisonModal.tsx
│  │  └─ RiskPanel.tsx
│  └─ ui/
├─ features/
│  ├─ dashboard/
│  │  ├─ presets.ts
│  │  ├─ PresetDashboard.tsx
│  │  └─ sections/
│  ├─ chat/
│  │  ├─ mockRouter.ts
│  │  └─ executeActions.ts
│  ├─ portfolio/
│  │  └─ tradeEngine.ts
│  ├─ recommendations/
│  │  └─ scoring.ts
│  └─ stocks/
│     └─ stockLookup.ts
├─ lib/
│  ├─ format.ts
│  └─ demoStore.tsx
└─ types/
   └─ domain.ts
```

## 17. Suggested UI Stack

v0 구현 속도와 품질을 기준으로 아래 조합을 추천한다.

- Next.js App Router
- TypeScript
- Tailwind CSS
- lucide-react
- Recharts
- React reducer or Zustand
- localStorage persistence for demo state

shadcn/ui는 v0에서 필수는 아니다. 빠르게 직접 구성하되, 버튼/모달/토스트 구조는 나중에 shadcn으로 바꿔도 쉽게 분리한다.

## 18. Implementation Order

### Phase 1: Project scaffold

- Next.js + TypeScript + Tailwind 생성
- 기본 레이아웃과 글로벌 스타일 구성
- domain type 정의

### Phase 2: Mock data and state

- `stocks.mock.json` 작성
- stock lookup 유틸 작성
- demo app reducer/store 작성
- portfolio 초기값 작성

### Phase 3: Dashboard shell

- TopBar
- DashboardShell
- RightChatPanel
- ToastHost
- View mode config
- Theme/font token switching

### Phase 4: Recommendation and stock views

- 추천 점수 계산
- 추천 리스트/상세 카드
- 시장 랭킹
- 종목 상세 모달
- 리스크 패널
- 비교 모달

### Phase 5: Chat action engine

- FastAPI + LangGraph + Gemini Flash with deterministic fallback
- action executor
- 빠른 명령 버튼
- 복합 명령 순차 실행
- 실패 처리

### Phase 6: Virtual trading

- TradeTicketModal
- buy/sell validation
- portfolio update
- trade history
- success toast

### Phase 7: Demo polish

- 1차 시연 스크립트 검증
- 데스크톱 레이아웃 QA
- mock/가상 거래/투자 조언 아님 고지 강화
- 주요 명령어 seed 버튼 추가

## 19. Verification Checklist

1차 데모 완료 전 아래 항목을 직접 확인한다.

- 데모 진입 후 대시보드가 바로 보인다.
- 온보딩 값에 따라 기본 프리셋이 결정된다.
- 추천 8개가 표시된다.
- `삼성전자 보여줘`로 상세 모달이 열린다.
- `삼성전자 5주 사고 싶어`로 매수 모달이 열린다.
- AI가 가상 체결을 직접 실행하지 않는다.
- 사용자가 `가상 체결` 클릭 시 포트폴리오가 갱신된다.
- 체결 완료 toast가 보인다.
- `전문가 화면으로 바꿔줘`로 어두운 고밀도 화면으로 전환된다.
- `1위 종목 제외하고 다시 추천해줘`로 추천이 갱신된다.
- 화면에 mock 데이터와 가상 거래 고지가 보인다.
- 채팅 패널과 모달이 서로 겹쳐 사용성을 해치지 않는다.

## 20. Open Decisions

아래 결정은 구현 직전에 확정하면 된다.

| Decision | Recommended for v0 |
| --- | --- |
| Auth | 데모 진입 버튼, 실제 인증 생략 |
| Persistence | localStorage |
| State library | React reducer first, Zustand if state grows |
| Chart library | Recharts |
| UI library | Tailwind + custom components |
| Backend | v0 생략, v1에서 Next.js route handlers |
| AI | FastAPI + LangGraph + Gemini Flash with deterministic fallback |
| Deployment | v0 Vercel single app, v1 Vercel Services 검토 |

## 21. Next Design Task

다음 설계 산출물은 `UI_WIREFRAME.md` 또는 바로 Next.js 스캐폴딩이다.

추천은 바로 구현으로 넘어가는 것이다. 현재 PRD와 이 데모 설계만으로 v0를 만들 수 있고, 와이어프레임은 구현 중 컴포넌트 구조로 자연스럽게 구체화할 수 있다.
