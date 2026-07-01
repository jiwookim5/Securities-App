# Technical Design: AI Chat-Based Stock Trading Demo Platform

## Current Architecture Addendum

The current demo implementation uses:

- Next.js App Router frontend at the repository root.
- FastAPI AI service in `apps/ai`.
- LangGraph router/worker flow with Gemini Flash structured routing when `GEMINI_API_KEY` is present.
- deterministic router fallback/repair for Gemini failures or schema conflicts.
- browser localStorage for v0 profile, portfolio, watchlist, active tab, and dynamic UI state.
- no DB in the current demo scope.

Current dynamic UI implementation:

- `SET_ACTIVE_TAB` for fixed tab navigation.
- `APPLY_VIEW_MODE` for global or tab-scoped risk/skill/density mode changes.
- `SET_APP_THEME` for global theme changes.
- `SET_APP_FONT_SCALE` for global font-size changes.
- dedicated LangGraph workers: `navigation_worker`, `view_mode_worker`, `theme_worker`, and `font_worker`.
- Playwright feedback gate: `10 profiles * 30 feature turns`, validating both AI action payloads and frontend reflection.

## 1. Purpose

이 문서는 `PRD.md`를 구현 가능한 기술 설계로 변환한 1차 설계문서다.

아직 프로그램을 작성하지 않는다. 이 문서는 이후 구현 단계에서 디렉터리 구조, API, DB, LangGraph, UI 상태 관리, 배포 구조를 그대로 따라갈 수 있도록 기준을 잡는 데 목적이 있다.

## 2. Core Decisions

| Area | Decision |
| --- | --- |
| Frontend | Next.js App Router |
| Frontend UI | Mobile-style fixed-tab dashboard on all viewports |
| AI Chat UI | Open/close widget sheet |
| Backend API | Next.js route handler proxy for AI runtime |
| AI Server | FastAPI |
| AI Orchestration | LangGraph |
| LLM | Gemini Flash |
| DB | none for current demo; Postgres later |
| ORM | none for current demo; Prisma later |
| Stock Data | Static JSON mock data |
| Trade Mode | 현재가 기준 가상 매수/매도 |
| Recommendation | 규칙 기반 점수화 + Gemini 설명 생성 |
| Deployment | Next.js on Vercel, FastAPI on Google Cloud Run |

## 3. High-Level Architecture

```mermaid
flowchart LR
  User["User"]
  Browser["Next.js Frontend<br/>Fixed Tabs + Chat Widget"]
  NextAPI["Next.js API<br/>Route Handlers"]
  LocalStorage["Browser localStorage"]
  FutureDB["Future Postgres/Prisma"]
  StockJSON["Static Stock JSON"]
  FastAPI["FastAPI AI Server"]
  LangGraph["LangGraph<br/>Router + Workers"]
  Gemini["Gemini Flash"]

  User --> Browser
  Browser --> NextAPI
  Browser --> LocalStorage
  NextAPI -. future .-> FutureDB
  NextAPI --> StockJSON
  NextAPI --> FastAPI
  FastAPI --> LangGraph
  LangGraph --> Gemini
  LangGraph --> FastAPI
  FastAPI --> NextAPI
  NextAPI --> Browser
```

### Key Boundary

Current demo state is stored in browser localStorage. If Postgres is added later, FastAPI must not access it directly.

FastAPI가 사용자 프로필, 포트폴리오, 추천 캐시, 최신 컨텍스트가 필요할 경우 Next.js API가 필요한 데이터를 모아서 FastAPI에 전달한다. AI 서버는 의도 분류, 설명 생성, UI action 생성만 담당한다.

## 4. Deployment Topology

Vercel 배포는 monorepo + Vercel Services 구조를 기본안으로 둔다.

### Recommended Monorepo Layout

