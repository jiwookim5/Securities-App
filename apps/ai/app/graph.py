from __future__ import annotations

import operator
from typing import Literal

from langgraph.graph import END, START, StateGraph
from typing_extensions import Annotated, TypedDict

from app.domain import (
    build_component_composition,
    build_dashboard_personalization,
    build_ui_personalization,
    calculate_recommendations,
    find_stock_by_symbol,
    find_stock_by_text,
    infer_router_decision,
    resolve_ui_scope,
)
from app.llm import get_gemini_router
from app.models import (
    AIStateSnapshot,
    AISessionContext,
    RouteName,
    RouterDecision,
    UIAction,
)


class GraphState(TypedDict, total=False):
    message: str
    snapshot: AIStateSnapshot
    decision: RouterDecision
    actions: list[UIAction]
    assistant_message: str
    latest_context: AISessionContext
    trace: Annotated[list[str], operator.add]


def action(action_type: str, payload: dict | None = None) -> UIAction:
    return UIAction(type=action_type, payload=payload or {})


def stock_name(snapshot: AIStateSnapshot, symbol: str | None) -> str:
    stock = find_stock_by_symbol(snapshot, symbol)
    return stock.name if stock else symbol or "선택한 종목"


async def router_node(state: GraphState) -> GraphState:
    deterministic_decision = infer_router_decision(state["message"], state["snapshot"])
    if deterministic_decision.route != "fallback_worker":
        return {
            "decision": deterministic_decision,
            "trace": [f"router:deterministic_guard:{deterministic_decision.reason}:{deterministic_decision.route}"],
        }

    router = get_gemini_router()
    decision = await router.decide(state["message"], state["snapshot"])
    return {
        "decision": decision,
        "trace": [f"router:{decision.reason}:{decision.route}"],
    }


def route_after_router(state: GraphState) -> RouteName:
    return state["decision"].route


def route_after_scope_resolver(state: GraphState) -> RouteName:
    return state["decision"].route


def layout_worker(state: GraphState) -> GraphState:
    decision = state["decision"]
    preset = decision.layoutPreset or state["snapshot"].layoutPreset
    return {
        "actions": [action("SET_LAYOUT_PRESET", {"preset": preset})],
        "assistant_message": "요청한 화면 모드로 전환했어요.",
        "trace": [f"worker:layout:{preset}"],
    }


def personalization_worker(state: GraphState) -> GraphState:
    personalization = state["decision"].uiPersonalization or build_ui_personalization(
        state["snapshot"],
        state["message"],
    )
    return {
        "actions": [action("APPLY_UI_PERSONALIZATION", personalization.model_dump(exclude_none=True))],
        "assistant_message": "사용자 성향에 맞춰 대시보드 배치와 표시 밀도를 조정했어요.",
        "trace": [f"worker:personalization:{personalization.density}:{personalization.accentTone}"],
    }


def scope_resolver_worker(state: GraphState) -> GraphState:
    decision = state["decision"]
    scope_decision = decision.scopeDecision or resolve_ui_scope(state["message"], state["snapshot"])

    if scope_decision.requiresClarification:
        return {
            "decision": decision.model_copy(
                update={
                    "route": "clarify_worker",
                    "scopeDecision": scope_decision,
                    "clarificationOptions": [
                        "종목 상세 팝업 내부 수정",
                        "대시보드 전체 화면 수정",
                    ],
                    "reason": f"scope_clarify:{scope_decision.reason}",
                }
            ),
            "trace": [f"scope_resolver:clarify:{scope_decision.reason}"],
        }

    if scope_decision.scope in ("GLOBAL_DASHBOARD", "DASHBOARD_SECTION"):
        personalization = build_dashboard_personalization(
            state["snapshot"],
            scope_decision,
            state["message"],
        )
        return {
            "decision": decision.model_copy(
                update={
                    "route": "personalization_worker",
                    "scopeDecision": scope_decision,
                    "uiPersonalization": personalization,
                    "reason": f"dashboard_scope_resolved:{scope_decision.reason}",
                }
            ),
            "trace": [f"scope_resolver:dashboard:{scope_decision.dashboardSection or 'GLOBAL'}:{scope_decision.operation}"],
        }

    composition = build_component_composition(
        state["snapshot"],
        scope_decision,
        state["message"],
    )
    return {
        "decision": decision.model_copy(
            update={
                "route": "composition_worker",
                "scopeDecision": scope_decision,
                "componentComposition": composition,
                "reason": f"scope_resolved:{scope_decision.reason}",
            }
        ),
        "trace": [f"scope_resolver:{scope_decision.scope}:{scope_decision.operation}"],
    }


