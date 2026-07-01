# Implementation Plan: AI Trading Demo v0

> Historical note: this document started as the original v0 implementation plan. The implemented v0 now includes FastAPI, LangGraph, and Gemini Flash. Use `docs/V0_STABILIZATION.md` as the current v0 contract before entering v1.

## Current Implementation Addendum

Completed/current:

- Next.js fixed-tab, mobile-style dashboard shell.
- Tailwind styling pass for the demo dashboard.
- FastAPI + LangGraph + Gemini Flash backend.
- Router, workers, deterministic fallback, and multi-intent clarification.
- Dynamic UI workers for tab navigation, global/component view mode, app theme, and font size.
- View modes combine investment risk, skill level, and information density.
- AI chat opens as a widget/sheet instead of a permanently fixed desktop side panel.
- The main tabs are `자산 현황`, `포트폴리오`, `추천`, `관심`, `시장`.
- The active verification gate is `10 profiles * 30 feature turns = 300/300` via Playwright UI feedback.

Next implementation candidate:

- v1 data/API persistence after the dynamic UI contract is stabilized.

## 1. Purpose

이 문서는 AI 채팅 기반 주식 거래 데모의 v0 구현 계획을 정의한다.

v0의 목표는 완성형 금융 서비스가 아니라, 다음 경험을 끊김 없이 보여주는 데모다.

```txt
프로필 기반 추천
-> 채팅으로 종목 상세 팝업 열기
-> 채팅으로 가상 주문 모달 열기
-> 사용자가 직접 가상 체결
-> 포트폴리오 갱신
-> 채팅으로 보기 모드/테마/글자 크기 전환
```

현재 데모는 DB와 실제 인증 없이 동작하지만, FastAPI, LangGraph, Gemini Flash는 이미 연결되어 있다. 타입, action contract, mock data 구조는 이후 서버/DB 확장 가능성을 유지한다.

## 2. v0 Technical Stack

권장 스택:

```txt
Next.js App Router
TypeScript
Tailwind CSS
lucide-react
Recharts
React reducer + Context
localStorage persistence
static/mock data
```

### Dependencies

필수:

```txt
next
react
react-dom
typescript
tailwindcss
lucide-react
recharts
```

선택:

```txt
clsx
tailwind-merge
```

v0에서는 shadcn/ui를 필수로 사용하지 않는다. 직접 만든 작은 UI 컴포넌트로 충분하다.

## 3. Non-Goals for v0

v0에서 하지 않는 것:

- 실제 회원가입/로그인
- Postgres/Prisma
- Next.js route handler 기반 API
- 실시간 시세
- 실제 주식 주문
- 모바일 전용 UI
- 전체 대화 전문 저장
- 복잡한 디자인 시스템

## 4. Target Directory Structure

Next.js 프로젝트는 루트에 바로 만들거나 `apps/web`에 만들 수 있다.

v0 구현 속도 기준 추천은 루트 Next.js 앱이다.

```txt
.
├─ docs/
├─ wireframes/
├─ data/
│  └─ stocks.mock.json
├─ src/
│  ├─ app/
│  │  ├─ layout.tsx
│  │  ├─ page.tsx
│  │  └─ globals.css
│  ├─ components/
│  │  ├─ layout/
│  │  │  ├─ TopBar.tsx
│  │  │  ├─ DashboardShell.tsx
│  │  │  └─ RightChatPanel.tsx
│  │  ├─ modals/
│  │  │  ├─ ModalHost.tsx
│  │  │  ├─ StockDetailModal.tsx
│  │  │  ├─ TradeTicketModal.tsx
│  │  │  ├─ ComparisonModal.tsx
│  │  │  ├─ RiskPanel.tsx
│  │  │  ├─ PortfolioModal.tsx
│  │  │  ├─ WatchlistModal.tsx
│  │  │  └─ MarketRankingModal.tsx
│  │  ├─ dashboard/
│  │  │  ├─ MyStatusPanel.tsx
│  │  │  ├─ RecommendationList.tsx
│  │  │  ├─ MarketSignalBoard.tsx
│  │  │  ├─ PortfolioTab.tsx
│  │  │  └─ WatchlistTab.tsx
│  │  └─ ui/
│  │     ├─ Button.tsx
│  │     ├─ Card.tsx
│  │     ├─ Badge.tsx
│  │     └─ ToastHost.tsx
│  ├─ features/
│  │  ├─ chat/
│  │  │  ├─ mockRouter.ts
│  │  │  └─ executeActions.ts
│  │  ├─ dashboard/
│  │  │  └─ presets.ts
│  │  ├─ portfolio/
│  │  │  └─ tradeEngine.ts
│  │  ├─ recommendations/
│  │  │  └─ scoring.ts
│  │  └─ stocks/
│  │     └─ stockLookup.ts
│  ├─ lib/
│  │  ├─ demoStore.tsx
│  │  ├─ format.ts
│  │  ├─ ids.ts
│  │  └─ storage.ts
│  ├─ data/
│  │  └─ stockData.ts
│  └─ types/
│     └─ domain.ts
├─ package.json
├─ next.config.ts
├─ tsconfig.json
└─ tailwind.config.ts
```

