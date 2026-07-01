# Mock Data Design: AI Trading Demo

## 1. Purpose

이 문서는 1차 데모에서 사용할 정적 mock 데이터의 구조와 생성 규칙을 정의한다.

v0에서는 실제 시세 API, 크롤링, DB를 사용하지 않는다. 대신 `data/stocks.mock.json` 하나를 중심으로 다음 기능이 모두 동작해야 한다.

- AI 추천 종목 8개 생성
- 추천 제외 후 재추천
- 시장 시그널 보드
- 종목 상세 팝업
- 뉴스/재무/리스크 표시
- 30일 가격 차트
- 현재가 기준 가상 매수/매도
- 포트폴리오 평가금액 계산

정확한 금융 데이터보다 중요한 것은 데모 시나리오가 자연스럽게 보이는 일관성이다.

## 2. Data Files

v0에서 필요한 데이터 파일은 다음으로 시작한다.

```txt
data/
└─ stocks.mock.json
```

구현 중 필요하면 아래 파일로 분리할 수 있다.

```txt
data/
├─ stocks.mock.json
├─ demo-profile.mock.json
└─ demo-portfolio.mock.json
```

하지만 첫 구현은 `stocks.mock.json`과 코드 내 초기 상태만으로 충분하다.

## 3. Stock Universe

국내 주식과 ETF 60개를 포함한다. 추천/랭킹/섹터 필터가 그럴듯하게 보이도록 섹터를 고르게 배치한다.

| Symbol | Name | Market | Type | Sector | Demo role |
| --- | --- | --- | --- | --- | --- |
| `005930` | 삼성전자 | KOSPI | STOCK | 반도체 | 기본 시연 종목 |
| `000660` | SK하이닉스 | KOSPI | STOCK | 반도체 | 성장/모멘텀 |
| `035420` | NAVER | KOSPI | STOCK | 플랫폼 | 성장주 |
| `035720` | 카카오 | KOSPI | STOCK | 플랫폼 | 변동성 예시 |
| `005380` | 현대차 | KOSPI | STOCK | 자동차 | 대형 가치주 |
| `000270` | 기아 | KOSPI | STOCK | 자동차 | 자동차 비교 |
| `373220` | LG에너지솔루션 | KOSPI | STOCK | 2차전지 | 성장/변동성 |
| `006400` | 삼성SDI | KOSPI | STOCK | 2차전지 | 성장/테마 |
| `247540` | 에코프로비엠 | KOSDAQ | STOCK | 2차전지 | 고위험 성장 |
| `068270` | 셀트리온 | KOSPI | STOCK | 바이오 | 바이오 대표 |
| `207940` | 삼성바이오로직스 | KOSPI | STOCK | 바이오 | 대형 안정 성장 |
| `105560` | KB금융 | KOSPI | STOCK | 금융 | 배당/가치 |
| `055550` | 신한지주 | KOSPI | STOCK | 금융 | 배당/안정 |
| `005490` | POSCO홀딩스 | KOSPI | STOCK | 소재 | 경기민감 |
| `329180` | HD현대중공업 | KOSPI | STOCK | 조선 | 모멘텀 |
| `042660` | 한화오션 | KOSPI | STOCK | 조선 | 급등 예시 |
| `015760` | 한국전력 | KOSPI | STOCK | 에너지 | 방어/정책 |
| `096770` | SK이노베이션 | KOSPI | STOCK | 에너지 | 에너지/배터리 |
| `352820` | 하이브 | KOSPI | STOCK | 엔터 | 뉴스 민감 |
| `259960` | 크래프톤 | KOSPI | STOCK | 게임 | 게임 대표 |
| `036570` | 엔씨소프트 | KOSPI | STOCK | 게임 | 부진/리스크 |
| `012330` | 현대모비스 | KOSPI | STOCK | 자동차 | 안정 부품주 |
| `066570` | LG전자 | KOSPI | STOCK | 전자 | 대형 제조 |
| `051910` | LG화학 | KOSPI | STOCK | 화학 | 소재/배터리 |
| `003550` | LG | KOSPI | STOCK | 지주 | 안정/배당 |
| `086790` | 하나금융지주 | KOSPI | STOCK | 금융 | 배당 |
| `069500` | KODEX 200 | KOSPI | ETF | ETF | 안정형 추천 |
| `360750` | TIGER 미국S&P500 | KOSPI | ETF | ETF | 장기/분산 |
| `091160` | KODEX 반도체 | KOSPI | ETF | ETF | 반도체 테마 |
| `305540` | TIGER 2차전지테마 | KOSPI | ETF | ETF | 테마 ETF |