```txt
.
├─ apps/
│  ├─ web/                 # Next.js app
│  │  ├─ src/
│  │  │  ├─ app/
│  │  │  ├─ components/
│  │  │  ├─ features/
│  │  │  ├─ lib/
│  │  │  ├─ server/
│  │  │  └─ types/
│  │  ├─ prisma/
│  │  ├─ public/
│  │  ├─ package.json
│  │  └─ next.config.ts
│  │
│  └─ ai/                  # FastAPI + LangGraph app
│     ├─ app/
│     │  ├─ api/
│     │  ├─ graph/
│     │  ├─ workers/
│     │  ├─ prompts/
│     │  ├─ schemas/
│     │  └─ services/
│     ├─ main.py
│     ├─ pyproject.toml
│     └─ README.md
│
├─ data/
│  └─ stocks.mock.json
│
├─ docs/
│  └─ TECHNICAL_DESIGN.md
│
├─ PRD.md
└─ vercel.json
```

### Vercel Services Draft

```json
{
  "experimentalServices": {
    "web": {
      "entrypoint": "apps/web",
      "routePrefix": "/"
    },
    "ai": {
      "entrypoint": "apps/ai/main.py",
      "routePrefix": "/ai"
    }
  }
}
```

Important routing rule:

- Browser and Next.js call FastAPI through `/ai/*`.
- FastAPI internal route definitions must not include `/ai`.
- Example: request path is `/ai/chat`, FastAPI route is `@app.post("/chat")`.

### Runtime Communication

Next.js server code calls the AI service through:

```ts
const aiBaseUrl = process.env.AI_URL ?? "http://localhost:8000";
```

On Vercel Services, `AI_URL` is expected to be generated for server-side service-to-service calls.

## 5. Next.js Architecture

### App Router Route Groups

```txt
apps/web/src/app/
├─ layout.tsx
├─ page.tsx                         # redirect to /dashboard or /login
├─ (auth)/
│  ├─ login/page.tsx
│  ├─ signup/page.tsx
│  └─ onboarding/page.tsx
├─ (app)/
│  ├─ dashboard/page.tsx
│  └─ profile/page.tsx
└─ api/
   ├─ auth/
   │  ├─ signup/route.ts
   │  ├─ login/route.ts
   │  └─ logout/route.ts
   ├─ profile/route.ts
   ├─ stocks/route.ts
   ├─ stocks/[symbol]/route.ts
   ├─ stocks/rankings/route.ts
   ├─ portfolio/route.ts
   ├─ trades/virtual/route.ts
   ├─ watchlist/route.ts
   ├─ watchlist/[symbol]/route.ts
   ├─ recommendations/route.ts
   ├─ recommendations/refresh/route.ts
   └─ ai/
      ├─ session/route.ts
      └─ chat/route.ts
```

### Component Structure

```txt
apps/web/src/components/
├─ layout/
│  ├─ TopBar.tsx
│  ├─ RightChatPanel.tsx
│  └─ DashboardShell.tsx
├─ ui/
│  └─ shared primitives
└─ feedback/
   └─ ToastProvider.tsx

apps/web/src/features/
├─ auth/
├─ onboarding/
├─ dashboard/
│  ├─ presets/
│  │  ├─ BeginnerSafeDashboard.tsx
│  │  ├─ BeginnerGrowthDashboard.tsx
│  │  ├─ BalancedDashboard.tsx
│  │  ├─ NewsMomentumDashboard.tsx
│  │  ├─ FundamentalInvestorDashboard.tsx
│  │  └─ ExpertTradingDashboard.tsx
│  ├─ components/
│  └─ state/
├─ chat/
├─ recommendations/
├─ stocks/
├─ portfolio/
├─ trading/
├─ watchlist/
├─ comparison/
└─ risk/
```

### Rendering Strategy

- 로그인/회원가입/온보딩: Client Component 중심
- 대시보드 shell: Server Component에서 초기 데이터 조회 후 Client dashboard로 전달
- 대시보드 인터랙션: Client Component
- API 호출: Route Handler 사용
- 인증 검증: Route Handler와 서버 측 데이터 조회 함수에서 반복 검증

### UI State Ownership

Client-side dashboard state는 다음 값을 관리한다.