### Note on `data/stocks.mock.json`

최종 mock 데이터는 루트 `data/stocks.mock.json`에 둔다.

Next.js에서 직접 import하기 어렵거나 타입 처리가 번거로우면 `src/data/stockData.ts`에서 JSON을 import하거나 generator 결과를 export한다.

## 5. Implementation Phases

## Phase 0: Project Scaffold

목표:

- Next.js 앱을 생성하고 개발 서버를 띄운다.
- Tailwind CSS를 적용한다.
- 기본 레이아웃이 화면에 표시된다.

작업:

- Next.js + TypeScript + Tailwind 생성
- `src/app/layout.tsx`
- `src/app/page.tsx`
- `src/app/globals.css`
- 기본 폰트/색상 변수 설정
- `lucide-react`, `recharts` 설치

완료 기준:

- `npm run dev`로 앱이 열린다.
- 첫 화면에 데모 대시보드 shell placeholder가 표시된다.
- TypeScript 에러가 없다.

## Phase 1: Domain Types and Mock Data

목표:

- 앱의 핵심 타입과 mock stock universe를 만든다.

작업:

- `src/types/domain.ts`
- `data/stocks.mock.json` 또는 `src/data/stockData.ts`
- 60개 종목/ETF 정의
- 30일 price series 생성 또는 작성
- mock 뉴스 3개씩 작성
- `stockLookup.ts` 작성

완료 기준:

- 60개 종목이 로드된다.
- `삼성전자`, `SK하이닉스`, `KODEX 200` lookup이 가능하다.
- 모든 종목에 현재가, 등락률, 점수, 뉴스, 가격 데이터가 있다.

검증:

```txt
stock count === 30
unique symbol
prices.length >= 30
score fields are 0~100
```

## Phase 2: State Store

목표:

- `DemoAppState`와 reducer 기반 상태 관리를 구현한다.

작업:

- `src/lib/demoStore.tsx`
- initial state
- reducer events
- provider/hook
- localStorage load/save
- reset demo event

완료 기준:

- 대시보드에서 상태 값을 읽어 표시할 수 있다.
- localStorage에 profile, portfolio, watchlist, preset이 저장된다.
- reset 시 초기 상태로 돌아간다.

## Phase 3: Dashboard Shell

목표:

- 합의한 메인 와이어프레임을 실제 UI로 구현한다.

작업:

- `TopBar`
- `DashboardShell`
- `MyStatusPanel`
- `RecommendationList`
- `MarketSignalBoard`
- `PortfolioTab`
- `WatchlistTab`
- `RightChatPanel`
- `ToastHost`

완료 기준:

- 1440px 데스크톱 화면에서 우측 채팅 패널이 고정된다.
- 메인 화면은 아래 5개 컴포넌트로 구성된다.

```txt
My Status Panel
AI Recommendation List
Today AI Brief
Market Signal Board
Profile / Layout Mode
```

- 상세 정보는 메인에 과하게 노출하지 않는다.

## Phase 4: Recommendation Engine

목표:

- 프로필 기반 추천 8개를 계산하고 표시한다.

작업:

- `features/recommendations/scoring.ts`
- 기본 프로필 추천
- Beginner Safe 추천
- Expert Trading 추천
- 추천 제외 처리
- 추천 row click handler

완료 기준:

