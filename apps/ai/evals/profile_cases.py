from __future__ import annotations

from dataclasses import dataclass, field
from typing import Any

from app.domain import calculate_recommendations
from app.models import AIStateSnapshot


@dataclass(frozen=True)
class ExpectedAction:
    type: str
    payload: dict[str, Any] = field(default_factory=dict)
    active_panel: str | None = None
    layout_preset: str | None = None


@dataclass(frozen=True)
class EvaluationCase:
    id: str
    profile_id: str
    message: str
    expected: ExpectedAction


def stock(
    symbol: str,
    name: str,
    sector: str,
    *,
    asset_type: str = "STOCK",
    market: str = "KOSPI",
    current_price: int = 72000,
    change_rate: float = 1.0,
    volume_spike_score: int = 60,
    risk_level: str = "MEDIUM",
    volatility_score: int = 50,
    momentum_score: int = 70,
    fundamental_score: int = 72,
    dividend_score: int = 55,
    stability_score: int = 70,
    news_momentum_score: int = 68,
    tags: list[str] | None = None,
) -> dict[str, Any]:
    return {
        "symbol": symbol,
        "name": name,
        "market": market,
        "assetType": asset_type,
        "sector": sector,
        "currentPrice": current_price,
        "changeRate": change_rate,
        "volume": 1_000_000,
        "volumeSpikeScore": volume_spike_score,
        "marketCap": 100_000_000_000,
        "per": 12,
        "pbr": 1.2,
        "roe": 9,
        "dividendYield": 1.5,
        "riskLevel": risk_level,
        "volatilityScore": volatility_score,
        "momentumScore": momentum_score,
        "fundamentalScore": fundamental_score,
        "dividendScore": dividend_score,
        "stabilityScore": stability_score,
        "newsMomentumScore": news_momentum_score,
        "tags": tags or [sector],
    }


STOCKS = [
    stock("005930", "삼성전자", "반도체", change_rate=1.42, tags=["반도체", "대형주"]),
    stock(
        "000660",
        "SK하이닉스",
        "반도체",
        current_price=184000,
        change_rate=2.1,
        volume_spike_score=78,
        risk_level="HIGH",
        volatility_score=78,
        momentum_score=86,
        news_momentum_score=82,
        tags=["반도체", "AI"],
    ),
    stock(
        "035420",
        "NAVER",
        "인터넷",
        current_price=216000,
        change_rate=0.8,
        risk_level="LOW",
        volatility_score=38,
        stability_score=78,
        tags=["인터넷", "플랫폼"],
    ),
    stock(
        "035720",
        "카카오",
        "인터넷",
        current_price=48700,
        change_rate=-2.4,
        risk_level="HIGH",
        volatility_score=80,
        news_momentum_score=76,
        tags=["인터넷", "플랫폼"],
    ),
    stock(
        "005380",
        "현대차",
        "자동차",
        current_price=243000,
        change_rate=-0.6,
        risk_level="MEDIUM",
        fundamental_score=78,
        stability_score=76,
        tags=["자동차", "수출"],
    ),
    stock(
        "105560",
        "KB금융",
        "금융",
        current_price=82400,
        change_rate=0.8,
        risk_level="LOW",
        volatility_score=34,
        fundamental_score=82,
        dividend_score=86,
        stability_score=84,
        tags=["금융", "배당"],
    ),
    stock(
        "069500",
        "KODEX 200",
        "ETF",
        asset_type="ETF",
        current_price=36500,
        change_rate=0.3,
        risk_level="LOW",
        volatility_score=28,
        fundamental_score=70,
        dividend_score=62,
        stability_score=88,
        tags=["ETF", "분산"],
    ),
    stock(
        "360750",
        "TIGER 미국S&P500",
        "ETF",
        asset_type="ETF",
        current_price=19250,
        change_rate=0.5,
        risk_level="LOW",
        volatility_score=30,
        fundamental_score=74,
        dividend_score=58,
        stability_score=86,
        tags=["ETF", "미국", "분산"],
    ),
]


