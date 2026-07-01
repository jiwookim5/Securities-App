export type AppStage = "ENTRY" | "ONBOARDING" | "DASHBOARD";

export type LayoutPreset =
  | "BEGINNER_SAFE"
  | "BEGINNER_GROWTH"
  | "BALANCED_DASHBOARD"
  | "NEWS_MOMENTUM"
  | "FUNDAMENTAL_INVESTOR"
  | "EXPERT_TRADING";

export type RankingType = "GAINERS" | "LOSERS" | "VOLUME" | "ETF";

export type ActiveModal =
  | { type: "STOCK_DETAIL"; symbol: string }
  | { type: "TRADE_TICKET" }
  | { type: "COMPARISON"; symbols: string[] }
  | { type: "RISK"; symbol: string }
  | { type: "PORTFOLIO" }
  | { type: "WATCHLIST" }
  | { type: "MARKET_RANKING"; rankingType?: RankingType };

export type InvestmentRiskMode = "SAFE" | "BALANCED" | "AGGRESSIVE";

export type SkillMode = "BEGINNER" | "INTERMEDIATE" | "EXPERT";

export type InformationDensity = "LOW" | "MEDIUM" | "HIGH";

export type AppThemeId = "CALM_BLUE" | "SOFT_GREEN" | "WARM_IVORY" | "FOCUS_DARK";

export type AppTabId = "ASSET_SUMMARY" | "PORTFOLIO" | "RECOMMENDATIONS" | "WATCHLIST" | "MARKET";

export type DashboardSubTabId =
  | "ASSET_SUMMARY.SUMMARY"
  | "ASSET_SUMMARY.ALLOCATION"
  | "ASSET_SUMMARY.PERFORMANCE"
  | "PORTFOLIO.HOLDINGS"
  | "PORTFOLIO.TRADES"
  | "PORTFOLIO.DIAGNOSIS"
  | "RECOMMENDATIONS.PICKS"
  | "RECOMMENDATIONS.POPULAR"
  | "RECOMMENDATIONS.RATIONALE"
  | "RECOMMENDATIONS.EXCLUDED"
  | "WATCHLIST.LIST"
  | "WATCHLIST.SIGNALS"
  | "WATCHLIST.NOTES"
  | "MARKET.STOCKS"
  | "MARKET.ETF"
  | "MARKET.BONDS"
  | "MARKET.RANKING";

export type ViewMode = {
  riskMode: InvestmentRiskMode;
  skillMode: SkillMode;
  density: InformationDensity;
};

export type DynamicUIState = {
  globalMode: ViewMode;
  componentModes: Partial<Record<AppTabId, Partial<ViewMode>>>;
  themeId: AppThemeId;
  fontScale: UIFontScale;
};

export type UserProfile = {
  skillLevel: SkillMode;
  riskProfile: InvestmentRiskMode;
  investmentHorizon: "SHORT" | "MID" | "LONG";
  interestedSectors: string[];
  preferredInfoTypes: string[];
  uiDensity: "SIMPLE" | "NORMAL" | "DETAILED";
  accessibilityMode: "DEFAULT" | "LARGE_TEXT" | "HIGH_CONTRAST";
};

export type DashboardSectionId =
  | "ASSET_SUMMARY"
  | "PORTFOLIO"
  | "RECOMMENDATIONS"
  | "WATCHLIST"
  | "MARKET";

export type UIDensity = "SIMPLE" | "NORMAL" | "COMPACT";

export type UIFontScale = "NORMAL" | "LARGE";

export type UIAccentTone = "BLUE" | "GREEN" | "AMBER" | "SLATE";

export type UIBackgroundTone = "SOFT" | "WHITE" | "DARK" | "WARM" | "COOL";

export type UICardTone = "PLAIN" | "TINTED" | "ELEVATED";

export type UIEmphasis = "LOW" | "NORMAL" | "HIGH";

export type UIPersonalization = {
  sectionOrder: DashboardSectionId[];
  visibleSections: DashboardSectionId[];
  density: UIDensity;
  fontScale: UIFontScale;
  accentTone: UIAccentTone;
  backgroundTone: UIBackgroundTone;
  cardTone: UICardTone;
  sectionEmphasis: Partial<Record<DashboardSectionId, UIEmphasis>>;
  highContrast: boolean;
  reason?: string;
};

export type ComponentSurfaceId = "MODAL.STOCK_DETAIL";