- 기본 프로필에서 추천 8개가 표시된다.
- `1위 종목 제외하고 다시 추천` 시 목록이 바뀐다.
- 제외된 종목이 다시 추천되지 않는다.

## Phase 5: Modal System

목표:

- 상세 정보는 팝업/모달에서 표시한다.

작업:

- `ModalHost`
- `StockDetailModal`
- `TradeTicketModal`
- `ComparisonModal`
- `RiskPanel`
- `PortfolioModal`
- `WatchlistModal`
- `MarketRankingModal`

완료 기준:

- 종목 상세 팝업에 다음이 보인다.

```txt
종목명/코드
현재가/등락률
차트
뉴스 3개
재무 지표
위험도
AI 요약
가상 매수 버튼
보유 시 가상 매도 버튼
```

- 메인 대시보드는 팝업으로 들어가는 진입점 역할만 한다.

## Phase 6: Chat Router and Action Executor

목표:

- 채팅 문장으로 UI action을 실행한다.

작업:

- `features/chat/mockRouter.ts`
- `features/chat/executeActions.ts`
- quick command buttons
- assistant/user chat messages
- fallback response

지원 명령:

```txt
삼성전자 보여줘
삼성전자 5주 사고 싶어
삼성전자 팔고 싶어
삼성전자랑 SK하이닉스 비교해줘
1위 종목 제외하고 다시 추천해줘
삼성전자 관심 종목에 추가해줘
내 포트폴리오 보여줘
시장 랭킹 보여줘
전문가 화면으로 바꿔줘
초보자 화면으로 바꿔줘
```

완료 기준:

- `"삼성전자 보여줘"` 입력 시 종목 상세 팝업이 열린다.
- `"삼성전자 5주 사고 싶어"` 입력 시 수량 5가 들어간 매수 모달이 열린다.
- AI가 가상 체결을 직접 실행하지 않는다.

## Phase 7: Virtual Trading

목표:

- 현재가 기준 가상 매수/매도를 구현한다.

작업:

- `features/portfolio/tradeEngine.ts`
- buy validation
- sell validation
- average price calculation
- portfolio update
- trade history insert
- toast feedback

완료 기준:

- 수량 1 이상만 체결 가능하다.
- 현금보다 큰 매수는 실패한다.
- 보유 수량보다 큰 매도는 실패한다.
- 사용자가 `가상 체결` 버튼을 누르면 포트폴리오가 갱신된다.
- 체결 완료는 toast로 표시된다.

## Phase 8: Dynamic View Modes

목표:

- 투자 성향, 숙련도, 정보량 기반 보기 모드 전환을 구현한다.

작업:

- `features/dashboard/viewConfig.ts`
- global view mode
- tab-scoped view mode
- app theme tokens
- font-size tokens

v0 우선순위:

```txt
High polish:
  BALANCED_DASHBOARD
  BEGINNER_SAFE
  EXPERT_TRADING

Functional:
  BEGINNER_GROWTH
  NEWS_MOMENTUM
  FUNDAMENTAL_INVESTOR
```

완료 기준:

- 채팅으로 `전문가 화면으로 바꿔줘` 입력 시 dark/high-density 화면이 된다.
- 채팅으로 `초보자 화면으로 바꿔줘` 입력 시 쉬운 설명/낮은 밀도 화면이 된다.
- 모든 프리셋에서 우측 AI 채팅 패널은 유지된다.

## Phase 9: Polish and Verification

목표:

- 데모 발표 가능한 수준으로 다듬는다.

작업:

- empty state 정리
- loading/disabled state 최소 구현
- mock data 고지 표시
- 가상 거래 고지 표시
- 투자 조언 아님 문구 표시
- 긴 텍스트 overflow 확인
- desktop viewport 확인

완료 기준:

- 핵심 데모 시나리오가 끊김 없이 돌아간다.
- 화면이 과하게 비거나 복잡하지 않다.
- 팝업이 채팅 패널을 불필요하게 가리지 않는다.

## 6. Demo Acceptance Script

최종 데모는 아래 순서로 검증한다.

