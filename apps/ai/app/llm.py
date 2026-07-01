from __future__ import annotations

import asyncio
import json
import os
from functools import lru_cache

from app.domain import infer_router_decision
from app.models import AIStateSnapshot, RouterDecision


class GeminiRouter:
    def __init__(self) -> None:
        self.api_key = os.getenv("GEMINI_API_KEY")
        self.model = os.getenv("GEMINI_MODEL", "gemini-2.5-flash")

    @property
    def enabled(self) -> bool:
        return bool(self.api_key) and os.getenv("AI_ROUTER_MODE", "gemini").lower() != "heuristic"

    async def decide(self, message: str, snapshot: AIStateSnapshot) -> RouterDecision:
        fallback = infer_router_decision(message, snapshot)
        if not self.enabled:
            fallback.reason = f"heuristic:{fallback.reason}"
            return fallback

        try:
            decision = await asyncio.to_thread(self._decide_sync, message, snapshot, fallback)
            decision = self._repair_with_fallback(decision, fallback)
            decision = self._repair_contextual_reference(decision, message, snapshot)
            return decision
        except Exception as exc:
            fallback.reason = f"gemini_error:{exc.__class__.__name__}:{fallback.reason}"
            return fallback

    def _repair_contextual_reference(
        self,
        decision: RouterDecision,
        message: str,
        snapshot: AIStateSnapshot,
    ) -> RouterDecision:
        normalized = "".join(message.lower().split())
        current_reference = any(
            keyword in normalized
            for keyword in ("이종목", "현재종목", "최근종목", "해당종목", "지금종목", "thisstock", "currentstock")
        )
        if decision.route == "risk_worker" and current_reference and snapshot.recentStockSymbol:
            repaired = decision.model_copy()
            repaired.symbol = snapshot.recentStockSymbol
            repaired.reason = f"contextual_recent_symbol:{decision.reason}"
            return repaired
        return decision

    def _repair_with_fallback(
        self,
        decision: RouterDecision,
        fallback: RouterDecision,
    ) -> RouterDecision:
        legacy_dynamic_routes = {
            "layout_worker",
            "personalization_worker",
            "scope_resolver",
            "composition_worker",
        }
        if fallback.route == "fallback_worker" and decision.route in legacy_dynamic_routes:
            repaired = fallback.model_copy()
            repaired.reason = f"gemini_repaired_legacy_dynamic:{decision.route}->{fallback.route}:{fallback.reason}"
            return repaired

        if fallback.route != "fallback_worker" and decision.route != fallback.route:
            repaired = fallback.model_copy()
            repaired.reason = f"gemini_repaired:{decision.route}->{fallback.route}:{fallback.reason}"
            return repaired

        if fallback.route == "personalization_worker":
            repaired = fallback.model_copy()
            repaired.reason = f"gemini_repaired_payload:{decision.reason}:{fallback.reason}"
            return repaired

        if fallback.route == "scope_resolver":
            repaired = fallback.model_copy()
            repaired.reason = f"gemini_repaired_scope:{decision.reason}:{fallback.reason}"
            return repaired

        repaired = decision.model_copy()
        if fallback.symbol:
            repaired.symbol = fallback.symbol
        if fallback.symbols:
            repaired.symbols = fallback.symbols
        if fallback.layoutPreset:
            repaired.layoutPreset = fallback.layoutPreset
        if fallback.activeTab:
            repaired.activeTab = fallback.activeTab
        if fallback.viewScope:
            repaired.viewScope = fallback.viewScope
        if fallback.viewMode:
            repaired.viewMode = fallback.viewMode
        if fallback.themeId:
            repaired.themeId = fallback.themeId
        if fallback.fontScale:
            repaired.fontScale = fallback.fontScale
        if not repaired.uiPersonalization and fallback.uiPersonalization:
            repaired.uiPersonalization = fallback.uiPersonalization
        if not repaired.scopeDecision and fallback.scopeDecision:
            repaired.scopeDecision = fallback.scopeDecision
        if not repaired.componentComposition and fallback.componentComposition:
            repaired.componentComposition = fallback.componentComposition
        if fallback.rankingType:
            repaired.rankingType = fallback.rankingType
        if fallback.tradeSide:
            repaired.tradeSide = fallback.tradeSide
        if fallback.quantity:
            repaired.quantity = fallback.quantity
        if fallback.watchlistAction:
            repaired.watchlistAction = fallback.watchlistAction
        repaired.reason = f"gemini:{repaired.reason}"
        return repaired

    def _decide_sync(
        self,
        message: str,
        snapshot: AIStateSnapshot,
        fallback: RouterDecision,
    ) -> RouterDecision:
        from google import genai
        from google.genai import types

        client = genai.Client(api_key=self.api_key)
        stock_names = [
            {"symbol": stock.symbol, "name": stock.name, "sector": stock.sector}
            for stock in snapshot.stocks
        ]
        prompt = f"""
You are the router for a Korean AI stock-trading demo.
Choose exactly one route and extract entities. You never execute trades.

Allowed route values:
- navigation_worker: switch one of the main tabs, and set activeSubTab when the user asks for a nested tab
- view_mode_worker: change global or tab-specific risk/skill/density view mode
- theme_worker: change one of the four global app themes
- font_worker: change global font size
- recommendation_worker: refresh/exclude recommendation list
- comparison_worker: compare two or three stocks
- watchlist_worker: show/add/remove watchlist
- portfolio_worker: activate portfolio tab
- market_worker: open market ranking modal
- risk_worker: open risk modal
- trade_worker: open virtual trade ticket only
- stock_detail_worker: open stock detail modal
- clarify_worker: ask the user to choose one action when multiple action intents are present
- fallback_worker: no supported UI action

Current active tab: {snapshot.activeTab}
Current active sub tabs: {json.dumps(snapshot.activeSubTabs or {}, ensure_ascii=False)}
Current dynamic UI: {json.dumps(snapshot.dynamicUI or {}, ensure_ascii=False)}
Recent stock symbol: {snapshot.recentStockSymbol}
Known stocks: {json.dumps(stock_names, ensure_ascii=False)}
Deterministic fallback guess: {fallback.model_dump_json()}
User message: {message}
"""
        response = client.models.generate_content(
            model=self.model,
            contents=prompt,
            config=types.GenerateContentConfig(
                response_mime_type="application/json",
                response_json_schema=RouterDecision.model_json_schema(),
            ),
        )
        decision = RouterDecision.model_validate_json(response.text)
        return decision


@lru_cache(maxsize=1)
def get_gemini_router() -> GeminiRouter:
    return GeminiRouter()