```ts
type DashboardClientState = {
  layoutPreset: LayoutPreset;
  selectedStockSymbol?: string;
  activeModal?: "stockDetail" | "tradeTicket" | "comparison" | "risk";
  tradeTicket?: TradeTicketDraft;
  comparisonSymbols: string[];
  recommendationSelection?: string;
  excludedRecommendationSymbols: string[];
  lastToast?: ToastMessage;
};
```

서버 저장이 필요한 상태:

- 사용자 프로필
- 가상 계좌
- 보유 종목
- 체결 내역
- 관심 종목
- 추천 캐시
- AI 최신 컨텍스트

브라우저에만 있어도 되는 상태:

- 현재 열린 모달
- 차트 기간 탭
- 일시적인 컴포넌트 정렬
- 주문창 입력 중 수량

## 6. FastAPI + LangGraph Architecture

### FastAPI Routes

```txt
apps/ai/main.py

POST /chat
POST /recommendations
GET  /health
```

### AI App Structure

```txt
apps/ai/app/
├─ api/
│  ├─ chat.py
│  ├─ recommendations.py
│  └─ health.py
├─ graph/
│  ├─ state.py
│  ├─ router.py
│  ├─ graph.py
│  └─ actions.py
├─ workers/
│  ├─ fallback.py
│  ├─ chat.py
│  ├─ dynamic_ui.py
│  ├─ stock_search.py
│  ├─ stock_detail.py
│  ├─ trade_ticket.py
│  ├─ portfolio.py
│  ├─ compare_stock.py
│  ├─ market_ranking.py
│  ├─ risk_explain.py
│  ├─ recommendation.py
│  └─ watchlist.py
├─ prompts/
│  ├─ router.md
│  ├─ recommendation.md
│  ├─ risk_explain.md
│  └─ safety.md
├─ schemas/
│  ├─ requests.py
│  ├─ responses.py
│  ├─ actions.py
│  └─ domain.py
└─ services/
   ├─ gemini.py
   ├─ scoring.py
   └─ stock_lookup.py
```

### LangGraph Flow

```mermaid
flowchart TD
  Start["Start: user message"]
  LoadState["Load latest context from request"]
  Router["Router AI<br/>classify ordered intents"]
  Dispatch["Dispatch next intent"]
  Worker["Worker executes intent"]
  AppendAction["Append UI action/message"]
  More{"More intents?"}
  Safety["Safety pass"]
  End["Return message + actions + latest context"]

  Start --> LoadState
  LoadState --> Router
  Router --> Dispatch
  Dispatch --> Worker
  Worker --> AppendAction
  AppendAction --> More
  More -- yes --> Dispatch
  More -- no --> Safety
  Safety --> End
```

### LangGraph State

```py
class GraphState(TypedDict):
    user_id: str
    current_layout_preset: str
    recent_stock_symbol: str | None
    recent_recommendation_symbols: list[str]
    excluded_recommendation_symbols: list[str]
    active_panel: str | None
    pending_actions: list[dict]
    user_profile: dict
    portfolio_summary: dict
    watchlist_symbols: list[str]
    stock_universe: list[dict]
    last_user_message: str
    response_message_parts: list[str]
```

### Router Output

```json
{
  "intents": [
    {
      "type": "CHANGE_LAYOUT",
      "confidence": 0.94,
      "entities": {
        "preset": "Beginner Safe"
      }
    },
    {
      "type": "OPEN_TRADE_TICKET",
      "confidence": 0.91,
      "entities": {
        "stockName": "삼성전자",
        "side": "BUY",
        "quantity": 5
      }
    }
  ]
}
```

### Intent Execution Rule

복합 의도는 순차 처리한다.

Example:

사용자 발화:

```txt
초보자 화면으로 바꾸고 삼성전자 5주 사고 싶어
```

Execution:

1. `CHANGE_LAYOUT`
2. `SEARCH_STOCK`
3. `OPEN_TRADE_TICKET`
4. response message + ordered UI actions

## 7. AI Action Contract

FastAPI는 Next.js가 실행할 수 있는 action만 반환한다.

```ts
type AIChatResponse = {
  message: string;
  actions: UIAction[];
  latestContext: AISessionContext;
};
```

