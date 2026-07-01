# PRD: AI Chat-Based Stock Trading Demo Platform

## 1. Product Overview

본 프로젝트는 AI 챗봇을 중심으로 종목 탐색, 추천, 화면 전환, 비교, 리스크 확인, 가상 매수/매도까지 수행할 수 있는 데스크톱 중심의 증권 거래 데모 웹 애플리케이션이다.

사용자는 복잡한 메뉴를 직접 탐색하지 않고 자연어로 요청할 수 있다. AI는 사용자의 요청을 해석하여 미리 정의된 UI 프리셋, 패널, 팝업, 추천 결과를 순차적으로 실행한다.

이 서비스는 실제 금융 거래 서비스가 아니라 MVP 데모이며, 모든 주문은 가상 체결로 처리된다.

## 2. Goals

- 채팅 기반으로 증권 앱의 주요 사용 동선을 단축한다.
- 사용자 숙련도와 투자 성향에 따라 적합한 대시보드 프리셋을 제공한다.
- Gemini Flash 기반 AI가 추천, 설명, 화면 액션을 생성한다.
- LangGraph 기반 라우터/워커 구조로 발화 의도를 세분화한다.
- v0에서는 DB를 사용하지 않고 프로필, 가상 계좌, 포트폴리오, UI 개인화 상태를 localStorage에 저장한다. Postgres는 v1 이후 확장 후보로 남긴다.
- Vercel 배포 가능한 Next.js 기반 프론트/백엔드와 FastAPI AI 서버 구조를 설계한다.

## 3. Non-Goals

- 실제 주식 주문, 실제 계좌 연동, 실제 결제/정산은 포함하지 않는다.
- 실시간 시세 API 연동은 MVP 범위에 포함하지 않는다.
- 네이버 증권 크롤링 또는 실시간 데이터 수집은 포함하지 않는다.
- 금융 투자 자문 또는 수익 보장 기능을 제공하지 않는다.
- 모바일 최적화는 MVP 핵심 범위가 아니다. 데스크톱 데모를 우선한다.

## 4. Target Users

### Primary Users

- AI 기반 증권 UX 데모를 체험하려는 사용자
- 주식 앱에서 종목 탐색과 주문 과정이 복잡하다고 느끼는 사용자
- 투자 숙련도에 따라 다른 정보 밀도를 원하는 사용자

### User Skill Levels

- 초보자: 쉬운 설명, 낮은 정보 밀도, 위험도 안내 필요
- 중급자: 차트, 뉴스, 재무, 포트폴리오 정보를 균형 있게 확인
- 전문가: 고밀도 데이터, 차트, 호가, 기술 지표, 빠른 주문 동선 선호

## 5. MVP Scope

### Included

- 데모 회원가입/로그인
- 사용자 프로필 설정 및 수정
- 투자 성향/숙련도 기반 9개 기본 보기 모드
- 열고 닫을 수 있는 AI 챗봇 위젯
- AI 빠른 명령 버튼
- 정적 JSON 기반 mock 주식/ETF 데이터 약 30개
- 로그인 직후 AI 추천 백그라운드 실행
- 추천 5개 표시
- 추천 재실행
- 추천 제외 기능
- 종목 검색
- 종목 상세 팝업
- 종목 비교 팝업
- 리스크 설명 패널
- 시장 랭킹 상시 컴포넌트
- 관심 종목 추가/해제/조회
- 현재가 기준 가상 매수/매도
- 가상 포트폴리오 및 체결 내역 저장
- 토스트 기반 체결 완료 피드백

### Excluded

- 실제 인증 이메일 발송
- 실제 주문 체결
- 수수료/세금 계산
- 실시간 호가/시세
- 모바일 전용 UI
- 대화 전문 저장

## 6. User Profile

회원가입 후 온보딩 또는 프로필 수정 화면에서 사용자가 직접 설정한다. AI는 사용자를 임의로 판단하지 않고 저장된 프로필 값을 기준으로 추천과 UI 프리셋을 선택한다.

### Profile Fields

- 숙련도: 초보자, 중급자, 전문가
- 투자 성향: 안정형, 균형형, 공격형
- 투자 기간: 단기, 중기, 장기
- 관심 섹터: 반도체, 2차전지, 바이오, 금융, 플랫폼, 자동차, 게임, 조선, 에너지, ETF 등 복수 선택
- 선호 정보: 뉴스, 차트, 재무, 배당, 리스크, AI 요약 등 복수 선택
- UI 정보 밀도: 간단히, 보통, 자세히
- 접근성: 기본, 큰 글씨, 고대비