def composition_worker(state: GraphState) -> GraphState:
    decision = state["decision"]
    scope_decision = decision.scopeDecision or resolve_ui_scope(state["message"], state["snapshot"])
    composition = decision.componentComposition or build_component_composition(
        state["snapshot"],
        scope_decision,
        state["message"],
    )
    return {
        "actions": [action("APPLY_COMPONENT_COMPOSITION", composition.model_dump(exclude_none=True))],
        "assistant_message": "요청한 범위를 확인해서 종목 상세 팝업 구성을 조정했어요.",
        "trace": [f"worker:composition:{composition.surface}:{composition.copyMode}:{composition.density}"],
    }


def navigation_worker(state: GraphState) -> GraphState:
    decision = state["decision"]
    tab = decision.activeTab or "ASSET_SUMMARY"
    sub_tab = decision.activeSubTab
    labels = {
        "ASSET_SUMMARY": "자산 현황",
        "PORTFOLIO": "포트폴리오",
        "RECOMMENDATIONS": "추천",
        "WATCHLIST": "관심",
        "MARKET": "시장",
    }
    sub_labels = {
        "ASSET_SUMMARY.SUMMARY": "자산 요약",
        "ASSET_SUMMARY.ALLOCATION": "자산 배분",
        "ASSET_SUMMARY.PERFORMANCE": "자산 성과",
        "PORTFOLIO.HOLDINGS": "포트폴리오 보유",
        "PORTFOLIO.TRADES": "포트폴리오 체결",
        "PORTFOLIO.DIAGNOSIS": "포트폴리오 진단",
        "RECOMMENDATIONS.PICKS": "추천 종목",
        "RECOMMENDATIONS.RATIONALE": "추천 근거",
        "RECOMMENDATIONS.EXCLUDED": "추천 제외",
        "WATCHLIST.LIST": "관심 목록",
        "WATCHLIST.SIGNALS": "관심 신호",
        "WATCHLIST.NOTES": "관심 메모",
        "MARKET.STOCKS": "시장 주식",
        "MARKET.ETF": "시장 ETF",
        "MARKET.BONDS": "시장 채권",
        "MARKET.RANKING": "시장 랭킹",
    }
    actions = [action("SET_ACTIVE_TAB", {"tab": tab})]
    if sub_tab:
        actions.append(action("SET_ACTIVE_SUB_TAB", {"tab": tab, "subTab": sub_tab}))
    return {
        "actions": actions,
        "assistant_message": f"{sub_labels.get(sub_tab, labels.get(tab, tab))} 화면으로 이동했어요.",
        "trace": [f"worker:navigation:{tab}:{sub_tab or 'default'}"],
    }


def view_mode_worker(state: GraphState) -> GraphState:
    decision = state["decision"]
    scope = decision.viewScope or "GLOBAL"
    mode = decision.viewMode.model_dump(exclude_none=True) if decision.viewMode else {}
    return {
        "actions": [action("APPLY_VIEW_MODE", {"scope": scope, "mode": mode})],
        "assistant_message": "요청한 보기 모드를 적용했어요.",
        "trace": [f"worker:view_mode:{scope}:{','.join(mode.keys()) or 'none'}"],
    }


def theme_worker(state: GraphState) -> GraphState:
    theme_id = state["decision"].themeId or "CALM_BLUE"
    return {
        "actions": [action("SET_APP_THEME", {"themeId": theme_id})],
        "assistant_message": "전체 배경 테마를 바꿨어요.",
        "trace": [f"worker:theme:{theme_id}"],
    }


def font_worker(state: GraphState) -> GraphState:
    font_scale = state["decision"].fontScale or "NORMAL"
    return {
        "actions": [action("SET_APP_FONT_SCALE", {"fontScale": font_scale})],
        "assistant_message": "전체 글자 크기를 바꿨어요.",
        "trace": [f"worker:font:{font_scale}"],
    }