## 4. StockMock Schema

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
  volumeSpikeScore: number;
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
  newsMomentumScore: number;
  tags: string[];
  news: StockNews[];
  prices: StockPricePoint[];
  aiSummary: string;
  beginnerSummary: string;
};

type StockNews = {
  title: string;
  summary: string;
  sentiment: "POSITIVE" | "NEUTRAL" | "NEGATIVE";
};

type StockPricePoint = {
  date: string;
  close: number;
  volume: number;
};
```

## 5. Field Rules

### Price and market fields

- `currentPrice`: 현재가 기준 가상 주문에 사용한다.
- `changeRate`: 시장 시그널 보드의 급등/급락 계산에 사용한다.
- `volume`: 거래량 표시와 거래량 랭킹에 사용한다.
- `volumeSpikeScore`: 최근 거래량 급증 느낌을 주기 위한 0~100 점수다.
- `marketCap`: 대형주/중소형주 느낌을 구분한다.

### Financial fields

- `per`, `pbr`, `roe`, `dividendYield`는 종목 상세 팝업에서 사용한다.
- ETF는 `per`, `pbr`, `roe`를 `null`로 둘 수 있다.
- 금융/지주/ETF는 `dividendYield`를 비교적 높게 둔다.
- 성장주는 `per`를 높게 두거나 일부 `null`로 둘 수 있다.

### Scoring fields

모든 점수는 0~100 정수다.

- `volatilityScore`: 높을수록 가격 변동이 큼
- `momentumScore`: 높을수록 최근 상승/관심이 큼
- `fundamentalScore`: 높을수록 재무 안정성이 좋음
- `dividendScore`: 높을수록 배당 매력이 큼
- `stabilityScore`: 높을수록 안정적
- `newsMomentumScore`: 높을수록 뉴스/테마성이 큼

### Risk mapping

```txt
LOW:
  volatilityScore <= 35
  stabilityScore >= 70

MEDIUM:
  volatilityScore 36~70

HIGH:
  volatilityScore > 70
  or momentumScore very high with weak fundamentals
```

## 6. Demo Data Profiles

종목별 숫자는 실제 시장 정확도보다 데모 역할에 맞게 설정한다.

### Stable large-cap

대상:

- 삼성전자
- 현대차
- KB금융
- KODEX 200
- TIGER 미국S&P500

권장 점수:

```txt
volatilityScore: 20~45
momentumScore: 45~70
fundamentalScore: 65~90
dividendScore: 40~80
stabilityScore: 70~95
```

### Growth momentum

대상:

- SK하이닉스
- LG에너지솔루션
- 삼성SDI
- 한화오션
- KODEX 반도체

권장 점수:

```txt
volatilityScore: 55~80
momentumScore: 70~95
fundamentalScore: 45~75
dividendScore: 0~30
stabilityScore: 35~65
newsMomentumScore: 70~95
```

### High-risk theme

대상:

- 에코프로비엠
- 카카오
- 엔씨소프트
- TIGER 2차전지테마

권장 점수:

```txt
volatilityScore: 70~95
momentumScore: 45~85
fundamentalScore: 25~60
dividendScore: 0~20
stabilityScore: 20~55
```

### Defensive or dividend

대상:

- 신한지주
- 하나금융지주
- 한국전력
- LG

권장 점수:

```txt
volatilityScore: 20~50
momentumScore: 25~55
fundamentalScore: 55~80
dividendScore: 60~90
stabilityScore: 60~85
```

## 7. Recommendation Scoring

추천은 mock stock 점수와 사용자 프로필을 조합해 계산한다.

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

### Risk profile match

```txt
SAFE:
  prefer LOW risk, high stability, ETF, dividend