### Onboarding Steps

1. 투자 경험
   - 숙련도
   - 투자 성향

2. 투자 목적
   - 투자 기간
   - 관심 섹터

3. 화면 선호
   - 선호 정보
   - UI 정보 밀도
   - 접근성

## 7. Default Demo Account

- Email: `demo@example.com`
- Password: `demo1234`
- Initial Virtual Cash: `10,000,000 KRW`

## 8. Layout Presets

AI는 UI를 자유롭게 생성하지 않는다. 미리 정의된 프리셋 중 하나를 선택하거나, 허용된 섹션/컴포넌트 범위 안에서 순서와 표현 방식을 변경한다.

### 8.1 Beginner Safe

#### Target

- 초보자
- 안정형
- 중기/장기 투자자
- 낮은 정보 밀도 선호 사용자

#### Visual Direction

- 밝은 배경
- 큰 글씨
- 낮은 정보 밀도
- 안정적인 파랑/초록 계열
- 어려운 지표는 툴팁과 쉬운 설명 제공

#### Section Order

1. 안전형 AI 추천
2. 내 가상 자산 요약
3. 오늘의 시장 랭킹
4. 쉬운 종목 설명
5. 위험도/손실 가능성
6. 용어 설명

#### Components

- `SafeRecommendationCards`
- `BeginnerPortfolioSummary`
- `SimpleMarketRanking`
- `PlainLanguageStockCard`
- `RiskMeter`
- `GlossaryPanel`

### 8.2 Beginner Growth

#### Target

- 초보자
- 균형형/공격형
- 성장주 관심 사용자

#### Visual Direction

- 밝고 활동적인 카드 중심 UI
- 성장 가능성과 리스크를 함께 표시
- 차트는 단순하게 표현

#### Section Order

1. 성장형 AI 추천
2. 성장 테마
3. 상승 요인/하락 리스크
4. 쉬운 차트
5. 뉴스 요약
6. 시장 랭킹

#### Components

- `GrowthRecommendationCards`
- `ThemeTagBoard`
- `UpsideDownsideCards`
- `SimpleTrendChart`
- `BeginnerNewsSummary`
- `MarketRankingCompact`

### 8.3 Balanced Dashboard

#### Target

- 중급자
- 균형형
- 가장 일반적인 기본 화면 사용자

#### Visual Direction

- 밝은 전문가형 대시보드
- 카드와 테이블 혼합
- 추천, 포트폴리오, 차트, 뉴스, 지표를 균형 있게 배치

#### Section Order

1. 포트폴리오 요약
2. 추천 랭킹 + 상세 카드
3. 관심/보유 종목
4. 시장 랭킹
5. 차트
6. 뉴스
7. 재무 지표

#### Components

- `PortfolioSummary`
- `RecommendationRankingWithDetail`
- `WatchAndHoldingList`
- `MarketRankingTabs`
- `PriceChart`
- `NewsPanel`
- `FinancialMetricCards`

### 8.4 News Momentum

#### Target

- 단기 투자자
- 뉴스/테마/거래량 중심 사용자

#### Visual Direction

- 빠르게 스캔 가능한 구조
- 랭킹과 뉴스 우선
- 과도한 경고색 사용은 피하고 변동성 정보는 명확히 표시

#### Section Order

1. 시장 랭킹
2. 뉴스/테마 모멘텀
3. 거래량 급증
4. 모멘텀 추천
5. 단기 리스크
6. 빠른 상세/주문

#### Components

- `MarketRankingCommandCenter`
- `NewsMomentumFeed`
- `VolumeSpikeList`
- `MomentumRecommendationList`
- `ShortTermRiskPanel`
- `QuickActionBar`

### 8.5 Fundamental Investor

#### Target

- 장기 투자자
- 가치/배당/재무 중심 사용자

#### Visual Direction

- 차분하고 신뢰감 있는 밝은 화면
- 장기 지표 강조
- 숫자와 해설의 균형

#### Section Order

1. 장기 적합 추천
2. 저평가 후보
3. 재무 안정성
4. 실적 추이
5. 배당 정보
6. 장기 리스크
7. 시장 랭킹

#### Components