```txt
1. 데모 앱 진입
2. 대시보드 표시 확인
3. 추천 8개 확인
4. "삼성전자 보여줘" 입력
5. 종목 상세 팝업 확인
6. "삼성전자 5주 사고 싶어" 입력
7. 가상 매수 모달 확인
8. "가상 체결" 버튼 클릭
9. 토스트와 포트폴리오 갱신 확인
10. "전문가 화면으로 바꿔줘" 입력
11. Expert Trading 프리셋 확인
12. "1위 종목 제외하고 다시 추천해줘" 입력
13. 추천 목록 변경 확인
```

## 7. Verification Commands

프로젝트 생성 후 기본 검증 명령은 다음을 둔다.

```txt
npm run lint
npm run typecheck
npm run build
```

`typecheck` 스크립트가 없다면 추가한다.

```json
{
  "scripts": {
    "typecheck": "tsc --noEmit"
  }
}
```

브라우저 검증:

- desktop 1440px 이상
- narrower desktop 1280px
- 우측 채팅 패널 고정 확인
- 모달 overlay 확인

## 8. v1 Extension Points

v0 구현 시 아래 경계를 유지하면 v1 확장이 쉽다.

### Mock router to FastAPI/LangGraph

v0:

```ts
const response = mockAIChat(message, state);
```

v1:

```ts
const response = await fetch("/api/ai/chat", ...);
```

계약:

```ts
type AIChatResponse = {
  message: string;
  actions: UIAction[];
  latestContext: AISessionContext;
};
```

### Client state to DB

v0:

```txt
React reducer + localStorage
```

v1:

```txt
Next.js API route handlers + Prisma + Postgres
```

mapping:

| v0 state | v1 table |
| --- | --- |
| `profile` | `user_profiles` |
| `portfolio.cashBalance` | `virtual_accounts` |
| `portfolio.holdings` | `holdings` |
| `portfolio.tradeHistory` | `trade_history` |
| `watchlistSymbols` | `watchlist` |
| `recommendations` | `recommendation_cache` |
| `layoutPreset`, `recentStockSymbol` | `ai_sessions` |

### Static stock data to API route

v0:

```ts
import stocks from "@/data/stockData";
```

v1:

```txt
GET /api/stocks
GET /api/stocks/:symbol
GET /api/stocks/rankings
```

### Static explanation to Gemini

v0:

```txt
template-based reason/profileFitReason/keyRisks
```

v1:

```txt
scoring result + Gemini explanation
```

## 9. Implementation Decisions

| Decision | v0 choice |
| --- | --- |
| App location | root Next.js app |
| Auth | demo entry button |
| Persistence | localStorage |
| AI | FastAPI + LangGraph + Gemini Flash with deterministic fallback |
| DB | none |
| Charts | Recharts |
| UI library | Tailwind + small custom components |
| Data | static mock JSON/generated TS data |
| Deployment | Vercel single app or local demo |

## 10. Risks and Mitigations

| Risk | Mitigation |
| --- | --- |
| Mock data looks fake | use varied sectors, coherent scores, natural summaries |
| Dashboard feels empty | keep 5 summary components and right chat panel |
| Dashboard feels too detailed | move detail into modals only |
| Chat parser misses commands | support fixed demo utterances first |
| Trade state gets confusing | add reset demo action |
| Layout presets take too long | polish 3 priority presets, make 3 functional |
| Long Korean text overflows | test desktop widths and clamp text |

## 11. Work Breakdown

Recommended first coding batch:

```txt
1. Scaffold Next.js
2. Add domain types
3. Add mock stock data
4. Add demo store
5. Render dashboard shell
```

Recommended second coding batch:

```txt
1. Recommendation scoring
2. Stock detail modal
3. Chat panel
4. Mock router
5. Action executor
```

Recommended third coding batch:

```txt
1. Trade ticket modal
2. Virtual trade engine
3. Portfolio modal
4. Watchlist and market ranking modals
5. Preset switching
```

Recommended final batch:

```txt
1. Expert/Beginner visual polish
2. Demo script verification
3. Build/lint/typecheck
4. Browser screenshot review
```

## 12. Start Criteria

구현 시작 전 확인할 것:

- `DEMO_DESIGN.md` exists.
- `STATE_ACTION_DESIGN.md` exists.
- `MOCK_DATA_DESIGN.md` exists.
- Excalidraw wireframe exists.
- v0 DB 미사용 방향에 동의했다.

현재 기준으로 start criteria는 충족됐다.