BALANCED:
  prefer MEDIUM or LOW risk, balanced fundamentals and momentum

AGGRESSIVE:
  prefer high momentum, high newsMomentum, growth sectors
```

### Horizon match

```txt
SHORT:
  momentumScore, newsMomentumScore, volumeSpikeScore 우대

MID:
  momentumScore + fundamentalScore 균형

LONG:
  fundamentalScore, dividendScore, stabilityScore 우대
```

### Skill suitability

```txt
BEGINNER:
  LOW/MEDIUM risk, clear beginnerSummary, ETF 우대

INTERMEDIATE:
  mixed stocks and ETFs, balanced indicators

EXPERT:
  HIGH volatility allowed, technical/momentum tags 우대
```

## 8. Default Recommendation Sets

실제 계산 결과가 아래 느낌에 가깝게 나오도록 점수를 조정한다.

### Balanced demo profile

기본 데모 프로필:

```txt
skillLevel: INTERMEDIATE
riskProfile: BALANCED
investmentHorizon: MID
interestedSectors: ["반도체", "ETF", "금융"]
preferredInfoTypes: ["AI_SUMMARY", "CHART", "NEWS"]
```

예상 추천:

```txt
1. 삼성전자
2. SK하이닉스
3. KODEX 200
4. 현대차
5. KB금융
```

### Beginner safe profile

예상 추천:

```txt
1. KODEX 200
2. TIGER 미국S&P500
3. 삼성전자
4. KB금융
5. 신한지주
```

### Expert trading profile

예상 추천:

```txt
1. SK하이닉스
2. 한화오션
3. LG에너지솔루션
4. 에코프로비엠
5. KODEX 반도체
```

## 9. Market Signal Board

메인 대시보드의 시장 시그널 보드는 상세 카드가 아니라 랭킹 진입점이다.

### Gainers

```ts
stocks
  .filter(stock => stock.changeRate > 0)
  .sort((a, b) => b.changeRate - a.changeRate)
  .slice(0, 3)
```

### Losers

```ts
stocks
  .filter(stock => stock.changeRate < 0)
  .sort((a, b) => a.changeRate - b.changeRate)
  .slice(0, 3)
```

### Volume spike

```ts
stocks
  .sort((a, b) => b.volumeSpikeScore - a.volumeSpikeScore)
  .slice(0, 3)
```

### ETF ranking

```ts
stocks
  .filter(stock => stock.assetType === "ETF")
  .sort((a, b) => b.fitScoreForCurrentProfile - a.fitScoreForCurrentProfile)
  .slice(0, 3)