- `LongTermRecommendationRanking`
- `UndervaluedStockTable`
- `FinancialHealthScore`
- `EarningsTrendChart`
- `DividendPanel`
- `LongTermRiskPanel`
- `MarketRankingMinimal`

### 8.6 Expert Trading

#### Target

- 전문가
- 정보 밀도 높은 UI 선호 사용자
- 차트, 호가, 기술 지표 중심 사용자

#### Visual Direction

- 어두운 배경
- 고밀도 테이블
- 작은 글씨
- 빠른 스캔과 빠른 액션 중심

#### Section Order

1. 고밀도 차트
2. 호가창
3. 시장 랭킹
4. 추천 압축 리스트
5. 수급/거래량
6. 기술 지표
7. 빠른 주문 패널
8. 체결 내역

#### Components

- `AdvancedPriceChart`
- `OrderBookMock`
- `DenseMarketRankingTable`
- `CompactRecommendationTable`
- `VolumeAndFlowPanel`
- `TechnicalIndicatorPanel`
- `QuickTradePanel`
- `TradeHistoryTable`

## 9. Default Preset Mapping

프로필 저장 후 기본 프리셋은 다음 우선순위에 따라 결정한다.

1. 전문가면 `Expert Trading`
2. 장기 + 재무/배당 선호면 `Fundamental Investor`
3. 단기 + 뉴스/차트 선호면 `News Momentum`
4. 초보자 + 안정형이면 `Beginner Safe`
5. 초보자 + 균형형/공격형이면 `Beginner Growth`
6. 그 외는 `Balanced Dashboard`

## 10. Common App Layout

### Top Bar

- 서비스명
- 현재 프리셋명
- 가상 현금
- 총 평가금액
- 프로필 버튼

### Main Dashboard

- 고정 탭 구성: 자산 현황, 포트폴리오, 추천, 관심, 시장
- 자산 현황 컴포넌트
- 포트폴리오 컴포넌트
- 추천 컴포넌트
- 관심 종목 컴포넌트
- 시장 시그널 컴포넌트

### AI Chat Widget

- 대화 메시지
- 빠른 명령 버튼
- 최근 선택 종목
- 현재 전체 보기 모드와 활성 컴포넌트 모드
- 입력창

### Popup Layer

- 종목 상세 팝업
- 가상 매수/매도 모달
- 종목 비교 팝업
- 리스크 설명 패널

## 11. AI Chat Quick Commands

챗봇 패널에는 다음 빠른 명령 버튼을 제공한다.

- 추천 다시
- 내 포트폴리오
- 시장 랭킹
- 리스크 보기
- 초보자 화면
- 전문가 화면
- 추천 1위 상세

### Activation Rules

- 최근 선택 종목이 있을 때만 `리스크 보기` 활성화
- 보유 종목이 있을 때만 매도 관련 액션 활성화
- 추천 목록이 있을 때만 `추천 1위 상세` 활성화

## 12. AI Architecture

### Model

- Gemini Flash 사용

### LangGraph Structure

AI 서버는 FastAPI로 구성하고, LangGraph를 통해 라우터 AI와 워커 AI를 오케스트레이션한다.

### Router AI

사용자 발화를 분석하여 하나 이상의 intent로 분류한다. 여러 의도가 포함된 경우 순차 처리한다.

예시:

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

### Workers

- `FallbackWorker`: 불명확하거나 위험한 요청 처리
- `ChatWorker`: 일반 대화/질문 처리
- `DynamicUIWorker`: 레이아웃 프리셋, 섹션 순서, 컴포넌트 표시 방식 변경
- `StockSearchWorker`: 종목 검색
- `StockDetailWorker`: 종목 상세 팝업 호출
- `TradeTicketWorker`: 가상 매수/매도 창 호출
- `PortfolioWorker`: 가상 포트폴리오 조회
- `CompareStockWorker`: 종목 비교
- `MarketRankingWorker`: 시장 랭킹 조회
- `RiskExplainWorker`: 리스크 설명
- `RecommendationWorker`: 성향 기반 추천 및 재추천
- `WatchlistWorker`: 관심 종목 추가/삭제/조회

## 13. AI Intents