PROFILES: dict[str, dict[str, Any]] = {
    "beginner_safe": {
        "layoutPreset": "BEGINNER_SAFE",
        "profile": {
            "skillLevel": "BEGINNER",
            "riskProfile": "SAFE",
            "investmentHorizon": "LONG",
            "interestedSectors": ["ETF", "금융"],
            "preferredInfoTypes": ["AI_SUMMARY"],
            "uiDensity": "SIMPLE",
            "accessibilityMode": "LARGE_TEXT",
        },
        "recentStockSymbol": "069500",
    },
    "balanced": {
        "layoutPreset": "BALANCED_DASHBOARD",
        "profile": {
            "skillLevel": "INTERMEDIATE",
            "riskProfile": "BALANCED",
            "investmentHorizon": "MID",
            "interestedSectors": ["반도체", "ETF", "금융"],
            "preferredInfoTypes": ["AI_SUMMARY", "CHART", "NEWS"],
            "uiDensity": "NORMAL",
            "accessibilityMode": "DEFAULT",
        },
        "recentStockSymbol": "005930",
    },
    "expert_aggressive": {
        "layoutPreset": "EXPERT_TRADING",
        "profile": {
            "skillLevel": "EXPERT",
            "riskProfile": "AGGRESSIVE",
            "investmentHorizon": "SHORT",
            "interestedSectors": ["반도체", "인터넷"],
            "preferredInfoTypes": ["CHART", "NEWS"],
            "uiDensity": "DETAILED",
            "accessibilityMode": "DEFAULT",
        },
        "recentStockSymbol": "000660",
    },
    "news_momentum": {
        "layoutPreset": "NEWS_MOMENTUM",
        "profile": {
            "skillLevel": "INTERMEDIATE",
            "riskProfile": "AGGRESSIVE",
            "investmentHorizon": "SHORT",
            "interestedSectors": ["인터넷", "반도체"],
            "preferredInfoTypes": ["NEWS", "AI_SUMMARY"],
            "uiDensity": "NORMAL",
            "accessibilityMode": "DEFAULT",
        },
        "recentStockSymbol": "035720",
    },
    "fundamental_long": {
        "layoutPreset": "FUNDAMENTAL_INVESTOR",
        "profile": {
            "skillLevel": "INTERMEDIATE",
            "riskProfile": "SAFE",
            "investmentHorizon": "LONG",
            "interestedSectors": ["금융", "ETF", "배당"],
            "preferredInfoTypes": ["AI_SUMMARY", "CHART"],
            "uiDensity": "NORMAL",
            "accessibilityMode": "DEFAULT",
        },
        "recentStockSymbol": "105560",
    },
    "beginner_growth_young": {
        "layoutPreset": "BEGINNER_GROWTH",
        "profile": {
            "skillLevel": "BEGINNER",
            "riskProfile": "BALANCED",
            "investmentHorizon": "MID",
            "interestedSectors": ["인터넷", "반도체"],
            "preferredInfoTypes": ["AI_SUMMARY", "NEWS"],
            "uiDensity": "SIMPLE",
            "accessibilityMode": "DEFAULT",
        },
        "recentStockSymbol": "035420",
    },
    "retiree_income": {
        "layoutPreset": "BEGINNER_SAFE",
        "profile": {
            "skillLevel": "BEGINNER",
            "riskProfile": "SAFE",
            "investmentHorizon": "LONG",
            "interestedSectors": ["금융", "ETF", "배당"],
            "preferredInfoTypes": ["AI_SUMMARY"],
            "uiDensity": "SIMPLE",
            "accessibilityMode": "LARGE_TEXT",
        },
        "recentStockSymbol": "105560",
    },
    "busy_professional": {
        "layoutPreset": "BALANCED_DASHBOARD",
        "profile": {
            "skillLevel": "INTERMEDIATE",
            "riskProfile": "BALANCED",
            "investmentHorizon": "MID",
            "interestedSectors": ["ETF", "반도체"],
            "preferredInfoTypes": ["AI_SUMMARY", "CHART"],
            "uiDensity": "SIMPLE",
            "accessibilityMode": "DEFAULT",
        },
        "recentStockSymbol": "360750",
    },
    "day_trader": {
        "layoutPreset": "EXPERT_TRADING",
        "profile": {
            "skillLevel": "EXPERT",
            "riskProfile": "AGGRESSIVE",
            "investmentHorizon": "SHORT",
            "interestedSectors": ["반도체", "인터넷"],
            "preferredInfoTypes": ["CHART", "NEWS"],
            "uiDensity": "DETAILED",
            "accessibilityMode": "DEFAULT",
        },
        "recentStockSymbol": "000660",
    },
    "etf_only": {
        "layoutPreset": "BEGINNER_SAFE",
        "profile": {
            "skillLevel": "BEGINNER",
            "riskProfile": "SAFE",
            "investmentHorizon": "LONG",
            "interestedSectors": ["ETF", "미국"],
            "preferredInfoTypes": ["AI_SUMMARY", "CHART"],
            "uiDensity": "SIMPLE",
            "accessibilityMode": "DEFAULT",
        },
        "recentStockSymbol": "360750",
    },
    "tech_focused": {
        "layoutPreset": "NEWS_MOMENTUM",
        "profile": {
            "skillLevel": "INTERMEDIATE",
            "riskProfile": "AGGRESSIVE",
            "investmentHorizon": "MID",
            "interestedSectors": ["반도체", "인터넷", "AI"],
            "preferredInfoTypes": ["NEWS", "CHART"],
            "uiDensity": "NORMAL",
            "accessibilityMode": "DEFAULT",
        },
        "recentStockSymbol": "000660",
    },
    "auto_value": {
        "layoutPreset": "FUNDAMENTAL_INVESTOR",
        "profile": {
            "skillLevel": "INTERMEDIATE",
            "riskProfile": "BALANCED",
            "investmentHorizon": "LONG",
            "interestedSectors": ["자동차", "금융"],
            "preferredInfoTypes": ["AI_SUMMARY", "CHART"],
            "uiDensity": "NORMAL",
            "accessibilityMode": "DEFAULT",
        },
        "recentStockSymbol": "005380",
    },
    "platform_swing": {
        "layoutPreset": "EXPERT_TRADING",
        "profile": {
            "skillLevel": "EXPERT",
            "riskProfile": "AGGRESSIVE",
            "investmentHorizon": "SHORT",
            "interestedSectors": ["인터넷", "플랫폼"],
            "preferredInfoTypes": ["NEWS", "CHART"],
            "uiDensity": "DETAILED",
            "accessibilityMode": "DEFAULT",
        },
        "recentStockSymbol": "035720",
    },
    "high_contrast_safe": {
        "layoutPreset": "BEGINNER_SAFE",
        "profile": {
            "skillLevel": "BEGINNER",
            "riskProfile": "SAFE",
            "investmentHorizon": "LONG",
            "interestedSectors": ["ETF", "금융"],
            "preferredInfoTypes": ["AI_SUMMARY"],
            "uiDensity": "SIMPLE",
            "accessibilityMode": "HIGH_CONTRAST",
        },
        "recentStockSymbol": "069500",
    },
    "dividend_hunter": {
        "layoutPreset": "FUNDAMENTAL_INVESTOR",
        "profile": {
            "skillLevel": "INTERMEDIATE",
            "riskProfile": "SAFE",
            "investmentHorizon": "LONG",
            "interestedSectors": ["금융", "배당"],
            "preferredInfoTypes": ["AI_SUMMARY", "CHART"],
            "uiDensity": "NORMAL",
            "accessibilityMode": "DEFAULT",
        },
        "recentStockSymbol": "105560",
    },
    "global_indexer": {
        "layoutPreset": "BEGINNER_SAFE",
        "profile": {
            "skillLevel": "BEGINNER",
            "riskProfile": "BALANCED",
            "investmentHorizon": "LONG",
            "interestedSectors": ["ETF", "미국"],
            "preferredInfoTypes": ["AI_SUMMARY"],
            "uiDensity": "SIMPLE",
            "accessibilityMode": "DEFAULT",
        },
        "recentStockSymbol": "360750",
    },
    "contrarian_balanced": {
        "layoutPreset": "BALANCED_DASHBOARD",
        "profile": {
            "skillLevel": "INTERMEDIATE",
            "riskProfile": "BALANCED",
            "investmentHorizon": "MID",
            "interestedSectors": ["자동차", "인터넷"],
            "preferredInfoTypes": ["AI_SUMMARY", "NEWS"],
            "uiDensity": "NORMAL",
            "accessibilityMode": "DEFAULT",
        },
        "recentStockSymbol": "005380",
    },
    "news_beginner": {
        "layoutPreset": "NEWS_MOMENTUM",
        "profile": {
            "skillLevel": "BEGINNER",
            "riskProfile": "BALANCED",
            "investmentHorizon": "SHORT",
            "interestedSectors": ["인터넷", "반도체"],
            "preferredInfoTypes": ["NEWS", "AI_SUMMARY"],
            "uiDensity": "SIMPLE",
            "accessibilityMode": "DEFAULT",
        },
        "recentStockSymbol": "035720",
    },
    "ai_semiconductor": {
        "layoutPreset": "EXPERT_TRADING",
        "profile": {
            "skillLevel": "EXPERT",
            "riskProfile": "AGGRESSIVE",
            "investmentHorizon": "SHORT",
            "interestedSectors": ["반도체", "AI"],
            "preferredInfoTypes": ["CHART", "NEWS"],
            "uiDensity": "DETAILED",
            "accessibilityMode": "DEFAULT",
        },
        "recentStockSymbol": "000660",
    },
    "conservative_intermediate": {
        "layoutPreset": "BALANCED_DASHBOARD",
        "profile": {
            "skillLevel": "INTERMEDIATE",
            "riskProfile": "SAFE",
            "investmentHorizon": "MID",
            "interestedSectors": ["ETF", "금융"],
            "preferredInfoTypes": ["AI_SUMMARY", "CHART"],
            "uiDensity": "NORMAL",
            "accessibilityMode": "DEFAULT",
        },
        "recentStockSymbol": "069500",
    },
}