def recommendation_worker(state: GraphState) -> GraphState:
    snapshot = state["snapshot"]
    message = state["message"]
    decision = state["decision"]
    excluded = list(snapshot.excludedRecommendationSymbols)

    if "1위" in message and ("제외" in message or "빼" in message):
        first_symbol = snapshot.recommendations[0].symbol if snapshot.recommendations else None
        if first_symbol and first_symbol not in excluded:
            excluded.append(first_symbol)
    elif decision.symbol and ("제외" in message or "빼" in message):
        if decision.symbol not in excluded:
            excluded.append(decision.symbol)

    recommendations = calculate_recommendations(snapshot, excluded)
    payload = {
        "recommendations": [recommendation.model_dump() for recommendation in recommendations],
        "excludedSymbols": excluded,
    }
    top_name = stock_name(snapshot, recommendations[0].symbol if recommendations else None)
    return {
        "actions": [action("UPDATE_RECOMMENDATIONS", payload)],
        "assistant_message": f"프로필과 제외 목록을 기준으로 추천을 다시 계산했어요. 현재 1위는 {top_name}입니다.",
        "trace": ["worker:recommendation"],
    }


def comparison_worker(state: GraphState) -> GraphState:
    snapshot = state["snapshot"]
    symbols = state["decision"].symbols
    if len(symbols) < 2:
        symbols = [recommendation.symbol for recommendation in snapshot.recommendations[:2]]
    if len(symbols) < 2:
        return ask("비교할 종목을 두 개 이상 알려주세요.", "worker:comparison:clarify")
    return {
        "actions": [action("OPEN_COMPARISON_PANEL", {"symbols": symbols[:3]})],
        "assistant_message": "선택한 종목들을 비교 팝업으로 열었어요.",
        "trace": [f"worker:comparison:{','.join(symbols[:3])}"],
    }


def watchlist_worker(state: GraphState) -> GraphState:
    decision = state["decision"]
    snapshot = state["snapshot"]
    if decision.watchlistAction == "SHOW" or not decision.symbol:
        if not decision.symbol:
            return {
                "actions": [action("SHOW_WATCHLIST")],
                "assistant_message": "관심 종목 팝업을 열었어요.",
                "trace": ["worker:watchlist:show"],
            }
        return ask("어떤 종목을 관심 종목으로 조작할까요?", "worker:watchlist:clarify")

    if decision.watchlistAction == "REMOVE":
        return {
            "actions": [action("REMOVE_FROM_WATCHLIST", {"symbol": decision.symbol})],
            "assistant_message": f"{stock_name(snapshot, decision.symbol)}을 관심 종목에서 해제했어요.",
            "trace": [f"worker:watchlist:remove:{decision.symbol}"],
        }

    return {
        "actions": [action("ADD_TO_WATCHLIST", {"symbol": decision.symbol})],
        "assistant_message": f"{stock_name(snapshot, decision.symbol)}을 관심 종목에 추가했어요.",
        "trace": [f"worker:watchlist:add:{decision.symbol}"],
    }


def portfolio_worker(state: GraphState) -> GraphState:
    return {
        "actions": [action("SHOW_PORTFOLIO")],
        "assistant_message": "가상 포트폴리오 팝업을 열었어요.",
        "trace": ["worker:portfolio"],
    }


def market_worker(state: GraphState) -> GraphState:
    ranking_type = state["decision"].rankingType
    payload = {"rankingType": ranking_type} if ranking_type else {}
    return {
        "actions": [action("SHOW_MARKET_RANKING", payload)],
        "assistant_message": "시장 시그널 랭킹을 팝업으로 열었어요.",
        "trace": [f"worker:market:{ranking_type or 'ALL'}"],
    }


def risk_worker(state: GraphState) -> GraphState:
    symbol = state["decision"].symbol or state["snapshot"].recentStockSymbol
    if not symbol:
        return ask("리스크를 확인할 종목명을 알려주세요.", "worker:risk:clarify")
    return {
        "actions": [action("OPEN_RISK_PANEL", {"symbol": symbol})],
        "assistant_message": f"{stock_name(state['snapshot'], symbol)} 리스크 팝업을 열었어요.",
        "trace": [f"worker:risk:{symbol}"],
    }