- `GENERAL_CHAT`
- `SET_ACTIVE_TAB`
- `APPLY_VIEW_MODE`
- `SET_APP_THEME`
- `SET_APP_FONT_SCALE`
- `SEARCH_STOCK`
- `OPEN_STOCK_DETAIL`
- `OPEN_TRADE_TICKET`
- `GET_RECOMMENDATIONS`
- `REFRESH_RECOMMENDATIONS`
- `REFRESH_RECOMMENDATIONS_WITH_EXCLUSIONS`
- `COMPARE_STOCKS`
- `SHOW_MARKET_RANKING`
- `EXPLAIN_RISK`
- `SHOW_PORTFOLIO`
- `ADD_TO_WATCHLIST`
- `REMOVE_FROM_WATCHLIST`
- `SHOW_WATCHLIST`
- `FALLBACK`

`EXECUTE_VIRTUAL_TRADE`는 AI intent에서 제외한다. 가상 체결은 반드시 사용자가 주문 모달의 버튼을 직접 클릭할 때만 실행된다.

## 14. UI Actions

AI 응답은 텍스트 메시지와 순차 실행할 UI action 목록을 반환한다.

예시:

```json
{
  "message": "삼성전자 상세 정보를 열고, 현재가 기준 매수창을 준비했어요.",
  "actions": [
    {
      "type": "OPEN_STOCK_DETAIL",
      "payload": {
        "symbol": "005930"
      }
    },
    {
      "type": "OPEN_TRADE_TICKET",
      "payload": {
        "symbol": "005930",
        "side": "BUY",
        "quantity": 5,
        "priceType": "CURRENT_PRICE"
      }
    }
  ]
}
```

### Supported Actions

- `SET_ACTIVE_TAB`
- `APPLY_VIEW_MODE`
- `SET_APP_THEME`
- `SET_APP_FONT_SCALE`
- `OPEN_STOCK_DETAIL`
- `OPEN_TRADE_TICKET`
- `OPEN_COMPARISON_PANEL`
- `OPEN_RISK_PANEL`
- `SHOW_MARKET_RANKING`
- `SHOW_PORTFOLIO`
- `UPDATE_RECOMMENDATIONS`
- `ADD_TO_WATCHLIST`
- `REMOVE_FROM_WATCHLIST`
- `SHOW_WATCHLIST`
- `SHOW_TOAST`
- `ASK_CLARIFYING_QUESTION`

### Execution Rules

- 액션은 항상 순차 실행한다.
- UI 변경 후 데이터 조회, 그 다음 팝업 오픈 순서를 우선한다.
- 매수/매도 모달은 AI가 열 수 있다.
- 실제 가상 체결은 사용자의 버튼 클릭으로만 가능하다.
- 실패한 액션은 토스트와 챗봇 메시지로 알린다.

## 15. LangGraph State

LangGraph는 최신 컨텍스트를 state에 저장한다. 전체 대화 전문은 MVP에서 저장하지 않는다.

```ts
{
  userId: string;
  currentLayoutPreset: LayoutPreset;
  recentStockSymbol?: string;
  recentRecommendationSymbols: string[];
  excludedRecommendationSymbols: string[];
  activePanel?: "stockDetail" | "tradeTicket" | "comparison" | "risk" | "portfolio";
  pendingActions: UIAction[];
  userProfile: UserProfile;
  lastUserMessage: string;
}
```

## 16. Recommendation System

추천은 규칙 기반 점수화와 Gemini 설명 생성을 결합한다.

### Recommendation Count

- 기본 추천 종목 수: 5개

### Recommendation Inputs

- 사용자 숙련도
- 투자 성향
- 투자 기간
- 관심 섹터
- 선호 정보
- 제외 종목 목록
- mock 주식/ETF 데이터

### Scoring Factors

- 사용자 투자 성향 일치도
- 숙련도 적합성
- 투자 기간 적합성
- 관심 섹터 일치
- 변동성/위험도
- 재무 지표
- 최근 등락률/거래량
- 뉴스 모멘텀
- 배당/안정성

### Gemini Output

Gemini는 점수 계산 결과를 바탕으로 다음 설명을 생성한다.

- 추천 이유
- 사용자 성향과 맞는 이유
- 주요 리스크
- 쉬운 설명 또는 전문가용 요약

### Recommendation UI

추천은 랭킹 리스트 + 상세 카드 형태로 표시한다.

#### Ranking List

- 순위
- 종목명
- 현재가
- 등락률
- 적합도 점수
- 위험도
- 섹터 태그

#### Detail Card

- 추천 이유
- 사용자 성향과 맞는 이유
- 핵심 지표
- 주요 리스크
- 관련 뉴스
- 차트 미니뷰
- 가상 매수 버튼
- 상세 보기 버튼

