from __future__ import annotations

from typing import Any, Literal

from pydantic import BaseModel, Field


LayoutPreset = Literal[
    "BEGINNER_SAFE",
    "BEGINNER_GROWTH",
    "BALANCED_DASHBOARD",
    "NEWS_MOMENTUM",
    "FUNDAMENTAL_INVESTOR",
    "EXPERT_TRADING",
]

RankingType = Literal["GAINERS", "LOSERS", "VOLUME", "ETF"]
RiskLevel = Literal["LOW", "MEDIUM", "HIGH"]
TradeSide = Literal["BUY", "SELL"]
InvestmentRiskMode = Literal["SAFE", "BALANCED", "AGGRESSIVE"]
SkillMode = Literal["BEGINNER", "INTERMEDIATE", "EXPERT"]
InformationDensity = Literal["LOW", "MEDIUM", "HIGH"]
AppThemeId = Literal["CALM_BLUE", "SOFT_GREEN", "WARM_IVORY", "FOCUS_DARK"]
AppTabId = Literal["ASSET_SUMMARY", "PORTFOLIO", "RECOMMENDATIONS", "WATCHLIST", "MARKET"]
DashboardSubTabId = Literal[
    "ASSET_SUMMARY.SUMMARY",
    "ASSET_SUMMARY.ALLOCATION",
    "ASSET_SUMMARY.PERFORMANCE",
    "PORTFOLIO.HOLDINGS",
    "PORTFOLIO.TRADES",
    "PORTFOLIO.DIAGNOSIS",
    "RECOMMENDATIONS.PICKS",
    "RECOMMENDATIONS.RATIONALE",
    "RECOMMENDATIONS.EXCLUDED",
    "WATCHLIST.LIST",
    "WATCHLIST.SIGNALS",
    "WATCHLIST.NOTES",
    "MARKET.STOCKS",
    "MARKET.ETF",
    "MARKET.BONDS",
    "MARKET.RANKING",
]
DashboardSectionId = AppTabId
UIDensity = Literal["SIMPLE", "NORMAL", "COMPACT"]
UIFontScale = Literal["NORMAL", "LARGE"]
UIAccentTone = Literal["BLUE", "GREEN", "AMBER", "SLATE"]
UIBackgroundTone = Literal["SOFT", "WHITE", "DARK", "WARM", "COOL"]
UICardTone = Literal["PLAIN", "TINTED", "ELEVATED"]
UIEmphasis = Literal["LOW", "NORMAL", "HIGH"]
ComponentSurfaceId = Literal["MODAL.STOCK_DETAIL"]
StockDetailSlotId = Literal[
    "PRICE_SUMMARY",
    "PRICE_CHART",
    "AI_SUMMARY",
    "BEGINNER_EXPLANATION",
    "NEWS_IMPACT",
    "NEWS_LIST",
    "FINANCIAL_METRICS",
    "MOMENTUM_METRICS",
    "HOLDING_CONTEXT",
    "PROFILE_FIT",
    "ACTION_BUTTONS",
    "DATA_NOTICE",
]
ComponentSlotId = StockDetailSlotId
UICopyMode = Literal["BEGINNER", "BALANCED", "EXPERT"]
UIScope = Literal[
    "GLOBAL_DASHBOARD",
    "DASHBOARD_SECTION",
    "MODAL.STOCK_DETAIL",
    "MODAL.RISK",
    "MODAL.COMPARISON",
    "SLOT",
]
UIOperation = Literal[
    "REORDER",
    "SHOW_HIDE",
    "CHANGE_DENSITY",
    "CHANGE_COPY_MODE",
    "GENERATE_BLOCK",
]
RouteName = Literal[
    "layout_worker",
    "personalization_worker",
    "scope_resolver",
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
]


class UserProfile(BaseModel):
    skillLevel: SkillMode
    riskProfile: InvestmentRiskMode
    investmentHorizon: Literal["SHORT", "MID", "LONG"]
    interestedSectors: list[str] = Field(default_factory=list)
    preferredInfoTypes: list[str] = Field(default_factory=list)
    uiDensity: Literal["SIMPLE", "NORMAL", "DETAILED"]
    accessibilityMode: Literal["DEFAULT", "LARGE_TEXT", "HIGH_CONTRAST"]


class StockSnapshot(BaseModel):
    symbol: str
    name: str
    market: Literal["KOSPI", "KOSDAQ"]
    assetType: Literal["STOCK", "ETF"]
    sector: str
    currentPrice: float
    changeRate: float
    volume: float
    volumeSpikeScore: float
    marketCap: float
    per: float | None = None
    pbr: float | None = None
    roe: float | None = None
    dividendYield: float | None = None
    riskLevel: RiskLevel
    volatilityScore: float
    momentumScore: float
    fundamentalScore: float
    dividendScore: float
    stabilityScore: float
    newsMomentumScore: float
    tags: list[str] = Field(default_factory=list)