### UIAction Union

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
  | { type: "SHOW_TOAST"; payload: { title: string; description?: string; variant?: "info" | "success" | "warning" | "error" } }
  | { type: "ASK_CLARIFYING_QUESTION"; payload: { question: string } };
```

### Action Safety

AI action에서 제외되는 것:

- 가상 체결 실행
- 주문 가격 변경
- 보유 현금/수량 변경
- 사용자 프로필 임의 변경
- 위험 고지 숨김
- 존재하지 않는 컴포넌트 생성

## 8. Next.js API Design

### Auth

#### `POST /api/auth/signup`

Request:

```json
{
  "email": "demo@example.com",
  "password": "demo1234"
}
```

Behavior:

- 이메일 중복 확인
- 비밀번호 해시 저장
- 기본 프로필 생성 여부는 온보딩 후 결정
- `virtual_accounts`에 초기 현금 `10000000` 생성
- 세션 쿠키 설정

#### `POST /api/auth/login`

Behavior:

- 이메일/비밀번호 검증
- 세션 쿠키 설정
- 마지막 AI 세션과 추천 캐시 조회 가능 상태로 진입

#### `POST /api/auth/logout`

Behavior:

- 세션 쿠키 제거

### Profile

#### `GET /api/profile`

Returns current user profile.

#### `PUT /api/profile`

Behavior:

- 프로필 저장
- 기본 레이아웃 프리셋 재계산
- `ai_sessions.active_layout_preset` 갱신
- 추천 캐시 만료 또는 재추천 트리거

### Stocks

#### `GET /api/stocks`

Returns static stock universe.

Query options:

- `q`
- `sector`
- `market`
- `type=stock|etf`

#### `GET /api/stocks/:symbol`

Returns one stock detail from static JSON.

#### `GET /api/stocks/rankings`

Query:

- `type=gainers|losers|volume|etf|sector`
- `sector?`

### Portfolio

#### `GET /api/portfolio`

Returns:

- account cash
- total market value
- total evaluation amount
- total return
- holdings
- trade history

### Virtual Trade

#### `POST /api/trades/virtual`

Request:

```json
{
  "symbol": "005930",
  "side": "BUY",
  "quantity": 5
}
```

Server behavior:

1. Resolve current price from static stock JSON.
2. Validate quantity >= 1.
3. BUY: ensure cash balance is sufficient.
4. SELL: ensure holding quantity is sufficient.
5. Update `virtual_accounts`.
6. Upsert `holdings`.
7. Insert `trade_history`.
8. Return updated portfolio summary.

Response:

```json
{
  "trade": {
    "symbol": "005930",
    "side": "BUY",
    "quantity": 5,
    "price": 72000,
    "totalAmount": 360000
  },
  "portfolio": {}
}
```

### Watchlist

#### `GET /api/watchlist`

Returns current user's watchlist with stock snapshots.

#### `POST /api/watchlist`

Request:

```json
{
  "symbol": "005930"
}
```

Behavior:

- Add if not exists.
- Return updated watchlist.

#### `DELETE /api/watchlist/:symbol`

Behavior:

- Remove if exists.
- Return updated watchlist.

### Recommendations

#### `GET /api/recommendations`

Behavior:

- Return cached recommendations if available.
- If no cache, return empty state and allow client to trigger refresh.

#### `POST /api/recommendations/refresh`

Request:

```json
{
  "excludedSymbols": ["005930"],
  "force": true
}
```

Behavior:

1. Load user profile.
2. Load stock universe.
3. Load current recommendation cache timestamp.
4. If not forced and cache age < 60 seconds, return cache.
5. Call FastAPI `/recommendations`.
6. Store result in `recommendation_cache`.
7. Return recommendation list.

### AI Session

#### `GET /api/ai/session`

Returns:

- active layout preset
- latest context JSON

#### `PUT /api/ai/session`

Updates:

- active layout preset
- latest context JSON

#### `POST /api/ai/chat`

Request:

```json
{
  "message": "삼성전자 5주 사고 싶어"
}
```

Next.js behavior:

1. Verify session.
2. Load profile.
3. Load portfolio summary.
4. Load watchlist.
5. Load latest AI context.
6. Load stock universe or relevant subset.
7. Call FastAPI `/chat`.
8. Save returned latest context to `ai_sessions`.
9. Return `message + actions` to browser.

## 9. FastAPI Request/Response Contracts

### `POST /chat`

Request:

```json
{
  "userId": "user_123",
  "message": "삼성전자 5주 사고 싶어",
  "profile": {},
  "portfolioSummary": {},
  "watchlistSymbols": [],
  "stockUniverse": [],
  "latestContext": {}
}
```

Response:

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
    "recentStockSymbol": "005930",
    "activePanel": "tradeTicket"
  }
}
```