```

구현에서는 ETF 랭킹이 recommendation score에 의존하지 않도록 `stabilityScore + momentumScore` 기반으로 단순 계산해도 된다.

## 10. Price Series Rules

각 종목은 30일치 가격 데이터를 가진다.

```ts
type StockPricePoint = {
  date: string;   // YYYY-MM-DD
  close: number;
  volume: number;
};
```

### Pattern types

mock 데이터 생성 시 각 종목에 패턴을 부여한다.

| Pattern | Description | Suitable stocks |
| --- | --- | --- |
| `STABLE_UP` | 완만한 상승 | 삼성전자, KODEX 200 |
| `VOLATILE_UP` | 등락 큰 상승 | SK하이닉스, 한화오션 |
| `SIDEWAYS` | 박스권 | KB금융, 신한지주 |
| `PULLBACK` | 최근 조정 | 카카오, 엔씨소프트 |
| `RECOVERY` | 하락 후 회복 | 현대차, LG전자 |
| `DEFENSIVE` | 낮은 변동 | 한국전력, TIGER 미국S&P500 |

### Generation rule

실제 구현에서는 고정 seed 기반 deterministic generator를 사용한다.

```txt
basePrice = currentPrice / (1 + 30dayReturn)
dailyDrift = pattern-specific
noise = small deterministic value from symbol + day index
close = previousClose * (1 + dailyDrift + noise)
last close must equal currentPrice or be adjusted near currentPrice
```

직접 JSON에 30일 가격을 모두 작성해도 되지만, 구현 편의상 build-time 또는 code-time generator를 두는 것이 낫다.

## 11. News Data

각 종목은 mock 뉴스 3개를 가진다.

뉴스는 실제 기사 제목처럼 보이되, 실제 출처나 실제 보도처럼 오인될 문구는 피한다.

### Tone rules

- 출처명을 넣지 않는다.
- 날짜를 넣지 않아도 된다.
- "보도에 따르면" 같은 실제 기사 암시 표현을 피한다.
- 데모용 가상 뉴스라는 전제에 맞게 일반화한다.
- 투자 판단을 직접 지시하지 않는다.

### Example

```json
{
  "title": "반도체 업황 회복 기대가 이어지는 중",
  "summary": "메모리 가격 회복 기대와 AI 서버 수요가 투자 심리에 긍정적으로 작용하고 있습니다.",
  "sentiment": "POSITIVE"
}
```

## 12. AI Summary Fields

각 종목은 두 종류의 요약을 가진다.

```ts
aiSummary: string;
beginnerSummary: string;
```

### aiSummary

중급자 이상을 위한 1~2문장 요약이다.

예:

```txt
삼성전자는 대형 반도체주로 안정성과 업황 회복 모멘텀을 함께 볼 수 있는 종목입니다. 다만 메모리 가격과 환율 변화에 따라 단기 변동성이 생길 수 있습니다.
```

### beginnerSummary

초보자를 위한 쉬운 설명이다.

예:

```txt
삼성전자는 한국을 대표하는 반도체·전자 기업입니다. 비교적 익숙한 대형주지만, 반도체 경기가 나빠지면 주가가 흔들릴 수 있습니다.
```

## 13. Tags

`tags`는 추천 카드, 상세 팝업, AI 설명에 사용한다.

권장 태그:

```txt
대형주
ETF
배당
성장
모멘텀
변동성
반도체
2차전지
금융
장기
단기
뉴스민감
방어주
테마
```

## 14. Initial Demo Portfolio

초기 데모 상태는 두 가지 중 하나를 선택할 수 있다.

### Option A: Empty portfolio

```ts
portfolio: {
  initialCash: 10_000_000,
  cashBalance: 10_000_000,
  holdings: [],
  tradeHistory: [],
}
```

장점:

- 사용자가 첫 거래 후 변화가 명확하다.
- 구현이 단순하다.

단점:

- 메인 대시보드의 보유/관심 요약이 비어 보일 수 있다.

### Option B: Seeded demo portfolio

```ts
portfolio: {
  initialCash: 10_000_000,
  cashBalance: 7_800_000,
  holdings: [
    { symbol: "069500", quantity: 20, averagePrice: 36000 },
    { symbol: "105560", quantity: 10, averagePrice: 79000 }
  ],
  tradeHistory: [...]
}
```

장점:

- 대시보드가 처음부터 차 보인다.
- 매도 시나리오도 바로 시연 가능하다.

단점:

- 첫 매수의 변화가 상대적으로 덜 극적이다.

### Recommendation

v0는 `Option A`를 추천한다. 대신 관심 종목 기본값을 넣어 상단 요약이 비지 않게 한다.

```ts
watchlistSymbols: ["005930", "000660", "069500", "360750"]
```

## 15. Initial Chat Messages

대시보드 진입 시 빈 화면보다 AI가 먼저 안내하는 것이 좋다.

```ts
initialChatMessages = [
  {
    role: "ASSISTANT",
    content: "프로필에 맞춰 추천 종목 8개를 준비했어요. 종목을 클릭하거나 채팅으로 상세 정보를 열 수 있습니다."
  }
]
```

## 16. Demo Command Coverage

mock 데이터는 아래 명령을 자연스럽게 처리할 수 있어야 한다.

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

이를 위해 반드시 포함해야 할 종목:

- 삼성전자
- SK하이닉스
- KODEX 200
- TIGER 미국S&P500
- KB금융

## 17. Example Stock Object

```json
{
  "symbol": "005930",
  "name": "삼성전자",
  "market": "KOSPI",
  "assetType": "STOCK",
  "sector": "반도체",
  "currentPrice": 72000,
  "changeRate": 1.42,
  "volume": 13820000,
  "volumeSpikeScore": 72,
  "marketCap": 430000000000000,
  "per": 18.2,
  "pbr": 1.4,
  "roe": 8.6,
  "dividendYield": 2.1,
  "riskLevel": "MEDIUM",
  "volatilityScore": 48,
  "momentumScore": 74,
  "fundamentalScore": 82,
  "dividendScore": 52,
  "stabilityScore": 78,
  "newsMomentumScore": 76,
  "tags": ["대형주", "반도체", "모멘텀"],
  "news": [
    {
      "title": "반도체 업황 회복 기대가 이어지는 중",
      "summary": "메모리 가격 회복 기대와 AI 서버 수요가 투자 심리에 긍정적으로 작용하고 있습니다.",
      "sentiment": "POSITIVE"
    }
  ],
  "prices": [
    {
      "date": "2026-04-17",
      "close": 69000,
      "volume": 11200000
    }
  ],
  "aiSummary": "삼성전자는 대형 반도체주로 안정성과 업황 회복 모멘텀을 함께 볼 수 있는 종목입니다. 다만 메모리 가격과 환율 변화에 따라 단기 변동성이 생길 수 있습니다.",
  "beginnerSummary": "삼성전자는 한국을 대표하는 반도체·전자 기업입니다. 비교적 익숙한 대형주지만, 반도체 경기가 나빠지면 주가가 흔들릴 수 있습니다."
}
```

## 18. Data Validation Rules

mock data 작성 후 아래 규칙을 검사한다.

- 종목 수는 60개다.
- `symbol`은 중복되지 않는다.
- `name`은 중복되지 않는다.
- 모든 종목은 30개 이상의 `prices`를 가진다.
- 마지막 price close는 `currentPrice`와 같거나 매우 가깝다.
- `changeRate`와 최근 가격 흐름이 크게 모순되지 않는다.
- 모든 score는 0~100이다.
- ETF의 `assetType`은 `ETF`다.
- 모든 종목은 news 3개를 가진다.
- `riskLevel`은 volatility/stability와 대체로 일관된다.

## 19. Implementation Plan for Mock Data

구현 시에는 두 가지 방식 중 하나를 택한다.

### Manual JSON

장점:

- 데이터가 예측 가능하다.
- 디버깅이 쉽다.

단점:

- 30일 가격 데이터를 손으로 쓰기 번거롭다.

### Seeded generator

권장 방식:

```txt
1. base stock definitions를 코드나 JSON으로 작성
2. pattern별 price generator로 30일 prices 생성
3. generated stock array를 앱에서 사용
```

v0에서는 `src/data/stocks.ts`로 시작해도 된다. 하지만 PRD와 기술 설계 기준으로는 최종적으로 `data/stocks.mock.json`을 생성하는 편이 낫다.

## 20. Next Design Task

다음 설계는 `IMPLEMENTATION_PLAN.md`다.

내용:

- Next.js 프로젝트 생성 방식
- 폴더 구조
- 구현 phase
- 각 phase별 완료 조건
- 검증 방법
- 이후 FastAPI/Gemini/Postgres로 확장할 접점