def snapshot_for(profile_id: str) -> AIStateSnapshot:
    config = PROFILES[profile_id]
    draft = {
        "layoutPreset": config["layoutPreset"],
        "profile": config["profile"],
        "stocks": STOCKS,
        "recommendations": [],
        "excludedRecommendationSymbols": [],
        "portfolio": {
            "initialCash": 10_000_000,
            "cashBalance": 9_200_000,
            "holdings": [
                {"symbol": "005930", "quantity": 3, "averagePrice": 70000},
                {"symbol": "105560", "quantity": 2, "averagePrice": 80000},
            ],
            "tradeHistory": [],
        },
        "watchlistSymbols": ["005930", "000660", "035420", "069500", "360750"],
        "recentStockSymbol": config["recentStockSymbol"],
    }
    snapshot = AIStateSnapshot.model_validate(draft)
    recommendations = calculate_recommendations(snapshot)
    return snapshot.model_copy(update={"recommendations": recommendations})


def common_cases(profile_id: str) -> list[EvaluationCase]:
    recent_symbol = PROFILES[profile_id]["recentStockSymbol"]
    return [
        EvaluationCase(
            id=f"{profile_id}:stock-detail",
            profile_id=profile_id,
            message="삼성전자 상세 정보 보여줘",
            expected=ExpectedAction("OPEN_STOCK_DETAIL", {"symbol": "005930"}, active_panel="stockDetail"),
        ),
        EvaluationCase(
            id=f"{profile_id}:buy-ticket",
            profile_id=profile_id,
            message="삼성전자 5주 사고 싶어",
            expected=ExpectedAction(
                "OPEN_TRADE_TICKET",
                {"symbol": "005930", "side": "BUY", "quantity": 5},
                active_panel="tradeTicket",
            ),
        ),
        EvaluationCase(
            id=f"{profile_id}:sell-ticket",
            profile_id=profile_id,
            message="KB금융 2주 매도하고 싶어",
            expected=ExpectedAction(
                "OPEN_TRADE_TICKET",
                {"symbol": "105560", "side": "SELL", "quantity": 2},
                active_panel="tradeTicket",
            ),
        ),
        EvaluationCase(
            id=f"{profile_id}:risk-explicit",
            profile_id=profile_id,
            message="SK하이닉스 위험해?",
            expected=ExpectedAction("OPEN_RISK_PANEL", {"symbol": "000660"}, active_panel="risk"),
        ),
        EvaluationCase(
            id=f"{profile_id}:risk-recent",
            profile_id=profile_id,
            message="이 종목 리스크 보여줘",
            expected=ExpectedAction("OPEN_RISK_PANEL", {"symbol": recent_symbol}, active_panel="risk"),
        ),
        EvaluationCase(
            id=f"{profile_id}:portfolio",
            profile_id=profile_id,
            message="내 포트폴리오 보여줘",
            expected=ExpectedAction("SET_ACTIVE_TAB", {"tab": "PORTFOLIO"}, active_panel="portfolio"),
        ),
        EvaluationCase(
            id=f"{profile_id}:watchlist-show",
            profile_id=profile_id,
            message="관심 종목 보여줘",
            expected=ExpectedAction("SET_ACTIVE_TAB", {"tab": "WATCHLIST"}, active_panel="watchlist"),
        ),
        EvaluationCase(
            id=f"{profile_id}:watchlist-add",
            profile_id=profile_id,
            message="현대차 관심 종목에 넣어줘",
            expected=ExpectedAction("ADD_TO_WATCHLIST", {"symbol": "005380"}),
        ),
        EvaluationCase(
            id=f"{profile_id}:watchlist-remove",
            profile_id=profile_id,
            message="NAVER 관심 종목 해제해줘",
            expected=ExpectedAction("REMOVE_FROM_WATCHLIST", {"symbol": "035420"}),
        ),
        EvaluationCase(
            id=f"{profile_id}:compare",
            profile_id=profile_id,
            message="삼성전자랑 SK하이닉스 비교해줘",
            expected=ExpectedAction(
                "OPEN_COMPARISON_PANEL",
                {"symbols": ["005930", "000660"]},
                active_panel="comparison",
            ),
        ),
        EvaluationCase(
            id=f"{profile_id}:market-gainers",
            profile_id=profile_id,
            message="급등 종목 랭킹 보여줘",
            expected=ExpectedAction("SHOW_MARKET_RANKING", {"rankingType": "GAINERS"}, active_panel="marketRanking"),
        ),
        EvaluationCase(
            id=f"{profile_id}:market-losers",
            profile_id=profile_id,
            message="급락 종목 알려줘",
            expected=ExpectedAction("SHOW_MARKET_RANKING", {"rankingType": "LOSERS"}, active_panel="marketRanking"),
        ),
        EvaluationCase(
            id=f"{profile_id}:market-volume",
            profile_id=profile_id,
            message="거래량 급증 랭킹 보여줘",
            expected=ExpectedAction("SHOW_MARKET_RANKING", {"rankingType": "VOLUME"}, active_panel="marketRanking"),
        ),
        EvaluationCase(
            id=f"{profile_id}:market-etf",
            profile_id=profile_id,
            message="ETF 랭킹 보여줘",
            expected=ExpectedAction("SHOW_MARKET_RANKING", {"rankingType": "ETF"}, active_panel="marketRanking"),
        ),
        EvaluationCase(
            id=f"{profile_id}:recommend-refresh",
            profile_id=profile_id,
            message="추천 다시 해줘",
            expected=ExpectedAction("UPDATE_RECOMMENDATIONS"),
        ),
        EvaluationCase(
            id=f"{profile_id}:recommend-exclude",
            profile_id=profile_id,
            message="삼성전자는 추천에서 제외하고 다시 추천해줘",
            expected=ExpectedAction("UPDATE_RECOMMENDATIONS", {"excludedSymbols": ["005930"]}),
        ),
        EvaluationCase(
            id=f"{profile_id}:layout-beginner",
            profile_id=profile_id,
            message="초보자 화면으로 바꿔줘",
            expected=ExpectedAction(
                "APPLY_VIEW_MODE",
                {"scope": "GLOBAL", "mode": {"skillMode": "BEGINNER"}},
            ),
        ),
        EvaluationCase(
            id=f"{profile_id}:layout-expert",
            profile_id=profile_id,
            message="전문가 화면으로 바꿔줘",
            expected=ExpectedAction(
                "APPLY_VIEW_MODE",
                {"scope": "GLOBAL", "mode": {"skillMode": "EXPERT"}},
            ),
        ),
        EvaluationCase(
            id=f"{profile_id}:layout-news",
            profile_id=profile_id,
            message="시장 탭은 정보를 자세히 보여줘",
            expected=ExpectedAction(
                "APPLY_VIEW_MODE",
                {"scope": "MARKET", "mode": {"density": "HIGH"}},
            ),
        ),
        EvaluationCase(
            id=f"{profile_id}:layout-fundamental",
            profile_id=profile_id,
            message="전체를 안정형 화면으로 바꿔줘",
            expected=ExpectedAction(
                "APPLY_VIEW_MODE",
                {"scope": "GLOBAL", "mode": {"riskMode": "SAFE"}},
            ),
        ),
        EvaluationCase(
            id=f"{profile_id}:ui-personalization",
            profile_id=profile_id,
            message="전체를 초보자 화면으로 바꿔줘",
            expected=ExpectedAction(
                "APPLY_VIEW_MODE",
                {"scope": "GLOBAL", "mode": {"skillMode": "BEGINNER"}},
            ),
        ),
        EvaluationCase(
            id=f"{profile_id}:stock-detail-composition-beginner",
            profile_id=profile_id,
            message="포트폴리오는 초보자 컴포넌트처럼 보여줘",
            expected=ExpectedAction(
                "APPLY_VIEW_MODE",
                {"scope": "PORTFOLIO", "mode": {"skillMode": "BEGINNER"}},
            ),
        ),
        EvaluationCase(
            id=f"{profile_id}:dashboard-recommendations-up",
            profile_id=profile_id,
            message="추천 탭 보여줘",
            expected=ExpectedAction("SET_ACTIVE_TAB", {"tab": "RECOMMENDATIONS"}),
        ),
        EvaluationCase(
            id=f"{profile_id}:dashboard-market-hide",
            profile_id=profile_id,
            message="시장 탭은 정보량을 조금만 보여줘",
            expected=ExpectedAction(
                "APPLY_VIEW_MODE",
                {"scope": "MARKET", "mode": {"density": "LOW"}},
            ),
        ),
        EvaluationCase(
            id=f"{profile_id}:background-dark",
            profile_id=profile_id,
            message="배경을 어둡게 바꿔줘",
            expected=ExpectedAction(
                "SET_APP_THEME",
                {"themeId": "FOCUS_DARK"},
            ),
        ),
        EvaluationCase(
            id=f"{profile_id}:card-elevated",
            profile_id=profile_id,
            message="글자를 크게 해줘",
            expected=ExpectedAction("SET_APP_FONT_SCALE", {"fontScale": "LARGE"}),
        ),
        EvaluationCase(
            id=f"{profile_id}:recommendation-emphasis",
            profile_id=profile_id,
            message="추천 탭은 정보를 자세히 보여줘",
            expected=ExpectedAction(
                "APPLY_VIEW_MODE",
                {"scope": "RECOMMENDATIONS", "mode": {"density": "HIGH"}},
            ),
        ),
        EvaluationCase(
            id=f"{profile_id}:ambiguous-slot-composition",
            profile_id=profile_id,
            message="뉴스를 위로 올려줘",
            expected=ExpectedAction("CLARIFY"),
        ),
        EvaluationCase(
            id=f"{profile_id}:multi-detail-trade",
            profile_id=profile_id,
            message="삼성전자 상세 보여주고 5주 매수창도 열어줘",
            expected=ExpectedAction("CLARIFY"),
        ),
        EvaluationCase(
            id=f"{profile_id}:multi-layout-portfolio",
            profile_id=profile_id,
            message="전문가 화면으로 바꾸고 내 포트폴리오도 보여줘",
            expected=ExpectedAction("CLARIFY"),
        ),
        EvaluationCase(
            id=f"{profile_id}:multi-recommend-market",
            profile_id=profile_id,
            message="추천 다시 하고 급등 종목 랭킹도 보여줘",
            expected=ExpectedAction("CLARIFY"),
        ),
    ]