### `POST /recommendations`

Request:

```json
{
  "userId": "user_123",
  "profile": {},
  "stockUniverse": [],
  "excludedSymbols": ["005930"]
}
```

Response:

```json
{
  "recommendations": [
    {
      "rank": 1,
      "symbol": "000660",
      "fitScore": 87,
      "riskLevel": "MEDIUM",
      "reason": "사용자의 성장 선호와 반도체 관심 섹터에 맞습니다.",
      "profileFitReason": "중기 투자와 기술주 선호에 적합합니다.",
      "keyRisks": ["반도체 업황 변동성", "단기 급등 후 조정 가능성"]
    }
  ]
}
```

## 10. Database Design

### Prisma Models Draft

```prisma
model User {
  id           String   @id @default(cuid())
  email        String   @unique
  passwordHash String
  createdAt    DateTime @default(now())

  profile       UserProfile?
  account       VirtualAccount?
  holdings      Holding[]
  tradeHistory  TradeHistory[]
  watchlist     WatchlistItem[]
  recommendationCache RecommendationCache?
  aiSession     AISession?
}

model UserProfile {
  userId              String @id
  skillLevel          SkillLevel
  riskProfile         RiskProfile
  investmentHorizon   InvestmentHorizon
  interestedSectors   String[]
  preferredInfoTypes  String[]
  uiDensity           UIDensity
  accessibilityMode   AccessibilityMode

  user User @relation(fields: [userId], references: [id], onDelete: Cascade)
}

model VirtualAccount {
  userId      String  @id
  cashBalance Decimal @db.Decimal(18, 2)
  initialCash Decimal @db.Decimal(18, 2)

  user User @relation(fields: [userId], references: [id], onDelete: Cascade)
}

model Holding {
  id           String  @id @default(cuid())
  userId       String
  symbol       String
  quantity     Int
  averagePrice Decimal @db.Decimal(18, 2)

  user User @relation(fields: [userId], references: [id], onDelete: Cascade)

  @@unique([userId, symbol])
}

model TradeHistory {
  id          String    @id @default(cuid())
  userId      String
  symbol      String
  side        TradeSide
  quantity    Int
  price       Decimal   @db.Decimal(18, 2)
  totalAmount Decimal   @db.Decimal(18, 2)
  executedAt  DateTime  @default(now())

  user User @relation(fields: [userId], references: [id], onDelete: Cascade)
}

model WatchlistItem {
  id        String   @id @default(cuid())
  userId    String
  symbol    String
  createdAt DateTime @default(now())

  user User @relation(fields: [userId], references: [id], onDelete: Cascade)

  @@unique([userId, symbol])
}

model RecommendationCache {
  userId              String   @id
  recommendationsJson Json
  createdAt           DateTime @default(now())

  user User @relation(fields: [userId], references: [id], onDelete: Cascade)
}

model AISession {
  userId             String   @id
  activeLayoutPreset LayoutPreset
  latestContextJson  Json
  updatedAt          DateTime @updatedAt

  user User @relation(fields: [userId], references: [id], onDelete: Cascade)
}

enum SkillLevel {
  BEGINNER
  INTERMEDIATE
  EXPERT
}

enum RiskProfile {
  SAFE
  BALANCED
  AGGRESSIVE
}

enum InvestmentHorizon {
  SHORT
  MID
  LONG
}

enum UIDensity {
  SIMPLE
  NORMAL
  DETAILED
}

enum AccessibilityMode {
  DEFAULT
  LARGE_TEXT
  HIGH_CONTRAST
}

enum LayoutPreset {
  BEGINNER_SAFE
  BEGINNER_GROWTH
  BALANCED_DASHBOARD
  NEWS_MOMENTUM
  FUNDAMENTAL_INVESTOR
  EXPERT_TRADING
}

enum TradeSide {
  BUY
  SELL
}
```