class Recommendation(BaseModel):
    rank: int
    symbol: str
    fitScore: int
    riskLevel: RiskLevel
    reason: str
    profileFitReason: str
    keyRisks: list[str] = Field(default_factory=list)


class Holding(BaseModel):
    symbol: str
    quantity: int
    averagePrice: float


class TradeHistoryItem(BaseModel):
    id: str
    symbol: str
    side: TradeSide
    quantity: int
    price: float
    totalAmount: float
    executedAt: str


class PortfolioState(BaseModel):
    initialCash: float
    cashBalance: float
    holdings: list[Holding] = Field(default_factory=list)
    tradeHistory: list[TradeHistoryItem] = Field(default_factory=list)


class UIPersonalization(BaseModel):
    sectionOrder: list[DashboardSectionId]
    visibleSections: list[DashboardSectionId]
    density: UIDensity
    fontScale: UIFontScale
    accentTone: UIAccentTone
    backgroundTone: UIBackgroundTone = "SOFT"
    cardTone: UICardTone = "TINTED"
    sectionEmphasis: dict[DashboardSectionId, UIEmphasis] = Field(default_factory=dict)
    highContrast: bool
    reason: str | None = None


class UIScopeDecision(BaseModel):
    scope: UIScope
    surface: ComponentSurfaceId | None = None
    dashboardSection: DashboardSectionId | None = None
    slot: ComponentSlotId | None = None
    operation: UIOperation
    confidence: float = Field(ge=0, le=1)
    requiresClarification: bool
    reason: str = ""


class ComponentComposition(BaseModel):
    surface: ComponentSurfaceId
    scopeDecision: UIScopeDecision
    slotOrder: list[ComponentSlotId]
    visibleSlots: list[ComponentSlotId]
    density: UIDensity
    copyMode: UICopyMode
    reason: str | None = None


class ViewMode(BaseModel):
    riskMode: InvestmentRiskMode | None = None
    skillMode: SkillMode | None = None
    density: InformationDensity | None = None


class AIStateSnapshot(BaseModel):
    layoutPreset: LayoutPreset
    activeTab: AppTabId | None = None
    activeSubTabs: dict[AppTabId, DashboardSubTabId] | None = None
    dynamicUI: dict[str, Any] | None = None
    uiPersonalization: UIPersonalization | None = None
    componentCompositions: dict[str, Any] | None = None
    profile: UserProfile
    stocks: list[StockSnapshot] = Field(default_factory=list)
    recommendations: list[Recommendation] = Field(default_factory=list)
    excludedRecommendationSymbols: list[str] = Field(default_factory=list)
    portfolio: PortfolioState
    watchlistSymbols: list[str] = Field(default_factory=list)
    recentStockSymbol: str | None = None
    activeModal: dict[str, Any] | None = None


class ChatRequest(BaseModel):
    message: str = Field(min_length=1, max_length=1000)
    state: AIStateSnapshot
    sessionId: str | None = None


class UIAction(BaseModel):
    type: str
    payload: dict[str, Any] = Field(default_factory=dict)


class AISessionContext(BaseModel):
    currentLayoutPreset: LayoutPreset
    recentStockSymbol: str | None = None
    recentRecommendationSymbols: list[str] = Field(default_factory=list)
    excludedRecommendationSymbols: list[str] = Field(default_factory=list)
    activePanel: (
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


class AIChatResponse(BaseModel):
    message: str
    actions: list[UIAction] = Field(default_factory=list)
    latestContext: AISessionContext
    source: Literal["langgraph", "mock"] = "langgraph"
    trace: list[str] = Field(default_factory=list)


class RouterDecision(BaseModel):
    route: RouteName
    symbol: str | None = None
    symbols: list[str] = Field(default_factory=list)
    activeTab: AppTabId | None = None
    activeSubTab: DashboardSubTabId | None = None
    layoutPreset: LayoutPreset | None = None
    viewScope: Literal["GLOBAL", "ASSET_SUMMARY", "PORTFOLIO", "RECOMMENDATIONS", "WATCHLIST", "MARKET"] | None = None
    viewMode: ViewMode | None = None
    themeId: AppThemeId | None = None
    fontScale: UIFontScale | None = None
    uiPersonalization: UIPersonalization | None = None
    scopeDecision: UIScopeDecision | None = None
    componentComposition: ComponentComposition | None = None
    rankingType: RankingType | None = None
    tradeSide: TradeSide | None = None
    quantity: int | None = None
    watchlistAction: Literal["ADD", "REMOVE", "SHOW"] | None = None
    clarificationOptions: list[str] = Field(default_factory=list)
    reason: str = ""