### Background Recommendation

- 로그인 직후 자동 실행
- 프로필 수정 후 자동 재실행
- 대시보드 진입 시 캐시된 추천 표시
- `재추천` 버튼 클릭 시 수동 재요청
- 1분 이내 재요청은 캐시 우선

### Exclusion Behavior

사용자는 추천 결과에서 특정 종목을 제외하고 재추천 받을 수 있다.

예시:

- "삼성전자는 빼고 다시 추천해줘"
- "1위 종목 제외하고 다시 추천해줘"
- "이 종목 말고 다른 거 추천해줘"

제외 목록은 현재 추천 세션에 한정한다. 추천 영역 상단에 제외된 종목 태그를 작게 표시한다.

## 17. Stock Data

MVP에서는 정적 JSON 기반 mock 데이터를 사용한다. 데이터는 네이버 증권 스타일의 필드를 참고하되, 실시간 크롤링이나 API 연동은 하지 않는다.

### Universe

- 국내 주식 및 ETF 약 30개
- KOSPI/KOSDAQ 중심
- ETF 포함

### Stock Fields

- 종목명
- 종목코드
- 시장
- 현재가
- 등락률
- 거래량
- 시가총액
- PER
- PBR
- ROE
- 배당수익률
- 섹터
- 뉴스 헤드라인
- 30일 가격 데이터
- 위험도
- AI 요약용 설명

## 18. Stock Detail Popup

종목 상세 팝업은 대시보드 위에 모달/패널 형태로 열린다.

### Fields

- 종목명
- 종목코드
- 시장
- 현재가
- 등락률
- 거래량
- 섹터
- 시가총액
- 1일/1주/1개월/3개월/1년 차트
- AI 요약
- 주요 뉴스 3개
- PER/PBR/ROE/배당수익률
- 위험도
- 관심 추가/해제 버튼
- 비교에 추가 버튼
- 가상 매수 버튼
- 보유 중일 경우 가상 매도 버튼

## 19. Virtual Trading

가상 매수/매도는 현재가 주문만 지원한다.

### Trade Ticket Fields

- 종목명
- 현재가
- 주문 방향: 매수/매도
- 수량 입력
- 예상 주문금액
- 보유 현금 또는 보유 수량
- 안내 문구
- 취소 버튼
- 가상 체결 버튼

### Validation Rules

- 수량은 1주 이상이어야 한다.
- 매수 시 주문금액이 보유 현금보다 크면 불가하다.
- 매도 시 수량이 보유 수량보다 크면 불가하다.
- 체결 후 포트폴리오와 체결 내역을 갱신한다.
- 체결 완료 피드백은 토스트만 표시한다.

### Chat Behavior

- "삼성전자 사고 싶어" → 수량이 비어 있는 매수창 오픈
- "삼성전자 5주 사고 싶어" → 수량 5가 입력된 매수창 오픈
- "삼성전자 팔고 싶어" → 수량이 비어 있는 매도창 오픈
- "삼성전자 3주 팔고 싶어" → 수량 3이 입력된 매도창 오픈

## 20. Portfolio

### Portfolio Fields

- 총 평가금액
- 보유 현금
- 총 수익률
- 보유 종목
- 종목별 평균 매수가
- 현재가
- 평가손익
- 매수/매도 체결 내역

### Display Rules

- `Balanced Dashboard`: 보유 종목과 관심 종목을 함께 표시
- `Expert Trading`: 보유 종목과 관심 종목을 분리 테이블로 표시
- `Beginner Safe`, `Beginner Growth`: 보유 종목 위주로 단순 표시

## 21. Watchlist

### Features

- 종목 상세에서 관심 추가/해제
- 챗봇을 통한 관심 추가/해제/조회
- 별표 버튼으로 관심 종목 추가/삭제

### Example Utterances

- "삼성전자 관심 종목에 추가해줘"
- "SK하이닉스 관심 해제해줘"
- "내 관심 종목 보여줘"

관심 추가/해제는 거래가 아니므로 챗봇 요청만으로 바로 처리할 수 있다.

## 22. Comparison Popup

### Features

- 2~3개 종목 비교
- 현재가/등락률 비교
- PER/PBR/ROE 비교
- 배당수익률 비교
- 위험도 비교
- 1개월 수익률 비교
- AI 비교 요약

### Example Utterances