def trade_worker(state: GraphState) -> GraphState:
    decision = state["decision"]
    snapshot = state["snapshot"]
    symbol = decision.symbol
    if not symbol:
        guessed_stock = find_stock_by_text(snapshot, state["message"])
        symbol = guessed_stock.symbol if guessed_stock else None
    if not symbol and "추천" in state["message"] and snapshot.recommendations:
        symbol = snapshot.recommendations[0].symbol
    if not symbol:
        return ask("가상 주문창을 열 종목명을 알려주세요.", "worker:trade:clarify")

    side = decision.tradeSide or "BUY"
    return {
        "actions": [
            action(
                "OPEN_TRADE_TICKET",
                {
                    "symbol": symbol,
                    "side": side,
                    "quantity": decision.quantity,
                    "priceType": "CURRENT_PRICE",
                },
            )
        ],
        "assistant_message": f"{stock_name(snapshot, symbol)} 현재가 기준 {'매수' if side == 'BUY' else '매도'}창을 열었어요. 체결은 버튼을 직접 눌러야 합니다.",
        "trace": [f"worker:trade:{symbol}:{side}"],
    }


def stock_detail_worker(state: GraphState) -> GraphState:
    symbol = state["decision"].symbol
    if not symbol:
        return ask("상세 정보를 볼 종목명을 알려주세요.", "worker:stock_detail:clarify")
    return {
        "actions": [action("OPEN_STOCK_DETAIL", {"symbol": symbol})],
        "assistant_message": f"{stock_name(state['snapshot'], symbol)} 상세 팝업을 열었어요.",
        "trace": [f"worker:stock_detail:{symbol}"],
    }


def clarify_worker(state: GraphState) -> GraphState:
    options = state["decision"].clarificationOptions
    option_text = ", ".join(options) if options else "원하는 작업"
    return {
        "actions": [],
        "assistant_message": f"요청이 여러 작업으로 보여요. 한 번에 하나만 처리할게요. 이 중 하나만 골라 다시 말해주세요: {option_text}.",
        "trace": [f"worker:clarify:{'|'.join(options)}"],
    }


def fallback_worker(state: GraphState) -> GraphState:
    return {
        "actions": [],
        "assistant_message": "지금 데모에서는 종목 상세, 가상 주문창, 추천 다시, 시장 랭킹, 관심 종목, 화면 전환을 도와줄 수 있어요.",
        "trace": ["worker:fallback"],
    }


def ask(question: str, trace: str) -> GraphState:
    return {
        "actions": [],
        "assistant_message": question,
        "trace": [trace],
    }


def finalize_node(state: GraphState) -> GraphState:
    snapshot = state["snapshot"]
    actions = state.get("actions", [])
    current_layout = snapshot.layoutPreset
    recent_stock_symbol = snapshot.recentStockSymbol
    active_panel: (
        Literal[
            "stockDetail",
            "tradeTicket",
            "comparison",
            "risk",
            "portfolio",
            "watchlist",
            "marketRanking",
        ]
        | None
    ) = None
    recommendation_symbols = [recommendation.symbol for recommendation in snapshot.recommendations]
    excluded_symbols = list(snapshot.excludedRecommendationSymbols)

    for ui_action in actions:
        payload = ui_action.payload
        if ui_action.type == "SET_LAYOUT_PRESET":
            current_layout = payload.get("preset", current_layout)
        elif ui_action.type == "SET_ACTIVE_TAB":
            tab = payload.get("tab")
            if tab == "PORTFOLIO":
                active_panel = "portfolio"
            elif tab == "WATCHLIST":
                active_panel = "watchlist"
        elif ui_action.type == "OPEN_STOCK_DETAIL":
            recent_stock_symbol = payload.get("symbol", recent_stock_symbol)
            active_panel = "stockDetail"
        elif ui_action.type == "OPEN_TRADE_TICKET":
            recent_stock_symbol = payload.get("symbol", recent_stock_symbol)
            active_panel = "tradeTicket"
        elif ui_action.type == "OPEN_COMPARISON_PANEL":
            symbols = payload.get("symbols") or []
            recent_stock_symbol = symbols[0] if symbols else recent_stock_symbol
            active_panel = "comparison"
        elif ui_action.type == "OPEN_RISK_PANEL":
            recent_stock_symbol = payload.get("symbol", recent_stock_symbol)
            active_panel = "risk"
        elif ui_action.type == "SHOW_PORTFOLIO":
            active_panel = "portfolio"
        elif ui_action.type == "SHOW_WATCHLIST":
            active_panel = "watchlist"
        elif ui_action.type == "SHOW_MARKET_RANKING":
            active_panel = "marketRanking"
        elif ui_action.type == "UPDATE_RECOMMENDATIONS":
            recommendations = payload.get("recommendations") or []
            recommendation_symbols = [item["symbol"] for item in recommendations if "symbol" in item]
            excluded_symbols = payload.get("excludedSymbols", excluded_symbols)
            recent_stock_symbol = recommendation_symbols[0] if recommendation_symbols else recent_stock_symbol

    return {
        "latest_context": AISessionContext(
            currentLayoutPreset=current_layout,
            recentStockSymbol=recent_stock_symbol,
            recentRecommendationSymbols=recommendation_symbols,
            excludedRecommendationSymbols=excluded_symbols,
            activePanel=active_panel,
        ),
        "trace": ["finalize"],
    }