export type StockDetailSlotId =
  | "PRICE_SUMMARY"
  | "PRICE_CHART"
  | "AI_SUMMARY"
  | "BEGINNER_EXPLANATION"
  | "NEWS_IMPACT"
  | "NEWS_LIST"
  | "FINANCIAL_METRICS"
  | "MOMENTUM_METRICS"
  | "HOLDING_CONTEXT"
  | "PROFILE_FIT"
  | "ACTION_BUTTONS"
  | "DATA_NOTICE";

export type ComponentSlotId = StockDetailSlotId;

export type UICopyMode = "BEGINNER" | "BALANCED" | "EXPERT";

export type UIScope =
  | "GLOBAL_DASHBOARD"
  | "DASHBOARD_SECTION"
  | "MODAL.STOCK_DETAIL"
  | "MODAL.RISK"
  | "MODAL.COMPARISON"
  | "SLOT";

export type UIOperation =
  | "REORDER"
  | "SHOW_HIDE"
  | "CHANGE_DENSITY"
  | "CHANGE_COPY_MODE"
  | "GENERATE_BLOCK";

export type UIScopeDecision = {
  scope: UIScope;
  surface?: ComponentSurfaceId;
  dashboardSection?: DashboardSectionId;
  slot?: ComponentSlotId;
  operation: UIOperation;
  confidence: number;
  requiresClarification: boolean;
  reason: string;
};

export type UIBlock =
  | {
      kind: "sectionHeader";
      title: string;
      description?: string;
    }
  | {
      kind: "insight";
      title: string;
      body: string;
      tone: "INFO" | "SUCCESS" | "WARNING" | "DANGER";
    }
  | {
      kind: "metricGrid";
      items: {
        label: string;
        value: string;
        tone?: "NEUTRAL" | "POSITIVE" | "NEGATIVE" | "WARNING";
      }[];
    }
  | {
      kind: "checklist";
      items: {
        label: string;
        severity?: "LOW" | "MEDIUM" | "HIGH";
      }[];
    }
  | {
      kind: "newsList";
      items: StockNews[];
    }
  | {
      kind: "actionGroup";
      actions: UIAction[];
    }
  | {
      kind: "dataNotice";
      body: string;
    };

export type ComponentComposition = {
  surface: ComponentSurfaceId;
  scopeDecision: UIScopeDecision;
  slotOrder: ComponentSlotId[];
  visibleSlots: ComponentSlotId[];
  density: UIDensity;
  copyMode: UICopyMode;
  blocks?: Partial<Record<ComponentSlotId, UIBlock[]>>;
  reason?: string;
};

export type ComponentCompositions = Partial<Record<ComponentSurfaceId, ComponentComposition>>;

export type StockNews = {
  title: string;
  summary: string;
  sentiment: "POSITIVE" | "NEUTRAL" | "NEGATIVE";
};

export type StockPricePoint = {
  date: string;
  close: number;
  volume: number;
};