- "삼성전자랑 SK하이닉스 비교해줘"
- "추천 1위랑 2위 비교해줘"
- "이 종목 비교에 추가해줘"

## 23. Market Ranking

시장 랭킹은 대시보드 상시 컴포넌트로 제공하되, 프리셋별로 위치와 밀도를 다르게 한다.

### Ranking Types

- 급등 종목
- 급락 종목
- 거래량 급증
- ETF 랭킹
- 섹터별 인기 종목

### Placement

- `Beginner Safe`: 하단 단순 리스트
- `Beginner Growth`: 보조 컬럼 또는 하단
- `Balanced Dashboard`: 하단/우측 보조 영역
- `News Momentum`: 최상단 핵심 영역
- `Fundamental Investor`: 하단 보조 정보
- `Expert Trading`: 좌측 상단 고밀도 테이블

## 24. Risk Explanation Panel

리스크 설명 패널은 종목별 위험 요인을 사용자 숙련도에 맞춰 설명한다.

### Fields

- 변동성
- 최근 하락 요인
- 재무 리스크
- 뉴스 리스크
- 사용자 성향과의 부적합 요소
- 쉬운 설명/전문가 설명 모드

### Example Utterances

- "이 종목 위험해?"
- "초보자가 사도 괜찮아?"
- "왜 리스크가 높아?"

## 25. System Architecture

### Next.js Frontend

- 대시보드 UI
- 우측 AI 챗봇 패널
- 팝업/모달/패널 상태 관리
- 가상 주문 버튼 처리

### Next.js Backend API

- 회원가입/로그인
- 사용자 프로필 저장
- 가상 계좌/포트폴리오/체결 내역 관리
- 정적 주식 JSON 제공
- 관심 종목 관리
- 추천 결과 캐시 저장/조회
- FastAPI AI 서버 프록시

### FastAPI AI Server

- 채팅 요청 수신
- LangGraph 실행
- Router AI로 의도 분류
- Worker AI 실행
- UI action JSON 생성

### LangGraph

- 최신 대화 컨텍스트 관리
- 최근 선택 종목
- 최근 추천 목록
- 현재 레이아웃
- 열린 패널/팝업 맥락
- 순차 intent 실행 흐름 관리

### Postgres (future v1+)

- 사용자
- 프로필
- 가상 계좌
- 보유 종목
- 체결 내역
- 관심 종목
- 추천 캐시
- AI 세션 최신 컨텍스트

### Data Access Boundary

Postgres를 도입하는 경우 FastAPI는 Postgres에 직접 접근하지 않는다. 필요한 사용자 정보, 포트폴리오 정보, 추천 캐시는 Next.js API를 통해 조회하거나 갱신한다.

## 26. API Draft

### Auth

- `POST /api/auth/signup`
- `POST /api/auth/login`
- `POST /api/auth/logout`

### Profile

- `GET /api/profile`
- `PUT /api/profile`

### Stocks

- `GET /api/stocks`
- `GET /api/stocks/:symbol`
- `GET /api/stocks/rankings?type=gainers|losers|volume|etf|sector`

### Portfolio and Trades

- `GET /api/portfolio`
- `POST /api/trades/virtual`

### Watchlist

- `GET /api/watchlist`
- `POST /api/watchlist`
- `DELETE /api/watchlist/:symbol`

### Recommendations

- `GET /api/recommendations`
- `POST /api/recommendations/refresh`

### AI Session

- `GET /api/ai/session`
- `PUT /api/ai/session`
- `POST /api/ai/chat`

### FastAPI

- `POST /chat`
- `POST /recommendations`
- `GET /health`

## 27. Database Draft

### `users`

- `id`
- `email`
- `password_hash`
- `created_at`

### `user_profiles`

- `user_id`
- `skill_level`
- `risk_profile`
- `investment_horizon`
- `interested_sectors`
- `preferred_info_types`
- `ui_density`
- `accessibility_mode`

### `virtual_accounts`

- `user_id`
- `cash_balance`
- `initial_cash`

### `holdings`

- `user_id`
- `symbol`
- `quantity`
- `average_price`

### `trade_history`

- `user_id`
- `symbol`
- `side`
- `quantity`
- `price`
- `total_amount`
- `executed_at`

### `watchlist`

- `id`
- `user_id`
- `symbol`
- `created_at`

### `recommendation_cache`

- `user_id`
- `recommendations_json`
- `created_at`

### `ai_sessions`