def build_chat_graph():
    builder = StateGraph(GraphState)
    builder.add_node("router", router_node)
    builder.add_node("layout_worker", layout_worker)
    builder.add_node("personalization_worker", personalization_worker)
    builder.add_node("scope_resolver", scope_resolver_worker)
    builder.add_node("composition_worker", composition_worker)
    builder.add_node("navigation_worker", navigation_worker)
    builder.add_node("view_mode_worker", view_mode_worker)
    builder.add_node("theme_worker", theme_worker)
    builder.add_node("font_worker", font_worker)
    builder.add_node("recommendation_worker", recommendation_worker)
    builder.add_node("comparison_worker", comparison_worker)
    builder.add_node("watchlist_worker", watchlist_worker)
    builder.add_node("portfolio_worker", portfolio_worker)
    builder.add_node("market_worker", market_worker)
    builder.add_node("risk_worker", risk_worker)
    builder.add_node("trade_worker", trade_worker)
    builder.add_node("stock_detail_worker", stock_detail_worker)
    builder.add_node("clarify_worker", clarify_worker)
    builder.add_node("fallback_worker", fallback_worker)
    builder.add_node("finalize", finalize_node)

    builder.add_edge(START, "router")
    builder.add_conditional_edges(
        "router",
        route_after_router,
        {
            "layout_worker": "layout_worker",
            "personalization_worker": "personalization_worker",
            "scope_resolver": "scope_resolver",
            "composition_worker": "composition_worker",
            "navigation_worker": "navigation_worker",
            "view_mode_worker": "view_mode_worker",
            "theme_worker": "theme_worker",
            "font_worker": "font_worker",
            "recommendation_worker": "recommendation_worker",
            "comparison_worker": "comparison_worker",
            "watchlist_worker": "watchlist_worker",
            "portfolio_worker": "portfolio_worker",
            "market_worker": "market_worker",
            "risk_worker": "risk_worker",
            "trade_worker": "trade_worker",
            "stock_detail_worker": "stock_detail_worker",
            "clarify_worker": "clarify_worker",
            "fallback_worker": "fallback_worker",
        },
    )
    builder.add_conditional_edges(
        "scope_resolver",
        route_after_scope_resolver,
        {
            "personalization_worker": "personalization_worker",
            "composition_worker": "composition_worker",
            "clarify_worker": "clarify_worker",
        },
    )
    for node in (
        "layout_worker",
        "personalization_worker",
        "composition_worker",
        "navigation_worker",
        "view_mode_worker",
        "theme_worker",
        "font_worker",
        "recommendation_worker",
        "comparison_worker",
        "watchlist_worker",
        "portfolio_worker",
        "market_worker",
        "risk_worker",
        "trade_worker",
        "stock_detail_worker",
        "clarify_worker",
        "fallback_worker",
    ):
        builder.add_edge(node, "finalize")
    builder.add_edge("finalize", END)
    return builder.compile()


chat_graph = build_chat_graph()