### Transaction Rules

현재 데모의 가상 체결은 reducer/localStorage 상태로 처리한다. DB를 도입하는 경우 가상 체결은 반드시 DB transaction으로 처리한다.

BUY:

1. `virtual_accounts.cash_balance` 확인
2. 현금 차감
3. 보유 수량과 평균 매수가 갱신
4. 체결 내역 삽입

SELL:

1. 보유 수량 확인
2. 보유 수량 차감
3. 수량이 0이면 holding 삭제
4. 현금 증가
5. 체결 내역 삽입

## 11. Static Stock JSON Schema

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
  news: {
    title: string;
    summary: string;
    sentiment: "POSITIVE" | "NEUTRAL" | "NEGATIVE";
  }[];
  prices: {
    date: string;
    close: number;
  }[];
  aiSummary: string;
};
```

## 12. Recommendation Scoring Design

Recommendation score is computed before Gemini explanation.

```txt
fitScore =
  riskProfileMatch * 0.25
  + horizonMatch * 0.15
  + sectorMatch * 0.15
  + skillLevelSuitability * 0.10
  + fundamentals * 0.15
  + momentum * 0.10
  + stabilityOrGrowthBias * 0.10
```

### Profile Rules

Safe profile:

- 낮은 위험도
- 높은 안정성
- ETF/대형주 우대
- 고변동 종목 감점

Balanced profile:

- 위험/성장/재무 균형
- 섹터 관심도 반영

Aggressive profile:

- 성장성/모멘텀 우대
- 단, 리스크 설명은 강화

Beginner:

- 설명 가능한 종목 우대
- 너무 높은 위험도 감점

Expert:

- 고밀도 지표 제공 가능 종목 우대
- 차트/거래량/기술 지표 표시 강화

## 13. Layout Preset Engine

### Preset Config

프리셋은 코드에서 설정 객체로 관리한다.

```ts
type LayoutPresetConfig = {
  id: LayoutPreset;
  theme: "light" | "dark";
  density: "low" | "medium" | "high";
  sections: DashboardSectionConfig[];
  recommendationPlacement: "hero" | "main" | "side" | "compact";
  marketRankingPlacement: "top" | "side" | "bottom" | "compact";
};
```

### Dynamic UI Scope

AI가 변경할 수 있는 것:

- 프리셋 선택
- 섹션 순서
- 컴포넌트 표시/숨김
- 카드/표/차트 보기 방식
- 강조 색상 토큰
- 글자 크기 토큰
- 설명 깊이

AI가 변경할 수 없는 것:

- 주문 체결
- 현재가 조작
- 보유 현금/수량 조작
- 위험 고지 제거
- 미정의 컴포넌트 생성

## 14. Frontend Event Flow

### Chat Action Flow

```mermaid
sequenceDiagram
  participant U as User
  participant UI as Browser UI
  participant API as Next.js API
  participant AI as FastAPI
  participant LG as LangGraph
  participant DB as Postgres

  U->>UI: 채팅 입력
  UI->>API: POST /api/ai/chat
  API->>DB: profile, portfolio, context 조회
  API->>AI: POST /chat
  AI->>LG: graph.invoke()
  LG-->>AI: message + actions + context
  AI-->>API: response
  API->>DB: latest context 저장
  API-->>UI: message + actions
  UI->>UI: actions 순차 실행
```

### Virtual Trade Flow

```mermaid
sequenceDiagram
  participant U as User
  participant UI as Trade Modal
  participant API as Next.js API
  participant DB as Postgres
  participant JSON as Stock JSON

  U->>UI: 가상 체결 버튼 클릭
  UI->>API: POST /api/trades/virtual
  API->>JSON: 현재가 조회
  API->>DB: transaction 시작
  API->>DB: 현금/보유 수량 검증
  API->>DB: 계좌/보유/체결 내역 갱신
  DB-->>API: commit
  API-->>UI: updated portfolio
  UI->>UI: 토스트 표시