export type StockMock = {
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

export type Recommendation = {
  rank: number;
  symbol: string;
  fitScore: number;
  riskLevel: "LOW" | "MEDIUM" | "HIGH";
  reason: string;
  profileFitReason: string;
  keyRisks: string[];
};

export type Holding = {
  symbol: string;
  quantity: number;
  averagePrice: number;
};

export type TradeHistoryItem = {
  id: string;
  symbol: string;
  side: "BUY" | "SELL";
  quantity: number;
  price: number;
  totalAmount: number;
  executedAt: string;
};

export type PortfolioState = {
  initialCash: number;
  cashBalance: number;
  holdings: Holding[];
  tradeHistory: TradeHistoryItem[];
};

export type TradeTicketDraft = {
  symbol: string;
  side: "BUY" | "SELL";
  quantity?: number;
  priceType: "CURRENT_PRICE";
  inlineError?: string;
};

export type ChatMessage = {
  id: string;
  role: "USER" | "ASSISTANT" | "SYSTEM";
  content: string;
  createdAt: string;
  actionTypes?: UIAction["type"][];
};

export type ToastMessage = {
  title: string;
  description?: string;
  variant?: "info" | "success" | "warning" | "error";
};

export type UIChangeFeedback = {
  title: string;
  description?: string;
  actionTypes: UIAction["type"][];
  createdAt: string;
};

export type AISessionContext = {
  currentLayoutPreset: LayoutPreset;
  recentStockSymbol?: string;
  recentRecommendationSymbols: string[];
  excludedRecommendationSymbols: string[];
  activePanel?:
    | "stockDetail"
    | "tradeTicket"
    | "comparison"
    | "risk"
    | "portfolio"
    | "watchlist"
    | "marketRanking";
};

export type UIAction =
  | { type: "SET_LAYOUT_PRESET"; payload: { preset: LayoutPreset } }
  | { type: "SET_ACTIVE_TAB"; payload: { tab: AppTabId } }
  | { type: "SET_ACTIVE_SUB_TAB"; payload: { tab: AppTabId; subTab: DashboardSubTabId } }
  | { type: "APPLY_VIEW_MODE"; payload: { scope: "GLOBAL" | AppTabId; mode: Partial<ViewMode> } }
  | { type: "SET_APP_THEME"; payload: { themeId: AppThemeId } }
  | { type: "SET_APP_FONT_SCALE"; payload: { fontScale: UIFontScale } }
  | { type: "APPLY_UI_PERSONALIZATION"; payload: UIPersonalization }
  | { type: "APPLY_COMPONENT_COMPOSITION"; payload: ComponentComposition }
  | { type: "OPEN_STOCK_DETAIL"; payload: { symbol: string } }
  | { type: "OPEN_TRADE_TICKET"; payload: TradeTicketDraft }
  | { type: "OPEN_COMPARISON_PANEL"; payload: { symbols: string[] } }
  | { type: "OPEN_RISK_PANEL"; payload: { symbol: string; explanation?: string } }
  | { type: "SHOW_MARKET_RANKING"; payload: { rankingType?: RankingType } }
  | { type: "SHOW_PORTFOLIO"; payload: Record<string, never> }
  | { type: "SHOW_WATCHLIST"; payload: Record<string, never> }
  | { type: "ADD_TO_WATCHLIST"; payload: { symbol: string } }
  | { type: "REMOVE_FROM_WATCHLIST"; payload: { symbol: string } }
  | {
      type: "UPDATE_RECOMMENDATIONS";
      payload: { recommendations: Recommendation[]; excludedSymbols?: string[] };
    }
  | { type: "SHOW_TOAST"; payload: ToastMessage }
  | { type: "ASK_CLARIFYING_QUESTION"; payload: { question: string } };

export type AIChatResponse = {
  message: string;
  actions: UIAction[];
  latestContext: AISessionContext;
};

export type DemoAppState = {
  appStage: AppStage;
  profile: UserProfile;
  layoutPreset: LayoutPreset;
  activeTab: AppTabId;
  activeSubTabs: Partial<Record<AppTabId, DashboardSubTabId>>;
  dynamicUI: DynamicUIState;
  uiPersonalization: UIPersonalization;
  componentCompositions: ComponentCompositions;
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
  changeFeedback?: UIChangeFeedback;
};

export type DemoEvent =
  | { type: "ENTER_DEMO" }
  | { type: "COMPLETE_ONBOARDING"; profile: UserProfile }
  | { type: "SET_LAYOUT_PRESET"; preset: LayoutPreset }
  | { type: "SET_ACTIVE_TAB"; tab: AppTabId }
  | { type: "SET_ACTIVE_SUB_TAB"; tab: AppTabId; subTab: DashboardSubTabId }
  | { type: "APPLY_VIEW_MODE"; scope: "GLOBAL" | AppTabId; mode: Partial<ViewMode> }
  | { type: "SET_APP_THEME"; themeId: AppThemeId }
  | { type: "SET_APP_FONT_SCALE"; fontScale: UIFontScale }
  | { type: "APPLY_UI_PERSONALIZATION"; personalization: UIPersonalization }
  | { type: "APPLY_COMPONENT_COMPOSITION"; composition: ComponentComposition }
  | { type: "ADD_CHAT_MESSAGE"; message: ChatMessage }
  | { type: "APPLY_AI_ACTIONS"; actions: UIAction[] }
  | { type: "OPEN_MODAL"; modal: ActiveModal }
  | { type: "CLOSE_MODAL" }
  | { type: "SET_TRADE_TICKET"; ticket: TradeTicketDraft }
  | { type: "UPDATE_TRADE_QUANTITY"; quantity?: number }
  | { type: "CONFIRM_VIRTUAL_TRADE" }
  | { type: "ADD_TO_WATCHLIST"; symbol: string }
  | { type: "REMOVE_FROM_WATCHLIST"; symbol: string }
  | {
      type: "SET_RECOMMENDATIONS";
      recommendations: Recommendation[];
      excludedSymbols?: string[];
    }
  | { type: "SET_RECENT_STOCK"; symbol?: string }
  | { type: "SHOW_TOAST"; toast: ToastMessage }
  | { type: "CLEAR_TOAST" }
  | { type: "CLEAR_CHANGE_FEEDBACK" }
  | { type: "HYDRATE_STATE"; state: Partial<DemoAppState> }
  | { type: "RESET_DEMO" };