def profile_specific_cases() -> list[EvaluationCase]:
    return [
        EvaluationCase(
            id="beginner_safe:etf-detail",
            profile_id="beginner_safe",
            message="KODEX 200 쉽게 설명해줘",
            expected=ExpectedAction("OPEN_STOCK_DETAIL", {"symbol": "069500"}, active_panel="stockDetail"),
        ),
        EvaluationCase(
            id="expert_aggressive:semiconductor-trade",
            profile_id="expert_aggressive",
            message="SK하이닉스 10주 매수창 열어줘",
            expected=ExpectedAction(
                "OPEN_TRADE_TICKET",
                {"symbol": "000660", "side": "BUY", "quantity": 10},
                active_panel="tradeTicket",
            ),
        ),
        EvaluationCase(
            id="news_momentum:platform-risk",
            profile_id="news_momentum",
            message="카카오 리스크 체크해줘",
            expected=ExpectedAction("OPEN_RISK_PANEL", {"symbol": "035720"}, active_panel="risk"),
        ),
        EvaluationCase(
            id="fundamental_long:dividend-detail",
            profile_id="fundamental_long",
            message="KB금융 정보 열어줘",
            expected=ExpectedAction("OPEN_STOCK_DETAIL", {"symbol": "105560"}, active_panel="stockDetail"),
        ),
        EvaluationCase(
            id="high_contrast_safe:ui-high-contrast",
            profile_id="high_contrast_safe",
            message="배경을 어둡게 해줘",
            expected=ExpectedAction("SET_APP_THEME", {"themeId": "FOCUS_DARK"}),
        ),
    ]


EVALUATION_CASES = [
    case
    for profile_id in PROFILES
    for case in common_cases(profile_id)
] + profile_specific_cases()
