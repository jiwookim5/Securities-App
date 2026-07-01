import asyncio

from app.graph import chat_graph
from app.models import AIStateSnapshot


def stock(symbol: str, name: str, change_rate: float = 1.0, risk: str = "MEDIUM") -> dict:
    return {
        "symbol": symbol,
        "name": name,
        "market": "KOSPI",
        "assetType": "STOCK",
        "sector": "반도체",
        "currentPrice": 72000,
        "changeRate": change_rate,
        "volume": 1000000,
        "volumeSpikeScore": 60,
        "marketCap": 100000000,
        "per": 12,
        "pbr": 1.2,
        "roe": 9,
        "dividendYield": 1.5,
        "riskLevel": risk,
        "volatilityScore": 50,
        "momentumScore": 70,
        "fundamentalScore": 72,
        "dividendScore": 55,
        "stabilityScore": 70,
        "newsMomentumScore": 68,
        "tags": ["반도체"],
    }


def snapshot() -> AIStateSnapshot:
    return AIStateSnapshot.model_validate(
        {
            "layoutPreset": "BALANCED_DASHBOARD",
            "profile": {
                "skillLevel": "INTERMEDIATE",
                "riskProfile": "BALANCED",
                "investmentHorizon": "MID",
                "interestedSectors": ["반도체", "ETF"],
                "preferredInfoTypes": ["AI_SUMMARY"],
                "uiDensity": "NORMAL",
                "accessibilityMode": "DEFAULT",
            },
            "stocks": [
                stock("005930", "삼성전자"),
                stock("000660", "SK하이닉스", 2.1),
                stock("035420", "NAVER", 0.8, "LOW"),
            ],
            "recommendations": [
                {
                    "rank": 1,
                    "symbol": "005930",
                    "fitScore": 84,
                    "riskLevel": "MEDIUM",
                    "reason": "demo",
                    "profileFitReason": "demo",
                    "keyRisks": [],
                }
            ],
            "excludedRecommendationSymbols": [],
            "portfolio": {
                "initialCash": 10000000,
                "cashBalance": 10000000,
                "holdings": [],
                "tradeHistory": [],
            },
            "watchlistSymbols": ["005930"],
            "recentStockSymbol": "005930",
        }
    )


def test_trade_message_opens_trade_ticket() -> None:
    result = asyncio.run(
        chat_graph.ainvoke(
            {
                "message": "삼성전자 5주 사고 싶어",
                "snapshot": snapshot(),
                "trace": [],
            }
        )
    )

    assert result["actions"][0].type == "OPEN_TRADE_TICKET"
    assert result["actions"][0].payload["symbol"] == "005930"
    assert result["actions"][0].payload["quantity"] == 5
    assert result["latest_context"].activePanel == "tradeTicket"


def test_view_mode_message_routes_to_view_mode_worker() -> None:
    result = asyncio.run(
        chat_graph.ainvoke(
            {
                "message": "전문가 화면으로 바꿔줘",
                "snapshot": snapshot(),
                "trace": [],
            }
        )
    )

    assert result["actions"][0].type == "APPLY_VIEW_MODE"
    assert result["actions"][0].payload["scope"] == "GLOBAL"
    assert result["actions"][0].payload["mode"]["skillMode"] == "EXPERT"


def test_nested_tab_navigation_sets_main_and_sub_tab() -> None:
    result = asyncio.run(
        chat_graph.ainvoke(
            {
                "message": "추천 근거 탭 보여줘",
                "snapshot": snapshot(),
                "trace": [],
            }
        )
    )

    assert [item.type for item in result["actions"]] == ["SET_ACTIVE_TAB", "SET_ACTIVE_SUB_TAB"]
    assert result["actions"][0].payload["tab"] == "RECOMMENDATIONS"
    assert result["actions"][1].payload == {
        "tab": "RECOMMENDATIONS",
        "subTab": "RECOMMENDATIONS.RATIONALE",
    }


def test_dynamic_ui_tokens_are_routed() -> None:
    background = asyncio.run(
        chat_graph.ainvoke(
            {
                "message": "배경을 어둡게 바꿔줘",
                "snapshot": snapshot(),
                "trace": [],
            }
        )
    )
    assert background["actions"][0].type == "SET_APP_THEME"
    assert background["actions"][0].payload["themeId"] == "FOCUS_DARK"

    font = asyncio.run(
        chat_graph.ainvoke(
            {
                "message": "글자를 크게 해줘",
                "snapshot": snapshot(),
                "trace": [],
            }
        )
    )
    assert font["actions"][0].type == "SET_APP_FONT_SCALE"
    assert font["actions"][0].payload["fontScale"] == "LARGE"

    section_mode = asyncio.run(
        chat_graph.ainvoke(
            {
                "message": "추천 탭은 정보를 자세히 보여줘",
                "snapshot": snapshot(),
                "trace": [],
            }
        )
    )
    assert section_mode["actions"][0].type == "APPLY_VIEW_MODE"
    assert section_mode["actions"][0].payload["scope"] == "RECOMMENDATIONS"
    assert section_mode["actions"][0].payload["mode"]["density"] == "HIGH"