- `user_id`
- `active_layout_preset`
- `latest_context_json`
- `updated_at`

## 28. Safety and Compliance Guardrails

- 모든 거래는 실제 주문이 아닌 가상 체결임을 명확히 표시한다.
- AI는 수익 보장 표현을 하지 않는다.
- AI는 "무조건 사라/팔아라" 형태의 직접 투자 지시를 하지 않는다.
- 추천은 참고용 정보로 표시한다.
- 위험도와 주요 리스크를 추천/상세 화면에 함께 표시한다.
- 매수/매도 체결은 사용자가 직접 버튼을 클릭해야만 가능하다.
- mock 데이터 사용 사실을 명시한다.

## 29. Key User Scenarios

### Scenario 1: Onboarding and First Recommendation

1. 사용자가 데모 계정을 생성한다.
2. 온보딩에서 숙련도, 투자 성향, 투자 기간, 관심 섹터를 선택한다.
3. 시스템이 기본 프리셋을 자동 적용한다.
4. 로그인 직후 추천 5개를 생성한다.
5. 대시보드에 추천 랭킹과 상세 카드가 표시된다.

### Scenario 2: Chat-Based Stock Detail

1. 사용자가 "삼성전자 보여줘"라고 입력한다.
2. Router AI가 `OPEN_STOCK_DETAIL` intent로 분류한다.
3. StockDetailWorker가 종목을 찾는다.
4. 프론트가 종목 상세 팝업을 연다.

### Scenario 3: Chat-Based Trade Ticket

1. 사용자가 "삼성전자 5주 사고 싶어"라고 입력한다.
2. Router AI가 `OPEN_TRADE_TICKET` intent로 분류한다.
3. TradeTicketWorker가 현재가 기준 매수창 action을 반환한다.
4. 프론트가 수량 5가 입력된 매수 모달을 연다.
5. 사용자가 직접 `가상 체결` 버튼을 클릭한다.
6. 체결 후 토스트만 표시된다.

### Scenario 4: Layout Change

1. 사용자가 "전문가 화면으로 바꿔줘"라고 입력한다.
2. Router AI가 `CHANGE_LAYOUT` intent로 분류한다.
3. DynamicUIWorker가 `Expert Trading` 프리셋 action을 반환한다.
4. 대시보드가 어두운 고밀도 UI로 전환된다.

### Scenario 5: Recommendation Exclusion

1. 사용자가 "1위 종목은 제외하고 다시 추천해줘"라고 입력한다.
2. RecommendationWorker가 현재 추천 목록의 1위 종목을 제외 목록에 추가한다.
3. 추천 5개를 다시 생성한다.
4. 제외된 종목 태그를 추천 영역 상단에 표시한다.

## 30. Success Criteria

- 사용자는 가입 후 프로필을 설정할 수 있다.
- 프로필에 따라 기본 레이아웃 프리셋이 자동 적용된다.
- 로그인 직후 AI 추천 5개가 생성된다.
- 추천은 탭 내부의 간결한 리스트로 표시되고 상세 정보는 필요한 경우 팝업으로 처리한다.
- 사용자는 채팅으로 종목 상세 팝업을 열 수 있다.
- 사용자는 채팅으로 매수/매도 모달을 열 수 있다.
- 사용자가 직접 가상 체결 버튼을 누르면 포트폴리오가 갱신된다.
- 체결 완료 시 토스트가 표시된다.
- 사용자는 채팅으로 보기 모드, 테마, 글자 크기, 활성 탭을 변경할 수 있다.
- 사용자는 채팅으로 비교/리스크/랭킹/관심 종목 패널을 조작할 수 있다.
- 추천 재실행 버튼으로 추천을 다시 받을 수 있다.
- 추천 제외 기능이 동작한다.
- 모든 거래는 실제 주문이 아닌 가상 체결로 처리된다.

## 31. Current Implementation Addendum

이 섹션은 v0 데모 구현과 v1 진입 전 안정화 단계에서 확정된 최신 범위를 반영한다.

### Current Runtime

- Frontend는 Next.js App Router, React, TypeScript, Tailwind 기반으로 구현한다.
- Backend AI runtime은 FastAPI + LangGraph로 구성한다.
- 배포는 Next.js를 Vercel에, FastAPI AI runtime을 Google Cloud Run에 배포한다.
- LLM provider는 Gemini Flash를 사용하며, API key는 `apps/ai/.env`에만 보관한다.
- DB는 v0 범위에서 사용하지 않는다. 프로필, 포트폴리오, 관심종목, UI 개인화 상태는 브라우저 localStorage에 저장한다.
- 모든 종목/추천/포트폴리오 데이터는 데모용 mock data로 처리한다.