```

## 15. Safety Design

### AI Response Constraints

AI는 다음 표현을 하지 않는다.

- "무조건 사세요"
- "반드시 오릅니다"
- "손실 위험이 없습니다"
- "지금 팔아야 합니다"
- "수익을 보장합니다"

대신 다음 형식을 사용한다.

- "이 종목은 이런 이유로 적합도가 높게 계산되었습니다."
- "다만 이런 리스크가 있습니다."
- "이 정보는 가상 데모와 참고용 설명입니다."

### UI Guardrails

- 모든 주문 모달에 "가상 체결" 라벨 표시
- 추천 상세 카드에 리스크 표시
- mock 데이터 사용 표시
- 체결은 버튼 클릭으로만 가능
- 챗봇 액션은 주문창 오픈까지만 가능

## 16. Environment Variables

### Next.js Web

```txt
DATABASE_URL=
SESSION_SECRET=
AI_URL=
NEXT_PUBLIC_APP_NAME=
```

### FastAPI AI

```txt
GEMINI_API_KEY=
GEMINI_MODEL=gemini-flash
```

### Local Development

```txt
WEB_URL=http://localhost:3000
AI_URL=http://localhost:8000
```

## 17. Testing Strategy

### Unit Tests

- 추천 점수 계산
- 기본 프리셋 매핑
- 가상 매수/매도 검증
- 평균 매수가 계산
- 관심 종목 추가/삭제
- UI action validator

### Integration Tests

- 회원가입 후 가상 계좌 생성
- 프로필 저장 후 프리셋 결정
- 추천 refresh 후 캐시 저장
- 채팅 요청 후 UI action 반환
- 가상 체결 후 포트폴리오 갱신

### E2E Tests

Core demo flow:

1. 데모 계정 로그인
2. 온보딩 또는 프로필 확인
3. 추천 8개 표시
4. "삼성전자 보여줘"
5. 종목 상세 팝업 표시
6. "삼성전자 5주 사고 싶어"
7. 매수 모달 표시
8. 가상 체결 버튼 클릭
9. 토스트 표시
10. 포트폴리오 갱신 확인

## 18. Implementation Order Recommendation

설계가 확정된 뒤 구현 단계에서는 다음 순서를 추천한다.

1. Next.js 프로젝트 스캐폴딩
2. Prisma/Postgres 연결
3. Auth/session MVP
4. Static stock JSON
5. Dashboard shell + 6 preset configs
6. Portfolio/trade/watchlist APIs
7. Recommendation scoring engine
8. FastAPI + LangGraph skeleton
9. Gemini prompts and schemas
10. Chat action execution engine
11. Popup/modal flows
12. Vercel Services deploy config
13. E2E verification

## 19. Design Open Questions

아래 항목은 구현 전 또는 상세 설계 문서에서 추가 결정이 필요하다.

1. 세션 구현 방식
   - 단순 signed cookie
   - DB-backed session table

2. UI 라이브러리
   - shadcn/ui + Tailwind
   - 자체 컴포넌트

3. 차트 라이브러리
   - Recharts
   - lightweight-charts
   - 자체 mock SVG/canvas

4. FastAPI 배포 방식
   - Vercel Services 유지
   - 필요 시 별도 AI 서버 배포로 분리

5. 추천 캐시 만료 정책
   - 1분 이내 캐시 우선은 확정
   - 그 이후 자동 만료 기준은 구현 중 조정 가능

6. 대화 최신 컨텍스트 저장 범위
   - 현재는 최신 상태 JSON만 저장
   - 향후 대화 전문 저장 여부는 제외

## 20. References

- Vercel FastAPI deployment: https://vercel.com/docs/frameworks/backend/fastapi
- Vercel Services: https://vercel.com/docs/services
- Next.js App Router: https://nextjs.org/docs/app
- Vercel Deployments: https://vercel.com/docs/deployments