### Dynamic UI Scope

- AI는 React, HTML, Tailwind class, CSS를 직접 생성하지 않는다.
- AI는 허용된 `UIAction[]`만 반환하고, frontend reducer가 검증 가능한 방식으로 상태에 반영한다.
- 기본 화면은 투자 성향 `안정형 | 균형형 | 공격형`과 숙련도 `초보자 | 중급자 | 전문가`의 9가지 조합으로 결정한다.
- 정보량은 `조금 | 중간 | 많음`의 3단계로 관리한다.
- 동적 UI는 전체 또는 특정 탭 컴포넌트 단위로 보기 모드를 바꿀 수 있다.
- 테마와 글자 크기는 전체 앱에만 적용한다.
- 탭 순서는 고정한다: `자산 현황 -> 포트폴리오 -> 추천 -> 관심 -> 시장`.
- 현재 동적 UI action은 `SET_ACTIVE_TAB`, `APPLY_VIEW_MODE`, `SET_APP_THEME`, `SET_APP_FONT_SCALE`이다.
- 레거시 `APPLY_UI_PERSONALIZATION`, `APPLY_COMPONENT_COMPOSITION` 타입은 호환을 위해 남겨두지만 현재 UX의 중심 범위는 아니다.
- 상세 팝업 내부 정보 편집은 v1 이후로 미루며, 현재 동적 UI 범위에서는 제외한다.

### Scope And Clarification

- LangGraph는 라우터가 단일 의도를 판단한 뒤 navigation/view mode/theme/font worker로 보낸다.
- 보기 모드 범위는 global 또는 5개 탭 중 하나로 나눈다.
- `뉴스를 위로 올려줘`, `매수 버튼 숨겨줘`처럼 현재 허용 범위를 벗어난 요청은 실행하지 않고 재질문하거나 fallback으로 안내한다.
- 대화를 제외한 action성 다중 의도는 모두 재질문하며, `actions: []`를 반환한다.
- 거래 관련 요청은 가상 주문창만 열 수 있고, 체결은 사용자가 버튼을 직접 눌러야 한다.

### Stabilization Target

- Playwright feedback test 목표는 `10개 프로필 * 30개 기능 턴 = 300/300` 통과다.
- 각 턴은 AI route/action/payload와 프론트 상태/DOM 반영을 함께 검증한다.
- lint, typecheck, build, FastAPI pytest, Playwright feedback test가 v1 전 기본 확인 항목이다.
- 배포 후에는 Cloud Run `/health`와 Vercel public alias를 검증한다.

### Design Documents Updated

- `docs/AI_RUNTIME_POLICY.md`
- `docs/DEPLOYMENT.md`
- `docs/TECHNICAL_DESIGN.md`
- `docs/DEMO_DESIGN.md`
- `docs/IMPLEMENTATION_PLAN.md`
- `docs/LANGGRAPH_DYNAMIC_UI_DESIGN.md`
- `docs/STATE_ACTION_DESIGN.md`
- `docs/UI_SCOPE_POLICY.md`
- `docs/COMPONENT_SLOT_MANIFEST.md`
- `docs/UI_PERSONALIZATION_V1.md`
- `docs/PERSONA_EVALUATION.md`
- `docs/RECOMMENDATION_SLOT_DESIGN.md`
- `docs/QA_CHECKLIST.md`

## 32. Open Items for Design Phase

- Next.js App Router 디렉터리 구조: 구현 완료
- FastAPI 서버 디렉터리 구조: 구현 완료
- LangGraph 노드/엣지 상세 설계: 구현 완료, navigation/view mode/theme/font worker 포함
- Prisma schema 상세 정의: v0 범위 제외, DB 도입 시 재논의
- UI 컴포넌트 계층 설계
- mock stock JSON 스키마 상세 정의
- Gemini prompt/schema 설계: 구현 완료, deterministic fallback 유지
- Vercel 배포 구조와 FastAPI 배포 방식
- 환경변수 목록: `apps/ai/.env.example`과 local `.env` 기준으로 관리
- 테스트 전략: lint/typecheck/build, FastAPI pytest, deterministic persona eval, Gemini smoke, browser smoke
