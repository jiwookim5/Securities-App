from __future__ import annotations

import re

from app.models import (
    AIStateSnapshot,
    AppTabId,
    AppThemeId,
    ComponentComposition,
    ComponentSlotId,
    DashboardSectionId,
    DashboardSubTabId,
    InformationDensity,
    InvestmentRiskMode,
    LayoutPreset,
    RankingType,
    Recommendation,
    RouterDecision,
    SkillMode,
    StockSnapshot,
    TradeSide,
    UICopyMode,
    UIBackgroundTone,
    UICardTone,
    UIEmphasis,
    UIDensity,
    UIOperation,
    UIScopeDecision,
    UIPersonalization,
    UserProfile,
    ViewMode,
)


def normalize_text(text: str) -> str:
    return re.sub(r"\s+", "", text).lower()


def has_clean_any(text: str, terms: list[str]) -> bool:
    normalized = normalize_text(text)
    return any(normalize_text(term) in normalized for term in terms)


def find_stock_by_symbol(snapshot: AIStateSnapshot, symbol: str | None) -> StockSnapshot | None:
    if not symbol:
        return None
    return next((stock for stock in snapshot.stocks if stock.symbol == symbol), None)


def find_stock_by_text(snapshot: AIStateSnapshot, text: str) -> StockSnapshot | None:
    normalized = normalize_text(text)
    return next(
        (
            stock
            for stock in snapshot.stocks
            if stock.symbol.lower() in normalized
            or normalize_text(stock.name) in normalized
            or any(normalize_text(tag) in normalized for tag in stock.tags)
        ),
        None,
    )


def find_all_stocks_by_text(snapshot: AIStateSnapshot, text: str) -> list[StockSnapshot]:
    normalized = normalize_text(text)
    return [
        stock
        for stock in snapshot.stocks
        if stock.symbol.lower() in normalized or normalize_text(stock.name) in normalized
    ]


def quantity_from(text: str) -> int | None:
    clean_match = re.search(r"(\d+)\s*(주|개|수량)?", text)
    if clean_match:
        return int(clean_match.group(1))
    match = re.search(r"(\d+)\s*(주|개)?", text)
    return int(match.group(1)) if match else None


def layout_from(text: str) -> LayoutPreset | None:
    if not has_any(text, ["\ud654\uba74", "\ubaa8\ub4dc", "\ub808\uc774\uc544\uc6c3", "\ub300\uc2dc\ubcf4\ub4dc"]):
        return None
    if "전문가" in text:
        return "EXPERT_TRADING"
    if "초보" in text:
        return "BEGINNER_SAFE"
    if "뉴스" in text or "모멘텀" in text:
        return "NEWS_MOMENTUM"
    if "장기" in text or "배당" in text or "재무" in text:
        return "FUNDAMENTAL_INVESTOR"
    if "성장" in text:
        return "BEGINNER_GROWTH"
    if "균형" in text or "기본" in text:
        return "BALANCED_DASHBOARD"
    return None


DASHBOARD_SECTIONS: list[DashboardSectionId] = [
    "ASSET_SUMMARY",
    "PORTFOLIO",
    "RECOMMENDATIONS",
    "WATCHLIST",
    "MARKET",
]

PRESET_SECTION_ORDER: dict[LayoutPreset, list[DashboardSectionId]] = {
    "BEGINNER_SAFE": ["ASSET_SUMMARY", "PORTFOLIO", "RECOMMENDATIONS", "WATCHLIST", "MARKET"],
    "BEGINNER_GROWTH": ["ASSET_SUMMARY", "PORTFOLIO", "RECOMMENDATIONS", "WATCHLIST", "MARKET"],
    "BALANCED_DASHBOARD": ["ASSET_SUMMARY", "PORTFOLIO", "RECOMMENDATIONS", "WATCHLIST", "MARKET"],
    "NEWS_MOMENTUM": ["ASSET_SUMMARY", "PORTFOLIO", "RECOMMENDATIONS", "WATCHLIST", "MARKET"],
    "FUNDAMENTAL_INVESTOR": ["ASSET_SUMMARY", "PORTFOLIO", "RECOMMENDATIONS", "WATCHLIST", "MARKET"],
    "EXPERT_TRADING": ["ASSET_SUMMARY", "PORTFOLIO", "RECOMMENDATIONS", "WATCHLIST", "MARKET"],
}


def app_tab_from(message: str) -> AppTabId | None:
    clean_checks: list[tuple[AppTabId, list[str]]] = [
        ("ASSET_SUMMARY", ["자산현황", "자산", "총평가", "현금", "수익률"]),
        ("PORTFOLIO", ["포트폴리오", "보유", "체결", "거래내역", "평단"]),
        ("RECOMMENDATIONS", ["추천", "추천종목", "추천탭"]),
        ("WATCHLIST", ["관심", "관심종목", "관심탭", "watchlist"]),
        ("MARKET", ["시장", "마켓", "채권", "금리", "국채", "etf", "랭킹", "급등", "급락", "거래량"]),
    ]
    clean_tab = next((tab for tab, terms in clean_checks if has_clean_any(message, terms)), None)
    if clean_tab:
        return clean_tab

    checks: list[tuple[AppTabId, list[str]]] = [
        ("ASSET_SUMMARY", ["자산현황", "자산", "현금", "총평가", "총수익률", "asset"]),
        ("PORTFOLIO", ["포트폴리오", "보유", "체결", "수익률", "portfolio", "holding"]),
        ("RECOMMENDATIONS", ["추천", "추천종목", "recommendation"]),
        ("WATCHLIST", ["관심", "관심종목", "watchlist"]),
        ("MARKET", ["시장", "시그널", "급등", "급락", "거래량", "etf", "채권", "금리", "market", "bond"]),
    ]
    return next((tab for tab, terms in checks if has_any(message, terms)), None)


SUB_TAB_TO_TAB: dict[DashboardSubTabId, AppTabId] = {
    "ASSET_SUMMARY.SUMMARY": "ASSET_SUMMARY",
    "ASSET_SUMMARY.ALLOCATION": "ASSET_SUMMARY",
    "ASSET_SUMMARY.PERFORMANCE": "ASSET_SUMMARY",
    "PORTFOLIO.HOLDINGS": "PORTFOLIO",
    "PORTFOLIO.TRADES": "PORTFOLIO",
    "PORTFOLIO.DIAGNOSIS": "PORTFOLIO",
    "RECOMMENDATIONS.PICKS": "RECOMMENDATIONS",
    "RECOMMENDATIONS.RATIONALE": "RECOMMENDATIONS",
    "RECOMMENDATIONS.EXCLUDED": "RECOMMENDATIONS",
    "WATCHLIST.LIST": "WATCHLIST",
    "WATCHLIST.SIGNALS": "WATCHLIST",
    "WATCHLIST.NOTES": "WATCHLIST",
    "MARKET.STOCKS": "MARKET",
    "MARKET.ETF": "MARKET",
    "MARKET.BONDS": "MARKET",
    "MARKET.RANKING": "MARKET",
}


def dashboard_sub_tab_from(message: str) -> tuple[AppTabId, DashboardSubTabId] | None:
    clean_checks: list[tuple[DashboardSubTabId, list[str]]] = [
        ("ASSET_SUMMARY.ALLOCATION", ["배분", "비중", "섹터", "현금비중", "allocation"]),
        ("ASSET_SUMMARY.PERFORMANCE", ["성과", "수익률", "추이", "변화", "performance"]),
        ("ASSET_SUMMARY.SUMMARY", ["요약", "자산현황", "총평가", "현금", "summary"]),
        ("PORTFOLIO.TRADES", ["체결", "거래내역", "매수내역", "매도내역", "trades"]),
        ("PORTFOLIO.DIAGNOSIS", ["진단", "집중도", "평단", "현금비중", "diagnosis"]),
        ("PORTFOLIO.HOLDINGS", ["보유", "보유종목", "지분", "holdings"]),
        ("RECOMMENDATIONS.RATIONALE", ["근거", "이유", "점수", "기준", "프로필적합", "rationale"]),
        ("RECOMMENDATIONS.EXCLUDED", ["제외", "빼", "뺌", "제외종목", "excluded"]),
        ("RECOMMENDATIONS.PICKS", ["추천", "추천종목", "픽", "picks"]),
        ("WATCHLIST.SIGNALS", ["신호", "시그널", "모멘텀", "변동", "signals"]),
        ("WATCHLIST.NOTES", ["메모", "노트", "관찰", "notes"]),
        ("WATCHLIST.LIST", ["관심", "관심종목", "목록", "watchlist"]),
        ("MARKET.BONDS", ["채권", "금리", "국채", "bond", "bonds"]),
        ("MARKET.RANKING", ["랭킹", "순위", "상위", "ranking"]),
        ("MARKET.ETF", ["etf"]),
        ("MARKET.STOCKS", ["주식", "급등", "급락", "거래량", "stocks"]),
    ]
    clean_sub_tab = next((sub_tab for sub_tab, terms in clean_checks if has_clean_any(message, terms)), None)
    if clean_sub_tab:
        return SUB_TAB_TO_TAB[clean_sub_tab], clean_sub_tab

    checks: list[tuple[DashboardSubTabId, list[str]]] = [
        ("ASSET_SUMMARY.ALLOCATION", ["\ubc30\ubd84", "\ube44\uc911", "\uc139\ud130", "\ud604\uae08\ube44\uc911", "allocation"]),
        ("ASSET_SUMMARY.PERFORMANCE", ["\uc131\uacfc", "\uc218\uc775\ub960", "\ucd94\uc774", "\ubcc0\ud654", "performance"]),
        ("ASSET_SUMMARY.SUMMARY", ["\uc694\uc57d", "\uc790\uc0b0\ud604\ud669", "\ucd1d\ud3c9\uac00", "\ud604\uae08", "summary"]),
        ("PORTFOLIO.TRADES", ["\uccb4\uacb0", "\uac70\ub798\ub0b4\uc5ed", "\ub9e4\uc218\ub0b4\uc5ed", "\ub9e4\ub3c4\ub0b4\uc5ed", "trades"]),
        ("PORTFOLIO.DIAGNOSIS", ["\uc9c4\ub2e8", "\uc9d1\uc911\ub3c4", "\ud3c9\ub2e8", "\ud604\uae08\ube44\uc911", "diagnosis"]),
        ("PORTFOLIO.HOLDINGS", ["\ubcf4\uc720", "\ubcf4\uc720\uc885\ubaa9", "\uc9c0\ubd84", "holdings"]),
        ("RECOMMENDATIONS.RATIONALE", ["\uadfc\uac70", "\uc774\uc720", "\uc810\uc218", "\uae30\uc900", "\ud504\ub85c\ud544\uc801\ud569", "rationale"]),
        ("RECOMMENDATIONS.EXCLUDED", ["\uc81c\uc678", "\ube7c", "\ube80", "\uc81c\uc678\uc885\ubaa9", "excluded"]),
        ("RECOMMENDATIONS.PICKS", ["\ucd94\ucc9c", "\ucd94\ucc9c\uc885\ubaa9", "\ud53d", "picks"]),
        ("WATCHLIST.SIGNALS", ["\uc2e0\ud638", "\uc2dc\uadf8\ub110", "\ubaa8\uba58\ud140", "\ubcc0\ub3d9", "signals"]),
        ("WATCHLIST.NOTES", ["\uba54\ubaa8", "\ub178\ud2b8", "\uad00\ucc30", "notes"]),
        ("WATCHLIST.LIST", ["\uad00\uc2ec", "\uad00\uc2ec\uc885\ubaa9", "\ubaa9\ub85d", "watchlist"]),
        ("MARKET.BONDS", ["\ucc44\uad8c", "\uae08\ub9ac", "\uad6d\ucc44", "bond", "bonds"]),
        ("MARKET.RANKING", ["\ub7ad\ud0b9", "\uc21c\uc704", "\uc0c1\uc704", "ranking"]),
        ("MARKET.ETF", ["etf"]),
        ("MARKET.STOCKS", ["\uc8fc\uc2dd", "\uae09\ub4f1", "\uae09\ub77d", "\uac70\ub798\ub7c9", "stocks"]),
    ]
    sub_tab = next((sub_tab for sub_tab, terms in checks if has_any(message, terms)), None)
    if not sub_tab:
        return None
    return SUB_TAB_TO_TAB[sub_tab], sub_tab


def is_tab_navigation_request(message: str) -> bool:
    if (app_tab_from(message) or dashboard_sub_tab_from(message)) and has_clean_any(
        message,
        ["탭", "화면", "보여", "열어", "이동", "가줘", "켜줘"],
    ):
        if trade_side_from(message):
            return False
        if has_clean_any(message, ["랭킹", "급등", "급락", "거래량"]) and not has_clean_any(message, ["탭", "시장탭", "마켓탭"]):
            return False
        if has_clean_any(message, ["다시", "새로", "제외", "빼"]) and has_clean_any(message, ["추천"]):
            return False
        return True

    if not app_tab_from(message) and not dashboard_sub_tab_from(message):
        return False
    if has_any(message, ["랭킹", "급등", "급락", "거래량급증"]):
        return False
    if trade_side_from(message):
        return False
    if has_any(message, ["다시", "새로", "제외", "빼"]) and has_any(message, ["추천"]):
        return False
    return has_any(message, ["탭", "화면", "보여", "열어", "이동", "가줘", "켜줘"])


def theme_id_from(message: str) -> AppThemeId | None:
    if has_clean_any(message, ["테마", "배경", "색감", "분위기", "어둡", "다크", "검정", "블랙", "초록", "그린", "아이보리", "따뜻", "블루", "파랑", "차분"]):
        if has_clean_any(message, ["어둡", "다크", "검정", "블랙", "dark", "focus"]):
            return "FOCUS_DARK"
        if has_clean_any(message, ["초록", "그린", "green", "안정"]):
            return "SOFT_GREEN"
        if has_clean_any(message, ["아이보리", "따뜻", "웜", "warm", "ivory"]):
            return "WARM_IVORY"
        if has_clean_any(message, ["블루", "파랑", "차분", "blue", "calm"]):
            return "CALM_BLUE"

    if not has_any(message, ["테마", "배경", "색", "색감", "분위기", "어둡", "다크", "초록", "그린", "아이보리", "블루"]):
        return None
    if has_any(message, ["어둡", "다크", "검정", "블랙", "focus", "dark"]):
        return "FOCUS_DARK"
    if has_any(message, ["초록", "그린", "green", "안정"]):
        return "SOFT_GREEN"
    if has_any(message, ["아이보리", "따뜻", "웜", "warm", "ivory"]):
        return "WARM_IVORY"
    if has_any(message, ["블루", "파랑", "차분", "blue", "calm"]):
        return "CALM_BLUE"
    return None


def font_scale_from(message: str) -> str | None:
    if has_clean_any(message, ["글자", "폰트", "텍스트", "글씨"]):
        if has_clean_any(message, ["크게", "키워", "크기크게", "large"]):
            return "LARGE"
        if has_clean_any(message, ["보통", "기본", "원래", "작게", "normal"]):
            return "NORMAL"

    if not has_any(message, ["글자", "폰트", "텍스트", "글씨"]):
        return None
    if has_any(message, ["크게", "키워", "큰", "large"]):
        return "LARGE"
    if has_any(message, ["보통", "기본", "원래", "작게", "normal"]):
        return "NORMAL"
    return None


def view_scope_from(message: str, snapshot: AIStateSnapshot) -> str:
    if has_clean_any(message, ["전체", "전역", "모든", "앱전체"]):
        return "GLOBAL"

    if has_any(message, ["전체", "앱", "전역", "모든"]):
        return "GLOBAL"
    tab = app_tab_from(message)
    if tab:
        return tab
    if has_any(message, ["현재탭", "현재화면", "이탭"]):
        return snapshot.activeTab or "ASSET_SUMMARY"
    return "GLOBAL"


def view_mode_from(message: str) -> ViewMode | None:
    mode: dict[str, str] = {}

    if has_clean_any(message, ["안정형", "안정모드", "방어형", "보수적"]):
        mode["riskMode"] = "SAFE"
    elif has_clean_any(message, ["균형형", "균형모드", "밸런스"]):
        mode["riskMode"] = "BALANCED"
    elif has_clean_any(message, ["공격형", "공격모드", "성장형", "공격적"]):
        mode["riskMode"] = "AGGRESSIVE"

    if has_clean_any(message, ["초보자", "초보", "쉽게", "쉬운"]):
        mode["skillMode"] = "BEGINNER"
    elif has_clean_any(message, ["중급자", "중급"]):
        mode["skillMode"] = "INTERMEDIATE"
    elif has_clean_any(message, ["전문가", "고급", "숙련자"]):
        mode["skillMode"] = "EXPERT"

    clean_density_targeted = has_clean_any(message, ["정보", "정보량", "내용", "자세히", "세부", "간단", "적게", "조금", "많이", "풍부"])
    if clean_density_targeted and has_clean_any(message, ["조금", "간단", "적게", "줄여", "낮게", "low"]):
        mode["density"] = "LOW"
    elif clean_density_targeted and has_clean_any(message, ["중간", "보통", "기본", "medium"]):
        mode["density"] = "MEDIUM"
    elif clean_density_targeted and has_clean_any(message, ["많이", "자세히", "상세", "세부", "풍부", "높게", "high"]):
        mode["density"] = "HIGH"

    if has_any(message, ["안정형", "안정 모드", "안정적으로", "방어적"]):
        mode["riskMode"] = "SAFE"
    elif has_any(message, ["균형형", "균형 모드", "균형있게"]):
        mode["riskMode"] = "BALANCED"
    elif has_any(message, ["공격형", "공격 모드", "공격적으로"]):
        mode["riskMode"] = "AGGRESSIVE"

    if has_any(message, ["초보자", "초보 모드", "초보 화면", "쉽게", "쉬운"]):
        mode["skillMode"] = "BEGINNER"
    elif has_any(message, ["중급자", "중급 모드", "중급 화면"]):
        mode["skillMode"] = "INTERMEDIATE"
    elif has_any(message, ["전문가", "전문가 모드", "전문가 화면", "고급", "상급"]):
        mode["skillMode"] = "EXPERT"

    density_targeted = has_any(message, ["정보량", "정보", "내용", "자세히", "간단", "압축", "많이", "조금"])
    if density_targeted and has_any(message, ["조금", "간단", "압축", "줄여", "적게", "low"]):
        mode["density"] = "LOW"
    elif density_targeted and has_any(message, ["중간", "보통", "기본", "medium"]):
        mode["density"] = "MEDIUM"
    elif density_targeted and has_any(message, ["많이", "자세히", "상세", "늘려", "풍부", "high"]):
        mode["density"] = "HIGH"

    if not mode:
        return None
    return ViewMode.model_validate(mode)


def is_view_mode_request(message: str) -> bool:
    if has_clean_any(
        message,
        [
            "화면",
            "모드",
            "보기",
            "정보",
            "정보량",
            "전체",
            "컴포넌트",
            "자세히",
            "간단",
            "초보",
            "중급",
            "전문가",
            "안정형",
            "균형형",
            "공격형",
        ],
    ):
        return view_mode_from(message) is not None and not find_stock_name_like_request(message)

    if not view_mode_from(message):
        return False
    if find_stock_name_like_request(message):
        return False
    return has_any(message, ["화면", "모드", "보기", "정보량", "탭", "전체", "컴포넌트", "자세히", "간단", "초보", "중급", "전문가", "안정형", "균형형", "공격형"])


def find_stock_name_like_request(message: str) -> bool:
    if has_clean_any(message, ["상세정보", "상세 정보", "종목상세", "종목 상세"]):
        return True
    return has_any(message, ["상세정보", "상세 정보", "종목상세", "종목 상세"])


def is_personalization_request(text: str) -> bool:
    normalized = normalize_text(text)
    style_keywords = [
        "배경",
        "배경색",
        "색상",
        "컬러",
        "어둡게",
        "밝게",
        "하얗게",
        "따뜻하게",
        "차갑게",
        "카드",
        "입체",
        "평평",
        "강조",
        "덜강조",
    ]
    keywords = [
        "개인화",
        "맞춤",
        "맞춰",
        "맞게",
        "내성향",
        "나에게",
        "나한테",
        "간단하게",
        "심플",
        "큰글씨",
        "큰글자",
        "고대비",
        "촘촘",
        "압축",
        "뉴스중심",
        "배당중심",
        "장기투자",
    ]
    return any(keyword in normalized for keyword in [*keywords, *style_keywords])


def personalization_preset_from(message: str, snapshot: AIStateSnapshot) -> LayoutPreset:
    normalized = normalize_text(message)
    if "뉴스" in normalized or "모멘텀" in normalized:
        return "NEWS_MOMENTUM"
    if "배당" in normalized or "재무" in normalized or "장기" in normalized:
        return "FUNDAMENTAL_INVESTOR"
    if "전문가" in normalized or "촘촘" in normalized or "압축" in normalized:
        return "EXPERT_TRADING"
    if "간단" in normalized or "심플" in normalized:
        return "BEGINNER_SAFE"
    return snapshot.layoutPreset


def background_tone_from(message: str, snapshot: AIStateSnapshot) -> UIBackgroundTone:
    normalized = normalize_text(message)
    current = snapshot.uiPersonalization.backgroundTone if snapshot.uiPersonalization else "SOFT"
    if any(keyword in normalized for keyword in ["어둡", "검정", "블랙", "다크", "dark"]):
        return "DARK"
    if any(keyword in normalized for keyword in ["하얗", "흰색", "화이트", "밝게", "white"]):
        return "WHITE"
    if any(keyword in normalized for keyword in ["따뜻", "웜", "노란", "주황", "warm"]):
        return "WARM"
    if any(keyword in normalized for keyword in ["차갑", "쿨", "파란", "블루", "cool"]):
        return "COOL"
    return current


def card_tone_from(message: str, snapshot: AIStateSnapshot) -> UICardTone:
    normalized = normalize_text(message)
    current = snapshot.uiPersonalization.cardTone if snapshot.uiPersonalization else "TINTED"
    if any(keyword in normalized for keyword in ["입체", "그림자", "강하게", "뚜렷", "elevated"]):
        return "ELEVATED"
    if any(keyword in normalized for keyword in ["평평", "단순", "심플", "플랫", "plain", "flat"]):
        return "PLAIN"
    if any(keyword in normalized for keyword in ["은은", "부드럽", "tinted"]):
        return "TINTED"
    return current


def accent_tone_from(message: str, fallback: str) -> str:
    normalized = normalize_text(message)
    if any(keyword in normalized for keyword in ["초록", "그린", "녹색", "green"]):
        return "GREEN"
    if any(keyword in normalized for keyword in ["노란", "주황", "앰버", "따뜻", "amber", "orange"]):
        return "AMBER"
    if any(keyword in normalized for keyword in ["검정", "다크", "어둡", "slate", "dark"]):
        return "SLATE"
    if any(keyword in normalized for keyword in ["파란", "블루", "차갑", "blue", "cool"]):
        return "BLUE"
    return fallback


def section_emphasis_from(message: str, snapshot: AIStateSnapshot) -> dict[DashboardSectionId, UIEmphasis]:
    current = dict(snapshot.uiPersonalization.sectionEmphasis) if snapshot.uiPersonalization else {}
    section = dashboard_section_from(message)
    if not section:
        return current

    normalized = normalize_text(message)
    if any(keyword in normalized for keyword in ["덜강조", "약하게", "흐리게", "낮춰", "low"]):
        current[section] = "LOW"
    elif any(keyword in normalized for keyword in ["강조", "돋보", "눈에띄", "중요", "highlight", "emphasis"]):
        current[section] = "HIGH"
    elif any(keyword in normalized for keyword in ["보통", "원래", "기본", "normal"]):
        current[section] = "NORMAL"
    return current


def build_ui_personalization(snapshot: AIStateSnapshot, message: str) -> UIPersonalization:
    profile = snapshot.profile
    preset = personalization_preset_from(message, snapshot)
    normalized = normalize_text(message)

    density = "NORMAL"
    if profile.uiDensity == "SIMPLE" or any(keyword in normalized for keyword in ["간단", "심플"]):
        density = "SIMPLE"
    if profile.uiDensity == "DETAILED" or preset == "EXPERT_TRADING" or any(keyword in normalized for keyword in ["촘촘", "압축"]):
        density = "COMPACT"

    font_scale = "LARGE" if profile.accessibilityMode == "LARGE_TEXT" else "NORMAL"
    if "큰글씨" in normalized or "큰글자" in normalized:
        font_scale = "LARGE"

    high_contrast = profile.accessibilityMode == "HIGH_CONTRAST" or "고대비" in normalized

    accent = "BLUE"
    if preset == "EXPERT_TRADING":
        accent = "SLATE"
    elif preset == "NEWS_MOMENTUM" or profile.riskProfile == "AGGRESSIVE":
        accent = "AMBER"
    elif preset == "FUNDAMENTAL_INVESTOR" or profile.riskProfile == "SAFE":
        accent = "GREEN"

    return UIPersonalization(
        sectionOrder=PRESET_SECTION_ORDER[preset],
        visibleSections=DASHBOARD_SECTIONS,
        density=density,
        fontScale=font_scale,
        accentTone=accent_tone_from(message, accent),
        backgroundTone=background_tone_from(message, snapshot),
        cardTone=card_tone_from(message, snapshot),
        sectionEmphasis=section_emphasis_from(message, snapshot),
        highContrast=high_contrast,
        reason="profile-aware dashboard personalization",
    )


def ranking_type_from(text: str) -> RankingType | None:
    lower = text.lower()
    if "급등" in text:
        return "GAINERS"
    if "급락" in text:
        return "LOSERS"
    if "거래량" in text:
        return "VOLUME"
    if "etf" in lower:
        return "ETF"
    if "급등" in text:
        return "GAINERS"
    if "급락" in text:
        return "LOSERS"
    if "거래량" in text:
        return "VOLUME"
    if "etf" in lower:
        return "ETF"
    return None


def trade_side_from(text: str) -> TradeSide | None:
    if re.search(r"(사고|살래|매수|구매|매수창|주문)", text):
        return "BUY"
    if re.search(r"(팔고|팔래|매도|매도창)", text):
        return "SELL"

    if re.search(r"(사고|사줘|매수|사고싶|살래|구매)", text):
        return "BUY"
    if re.search(r"(팔고|팔아|매도|팔고싶)", text):
        return "SELL"
    return None


ACTION_LABELS = {
    "navigation_worker": "탭 이동",
    "view_mode_worker": "보기 모드 변경",
    "theme_worker": "배경 테마 변경",
    "font_worker": "글자 크기 변경",
    "layout_worker": "화면 모드 변경",
    "personalization_worker": "UI 개인화",
    "scope_resolver": "UI 수정 범위 결정",
    "recommendation_worker": "추천 다시 계산",
    "comparison_worker": "종목 비교",
    "watchlist_worker": "관심 종목 조작",
    "portfolio_worker": "포트폴리오 보기",
    "market_worker": "시장 랭킹 보기",
    "risk_worker": "리스크 확인",
    "trade_worker": "가상 주문창 열기",
    "stock_detail_worker": "종목 상세 보기",
}


def is_stock_detail_request(message: str, stock: StockSnapshot | None) -> bool:
    if stock and has_clean_any(message, ["탭", "시장", "급등", "급락", "거래량"]):
        return False
    if stock and has_clean_any(message, ["상세정보", "상세 정보", "종목상세", "종목 상세", "설명"]):
        return True

    if not stock:
        return False
    if "랭킹" in message or "시장" in message or "급등" in message or "급락" in message or "거래량" in message:
        return False
    if re.search(r"(상세|정보|설명)", message):
        return True
    if trade_side_from(message):
        return False
    if re.search(r"(주문창|매수창|매도창)", message):
        return False
    if "위험" in message or "리스크" in message:
        return False
    return bool(re.search(r"(보여|열어)", message))


STOCK_DETAIL_SLOT_ORDER: list[ComponentSlotId] = [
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

BEGINNER_STOCK_DETAIL_SLOTS: list[ComponentSlotId] = [
    "PRICE_SUMMARY",
    "BEGINNER_EXPLANATION",
    "PROFILE_FIT",
    "NEWS_IMPACT",
    "HOLDING_CONTEXT",
    "ACTION_BUTTONS",
    "DATA_NOTICE",
]

BALANCED_STOCK_DETAIL_SLOTS: list[ComponentSlotId] = [
    "PRICE_SUMMARY",
    "PRICE_CHART",
    "AI_SUMMARY",
    "PROFILE_FIT",
    "NEWS_IMPACT",
    "FINANCIAL_METRICS",
    "ACTION_BUTTONS",
    "DATA_NOTICE",
]

EXPERT_STOCK_DETAIL_SLOTS: list[ComponentSlotId] = [
    "PRICE_SUMMARY",
    "PRICE_CHART",
    "MOMENTUM_METRICS",
    "FINANCIAL_METRICS",
    "NEWS_LIST",
    "ACTION_BUTTONS",
    "DATA_NOTICE",
]


def has_any(text: str, terms: list[str]) -> bool:
    normalized = normalize_text(text)
    return any(term.lower() in normalized for term in terms)


def active_stock_detail(snapshot: AIStateSnapshot) -> bool:
    return bool(snapshot.activeModal and snapshot.activeModal.get("type") == "STOCK_DETAIL")


def mentions_stock_detail_surface(message: str) -> bool:
    return has_any(
        message,
        [
            "\uc885\ubaa9\uc0c1\uc138",
            "\uc885\ubaa9\ud31d\uc5c5",
            "\uc0c1\uc138\ud31d\uc5c5",
            "\uc0c1\uc138\ud654\uba74",
            "\uc0c1\uc138\ubaa8\ub2ec",
            "stockdetail",
            "stockmodal",
        ],
    )


def mentions_current_surface(message: str) -> bool:
    return has_any(
        message,
        [
            "\uc774\ud31d\uc5c5",
            "\ud604\uc7ac\ud31d\uc5c5",
            "\uc774\ubaa8\ub2ec",
            "\uc5ec\uae30",
            "thispopup",
            "thismodal",
        ],
    )


def mentions_dashboard_surface(message: str) -> bool:
    return has_any(
        message,
        [
            "\ub300\uc2dc\ubcf4\ub4dc",
            "\ub300\uc2dc\ubcf4\ub4dc\uc5d0\uc11c",
            "\uba54\uc778\ud654\uba74",
            "\uc804\uccb4\ud654\uba74",
            "\ud648\ud654\uba74",
            "dashboard",
        ],
    )


def mentions_dashboard_card_surface(message: str) -> bool:
    return dashboard_section_from(message) is not None and has_any(
        message,
        [
            "\uce74\ub4dc",
            "\uc601\uc5ed",
            "\uc139\uc158",
            "\ud328\ub110",
            "\ube14\ub85d",
            "\ucef4\ud3ec\ub10c\ud2b8",
        ],
    )


def dashboard_section_from(message: str) -> DashboardSectionId | None:
    checks: list[tuple[DashboardSectionId, list[str]]] = [
        ("RECOMMENDATIONS", ["\ucd94\ucc9c", "\ucd94\ucc9c\ub9ac\uc2a4\ud2b8", "recommendation"]),
        ("MARKET", ["\uc2dc\uc7a5", "\uc2dc\uadf8\ub110", "\ub7ad\ud0b9", "\uae09\ub4f1", "\uae09\ub77d", "\uac70\ub798\ub7c9", "etf", "\ucc44\uad8c", "\uae08\ub9ac", "market"]),
        ("ASSET_SUMMARY", ["\uc790\uc0b0", "\ud604\uae08", "\uc218\uc775\ub960", "\ucd1d\ud3c9\uac00", "\ud3c9\uac00\uae08\uc561", "asset", "status"]),
        ("PORTFOLIO", ["\ud3ec\ud2b8\ud3f4\ub9ac\uc624", "\ubcf4\uc720", "\uccb4\uacb0", "\ud3c9\ub2e8", "portfolio", "holding"]),
        ("WATCHLIST", ["\uad00\uc2ec", "\ub0b4\uc885\ubaa9", "\uad00\uc2ec\uc885\ubaa9", "watchlist"]),
    ]
    return next((section for section, terms in checks if has_any(message, terms)), None)


def is_dashboard_composition_request(message: str) -> bool:
    dashboard = mentions_dashboard_surface(message) or mentions_dashboard_card_surface(message)
    section = dashboard_section_from(message)
    if not dashboard:
        return False
    if has_any(message, ["\ub2e4\uc2dc", "\uc0c8\ub85c", "\uc81c\uc678"]) and section == "RECOMMENDATIONS":
        return False
    return has_composition_modifier(message) and (
        section is not None or composition_operation_from(message) in ("CHANGE_DENSITY", "CHANGE_COPY_MODE")
    )


def composition_slot_from(message: str) -> ComponentSlotId | None:
    checks: list[tuple[ComponentSlotId, list[str]]] = [
        ("PRICE_CHART", ["\ucc28\ud2b8", "\uadf8\ub798\ud504", "chart"]),
        ("PRICE_SUMMARY", ["\uac00\uaca9", "\ud604\uc7ac\uac00", "\uc2dc\uc138", "price"]),
        ("NEWS_LIST", ["\ub274\uc2a4\ubaa9\ub85d", "\uae30\uc0ac\ubaa9\ub85d", "newslist"]),
        ("NEWS_IMPACT", ["\ub274\uc2a4", "\uae30\uc0ac", "news"]),
        ("FINANCIAL_METRICS", ["\uc7ac\ubb34", "\ud380\ub354\uba58\ud138", "\ubc30\ub2f9", "per", "pbr", "roe"]),
        ("MOMENTUM_METRICS", ["\ubaa8\uba58\ud140", "\ucd94\uc138", "\uac70\ub798\ub7c9", "momentum"]),
        ("HOLDING_CONTEXT", ["\ubcf4\uc720", "\ud3c9\ub2e8", "holding"]),
        ("PROFILE_FIT", ["\ud504\ub85c\ud544", "\ub9de\ucda4", "\uc801\ud569", "profile"]),
        ("ACTION_BUTTONS", ["\uc561\uc158", "\ubc84\ud2bc", "\uc8fc\ubb38", "action", "button"]),
        ("DATA_NOTICE", ["\uc548\ub0b4", "\uacf5\uc9c0", "\ubaa8\uc758", "notice"]),
        ("BEGINNER_EXPLANATION", ["\ucd08\ubcf4\uc124\uba85", "\uc26c\uc6b4\uc124\uba85"]),
        ("AI_SUMMARY", ["ai\uc694\uc57d", "\uc694\uc57d", "summary"]),
    ]
    return next((slot for slot, terms in checks if has_any(message, terms)), None)


def composition_operation_from(message: str) -> UIOperation:
    if has_any(
        message,
        [
            "\uc704\ub85c",
            "\uc544\ub798",
            "\uc55e",
            "\ub4a4",
            "\uc21c\uc11c",
            "\uba3c\uc800",
            "\uc62c\ub824",
            "\ub0b4\ub824",
            "reorder",
        ],
    ):
        return "REORDER"
    if has_any(message, ["\ucd08\ubcf4", "\uc27d\uac8c", "\uc26c\uc6b4", "\uc804\ubb38\uac00", "\uace0\uae09", "beginner", "expert"]):
        return "CHANGE_COPY_MODE"
    if has_any(message, ["\uc555\ucd95", "\ucd18\ucd18", "\ucef4\ud329\ud2b8", "\uac04\ub2e8", "compact", "simple"]):
        return "CHANGE_DENSITY"
    if has_any(message, ["\ub9cc\ub4e4", "\uc0dd\uc131", "\uc0c8\ub85c", "generate"]):
        return "GENERATE_BLOCK"
    return "SHOW_HIDE"


def has_composition_modifier(message: str) -> bool:
    return has_any(
        message,
        [
            "\ucd08\ubcf4",
            "\uc27d\uac8c",
            "\uc26c\uc6b4",
            "\uc804\ubb38\uac00",
            "\uace0\uae09",
            "\uc555\ucd95",
            "\ucd18\ucd18",
            "\ucef4\ud329\ud2b8",
            "\uac04\ub2e8",
            "\uc704\ub85c",
            "\uc544\ub798",
            "\uc21c\uc11c",
            "\uc62c\ub824",
            "\ub0b4\ub824",
            "\uc228\uaca8",
            "\uac10\ucdb0",
            "\ube7c",
            "\uc5c6\uc560",
            "\uc81c\uac70",
            "\ubcf4\uc5ec",
            "\ub123\uc5b4",
            "\ucd94\uac00",
            "\ud45c\uc2dc",
            "\ubc14\uafd4",
            "\ubcc0\uacbd",
            "\uc218\uc815",
            "beginner",
            "expert",
            "compact",
            "reorder",
        ],
    )


def is_composition_request(message: str, snapshot: AIStateSnapshot) -> bool:
    if is_dashboard_composition_request(message):
        return True
    slot = composition_slot_from(message)
    operation = composition_operation_from(message)
    surface_targeted = mentions_stock_detail_surface(message) or (
        mentions_current_surface(message) and active_stock_detail(snapshot)
    )
    if not surface_targeted and layout_from(message):
        return False
    if not surface_targeted and has_any(message, ["\ub7ad\ud0b9", "\uc2dc\uc7a5", "\uae09\ub4f1", "\uae09\ub77d"]):
        return False
    if surface_targeted and has_composition_modifier(message) and (
        slot or operation != "SHOW_HIDE"
    ):
        return True
    return bool(slot and has_composition_modifier(message))


def resolve_ui_scope(message: str, snapshot: AIStateSnapshot) -> UIScopeDecision:
    operation = composition_operation_from(message)
    slot = composition_slot_from(message)
    dashboard_section = dashboard_section_from(message)
    explicit_stock_detail = mentions_stock_detail_surface(message)
    current_stock_detail = mentions_current_surface(message) and active_stock_detail(snapshot)
    implicit_dashboard_card = mentions_dashboard_card_surface(message)
    dashboard = mentions_dashboard_surface(message) or implicit_dashboard_card
    slot_for_scope = slot if operation in ("REORDER", "SHOW_HIDE", "GENERATE_BLOCK") else None

    if dashboard and (explicit_stock_detail or current_stock_detail):
        return UIScopeDecision(
            scope="GLOBAL_DASHBOARD",
            operation=operation,
            confidence=0.35,
            requiresClarification=True,
            reason="dashboard and modal scope both mentioned",
        )

    if dashboard:
        return UIScopeDecision(
            scope="DASHBOARD_SECTION" if dashboard_section else "GLOBAL_DASHBOARD",
            dashboardSection=dashboard_section,
            operation=operation,
            confidence=0.86 if dashboard_section else 0.72,
            requiresClarification=False,
            reason="implicit dashboard card surface resolved" if implicit_dashboard_card else "dashboard surface resolved",
        )

    if explicit_stock_detail or current_stock_detail:
        return UIScopeDecision(
            scope="SLOT" if slot_for_scope else "MODAL.STOCK_DETAIL",
            surface="MODAL.STOCK_DETAIL",
            slot=slot_for_scope,
            operation=operation,
            confidence=0.92 if explicit_stock_detail else 0.82,
            requiresClarification=False,
            reason="stock detail surface resolved",
        )

    if slot:
        return UIScopeDecision(
            scope="SLOT",
            slot=slot,
            operation=operation,
            confidence=0.42,
            requiresClarification=True,
            reason="slot was mentioned without a surface",
        )

    return UIScopeDecision(
        scope="GLOBAL_DASHBOARD" if dashboard else "MODAL.STOCK_DETAIL",
        operation=operation,
        confidence=0.25,
        requiresClarification=True,
        reason="ui edit scope is ambiguous",
    )


def copy_mode_for_profile(profile: UserProfile) -> UICopyMode:
    if profile.skillLevel == "BEGINNER":
        return "BEGINNER"
    if profile.skillLevel == "EXPERT":
        return "EXPERT"
    return "BALANCED"


def copy_mode_from(message: str, profile: UserProfile) -> UICopyMode:
    if has_any(message, ["\ucd08\ubcf4", "\uc27d\uac8c", "\uc26c\uc6b4", "beginner"]):
        return "BEGINNER"
    if has_any(message, ["\uc804\ubb38\uac00", "\uace0\uae09", "\ucd08\uc2e0", "expert"]):
        return "EXPERT"
    return copy_mode_for_profile(profile)


def density_for_profile(profile: UserProfile) -> UIDensity:
    if profile.uiDensity == "SIMPLE":
        return "SIMPLE"
    if profile.uiDensity == "DETAILED":
        return "COMPACT"
    return "NORMAL"


def density_from(message: str, profile: UserProfile) -> UIDensity:
    if has_any(message, ["\uc555\ucd95", "\ucd18\ucd18", "\ucef4\ud329\ud2b8", "compact"]):
        return "COMPACT"
    if has_any(message, ["\uac04\ub2e8", "\ud06c\uac8c", "simple"]):
        return "SIMPLE"
    return density_for_profile(profile)


def visible_slots_for_copy_mode(copy_mode: UICopyMode) -> list[ComponentSlotId]:
    if copy_mode == "BEGINNER":
        return BEGINNER_STOCK_DETAIL_SLOTS
    if copy_mode == "EXPERT":
        return EXPERT_STOCK_DETAIL_SLOTS
    return BALANCED_STOCK_DETAIL_SLOTS


def visible_slots_for_profile(profile: UserProfile) -> list[ComponentSlotId]:
    return visible_slots_for_copy_mode(copy_mode_for_profile(profile))


def unique_known_slots(slots: list[str] | None, fallback: list[ComponentSlotId]) -> list[ComponentSlotId]:
    seen: set[str] = set()
    result: list[ComponentSlotId] = []
    for slot in slots or []:
        if slot in STOCK_DETAIL_SLOT_ORDER and slot not in seen:
            result.append(slot)  # type: ignore[arg-type]
            seen.add(slot)
    return result or fallback


def existing_stock_detail_composition(snapshot: AIStateSnapshot) -> dict | None:
    if not snapshot.componentCompositions:
        return None
    composition = snapshot.componentCompositions.get("MODAL.STOCK_DETAIL")
    return composition if isinstance(composition, dict) else None


def move_slot_after_summary(order: list[ComponentSlotId], slot: ComponentSlotId) -> list[ComponentSlotId]:
    cleaned = [item for item in order if item != slot]
    if slot == "PRICE_SUMMARY":
        return cleaned
    try:
        index = cleaned.index("PRICE_SUMMARY") + 1
    except ValueError:
        index = 0
    return cleaned[:index] + [slot] + cleaned[index:]


def wants_hide(message: str) -> bool:
    return has_any(message, ["\uc228\uaca8", "\uac10\ucdb0", "\ube7c", "\uc5c6\uc560", "\uc81c\uac70", "hide", "remove"])


def build_component_composition(
    snapshot: AIStateSnapshot,
    scope_decision: UIScopeDecision,
    message: str,
) -> ComponentComposition:
    profile = snapshot.profile
    existing = existing_stock_detail_composition(snapshot)
    fallback_visible = visible_slots_for_profile(profile)
    order = unique_known_slots(
        existing.get("slotOrder") if existing else None,
        STOCK_DETAIL_SLOT_ORDER,
    )
    visible = unique_known_slots(
        existing.get("visibleSlots") if existing else None,
        fallback_visible,
    )
    density: UIDensity = existing.get("density") if existing and existing.get("density") in ("SIMPLE", "NORMAL", "COMPACT") else density_for_profile(profile)  # type: ignore[assignment]
    copy_mode: UICopyMode = existing.get("copyMode") if existing and existing.get("copyMode") in ("BEGINNER", "BALANCED", "EXPERT") else copy_mode_for_profile(profile)  # type: ignore[assignment]

    if scope_decision.operation == "CHANGE_COPY_MODE":
        copy_mode = copy_mode_from(message, profile)
        visible = visible_slots_for_copy_mode(copy_mode)
    elif scope_decision.operation == "CHANGE_DENSITY":
        density = density_from(message, profile)
    elif scope_decision.slot:
        slot = scope_decision.slot
        if scope_decision.operation == "REORDER":
            order = move_slot_after_summary(order, slot)
            if slot not in visible:
                visible = [*visible, slot]
        elif scope_decision.operation == "SHOW_HIDE":
            if wants_hide(message):
                visible = [item for item in visible if item not in (slot, "DATA_NOTICE")]
            elif slot not in visible:
                visible = [*visible, slot]

    if "DATA_NOTICE" not in visible:
        visible = [*visible, "DATA_NOTICE"]

    ordered_with_missing = [*order, *[slot for slot in STOCK_DETAIL_SLOT_ORDER if slot not in order]]
    return ComponentComposition(
        surface="MODAL.STOCK_DETAIL",
        scopeDecision=scope_decision,
        slotOrder=ordered_with_missing,
        visibleSlots=unique_known_slots(visible, fallback_visible),
        density=density,
        copyMode=copy_mode,
        reason="scope-checked stock detail composition",
    )


def move_section(order: list[DashboardSectionId], section: DashboardSectionId, message: str) -> list[DashboardSectionId]:
    cleaned = [item for item in order if item != section]
    if has_any(message, ["\uc544\ub798", "\ub4a4", "\ub0b4\ub824", "\ub9c8\uc9c0\ub9c9"]):
        return [*cleaned, section]
    return [section, *cleaned]


def build_dashboard_personalization(
    snapshot: AIStateSnapshot,
    scope_decision: UIScopeDecision,
    message: str,
) -> UIPersonalization:
    fallback = snapshot.uiPersonalization or build_ui_personalization(snapshot, message)
    section_order = list(fallback.sectionOrder)
    visible_sections = list(fallback.visibleSections)
    section = scope_decision.dashboardSection

    if scope_decision.operation == "REORDER" and section:
        section_order = move_section(section_order, section, message)
        if section not in visible_sections:
            visible_sections.append(section)
    elif scope_decision.operation == "SHOW_HIDE" and section:
        if wants_hide(message):
            visible_sections = [item for item in visible_sections if item != section]
        elif section not in visible_sections:
            visible_sections.append(section)

    density = fallback.density
    if scope_decision.operation == "CHANGE_DENSITY":
        density = density_from(message, snapshot.profile)
    section_emphasis = section_emphasis_from(message, snapshot)

    if not visible_sections:
        visible_sections = list(DASHBOARD_SECTIONS)

    return UIPersonalization(
        sectionOrder=[*section_order, *[section for section in DASHBOARD_SECTIONS if section not in section_order]],
        visibleSections=[section for section in visible_sections if section in DASHBOARD_SECTIONS],
        density=density,
        fontScale=fallback.fontScale,
        accentTone=accent_tone_from(message, fallback.accentTone),
        backgroundTone=background_tone_from(message, snapshot),
        cardTone=card_tone_from(message, snapshot),
        sectionEmphasis=section_emphasis,
        highContrast=fallback.highContrast,
        reason="scope-checked dashboard personalization",
    )


def actionable_intents(message: str, snapshot: AIStateSnapshot) -> list[tuple[str, str]]:
    stock = find_stock_by_text(snapshot, message)
    intents: list[tuple[str, str]] = []
    composition_request = is_composition_request(message, snapshot)

    def add(route: str) -> None:
        label = ACTION_LABELS[route]
        if route not in [intent_route for intent_route, _ in intents]:
            intents.append((route, label))

    if has_clean_any(message, ["비교"]):
        add("comparison_worker")
    if has_clean_any(message, ["관심"]):
        add("watchlist_worker")
    if has_clean_any(message, ["추천"]) and has_clean_any(message, ["다시", "새로", "제외", "빼"]):
        add("recommendation_worker")
    if has_clean_any(message, ["포트폴리오", "내자산"]):
        add("portfolio_worker")
    if has_clean_any(message, ["랭킹", "급등", "급락", "거래량"]) and not is_tab_navigation_request(message):
        add("market_worker")
    if has_clean_any(message, ["위험", "리스크"]):
        add("risk_worker")

    if is_tab_navigation_request(message) and not composition_request:
        add("navigation_worker")
    if theme_id_from(message) and not composition_request:
        add("theme_worker")
    if font_scale_from(message) and not composition_request:
        add("font_worker")
    if is_view_mode_request(message):
        add("view_mode_worker")

    if "비교" in message:
        add("comparison_worker")
    if "관심" in message:
        add("watchlist_worker")
    if "추천" in message and ("다시" in message or "새로" in message or "제외" in message or "빼" in message):
        add("recommendation_worker")
    if "포트폴리오" in message or "내 자산" in message:
        add("portfolio_worker")
    if "랭킹" in message or "시장" in message or "급등" in message or "급락" in message or "거래량" in message:
        add("market_worker")
    if "위험" in message or "리스크" in message:
        add("risk_worker")
    if trade_side_from(message):
        add("trade_worker")
    if is_stock_detail_request(message, stock) and not is_view_mode_request(message):
        add("stock_detail_worker")

    return intents


def clamp_score(value: float) -> int:
    return max(0, min(100, round(value)))


def risk_profile_match(stock: StockSnapshot, profile: UserProfile) -> float:
    if profile.riskProfile == "SAFE":
        if stock.riskLevel == "LOW":
            return 100
        if stock.riskLevel == "MEDIUM":
            return 62
        return 18
    if profile.riskProfile == "AGGRESSIVE":
        return stock.momentumScore * 0.7 + stock.newsMomentumScore * 0.3
    return 58 if stock.riskLevel == "HIGH" else 88 if stock.riskLevel == "MEDIUM" else 78


def horizon_match(stock: StockSnapshot, profile: UserProfile) -> float:
    if profile.investmentHorizon == "SHORT":
        return stock.momentumScore * 0.45 + stock.newsMomentumScore * 0.35 + stock.volumeSpikeScore * 0.2
    if profile.investmentHorizon == "LONG":
        return stock.fundamentalScore * 0.4 + stock.stabilityScore * 0.4 + stock.dividendScore * 0.2
    return stock.momentumScore * 0.45 + stock.fundamentalScore * 0.35 + stock.stabilityScore * 0.2


def sector_match(stock: StockSnapshot, profile: UserProfile) -> float:
    if stock.sector in profile.interestedSectors:
        return 100
    if stock.assetType == "ETF" and "ETF" in profile.interestedSectors:
        return 92
    if any(tag in profile.interestedSectors for tag in stock.tags):
        return 74
    return 42


def skill_suitability(stock: StockSnapshot, profile: UserProfile) -> int:
    if profile.skillLevel == "BEGINNER":
        etf_bonus = 16 if stock.assetType == "ETF" else 0
        return clamp_score(stock.stabilityScore * 0.7 + (100 - stock.volatilityScore) * 0.3 + etf_bonus)
    if profile.skillLevel == "EXPERT":
        return clamp_score(stock.momentumScore * 0.45 + stock.volumeSpikeScore * 0.25 + stock.volatilityScore * 0.3)
    return clamp_score(stock.fundamentalScore * 0.35 + stock.momentumScore * 0.35 + stock.stabilityScore * 0.3)


def stability_or_growth_bias(stock: StockSnapshot, profile: UserProfile) -> float:
    if profile.riskProfile == "AGGRESSIVE":
        return stock.momentumScore * 0.7 + stock.newsMomentumScore * 0.3
    if profile.riskProfile == "SAFE":
        return stock.stabilityScore * 0.75 + stock.dividendScore * 0.25
    return stock.stabilityScore * 0.5 + stock.momentumScore * 0.5


def reason_for(stock: StockSnapshot, profile: UserProfile, score: int) -> str:
    if stock.sector in profile.interestedSectors:
        sector = f"{stock.sector} 관심 섹터와 맞습니다."
    elif stock.assetType == "ETF":
        sector = "ETF를 통해 분산 노출을 줄 수 있습니다."
    else:
        sector = f"{stock.sector} 섹터의 보조 후보입니다."

    if profile.riskProfile == "SAFE":
        risk = "안정성과 변동성을 우선 반영했습니다."
    elif profile.riskProfile == "AGGRESSIVE":
        risk = "모멘텀과 뉴스 반응을 더 크게 반영했습니다."
    else:
        risk = "재무와 모멘텀의 균형을 반영했습니다."

    return f"{sector} {risk} 데모 적합도는 {score}점입니다."


def profile_fit_reason(stock: StockSnapshot, profile: UserProfile) -> str:
    if profile.skillLevel == "BEGINNER":
        if stock.assetType == "ETF":
            return "여러 종목에 나누어 투자하는 구조라 초보자 화면에서 설명하기 쉽습니다."
        return "익숙한 대형주 중심으로 쉬운 설명을 제공할 수 있습니다."
    if profile.skillLevel == "EXPERT":
        return "거래량, 모멘텀, 변동성 정보를 함께 확인하기 좋은 종목입니다."
    return "차트, 뉴스, 재무 정보를 균형 있게 보여주기 좋은 종목입니다."


def key_risks(stock: StockSnapshot) -> list[str]:
    risks: list[str] = []
    if stock.volatilityScore >= 70:
        risks.append("단기 가격 변동성이 큽니다.")
    if stock.fundamentalScore < 55:
        risks.append("재무 안정성 점수는 높지 않습니다.")
    if stock.newsMomentumScore >= 75:
        risks.append("뉴스와 테마에 따른 가격 반응이 커질 수 있습니다.")
    if stock.assetType == "ETF":
        risks.append("기초 지수나 테마 방향성에 영향을 받습니다.")
    if not risks:
        risks.append("시장 전체 변동성은 항상 확인해야 합니다.")
    return risks[:3]


def calculate_recommendations(
    snapshot: AIStateSnapshot,
    excluded_symbols: list[str] | None = None,
    count: int = 5,
) -> list[Recommendation]:
    excluded = set(excluded_symbols or [])
    profile = snapshot.profile
    scored: list[Recommendation] = []

    for stock in snapshot.stocks:
        if stock.symbol in excluded:
            continue
        fit_score = clamp_score(
            risk_profile_match(stock, profile) * 0.25
            + horizon_match(stock, profile) * 0.15
            + sector_match(stock, profile) * 0.15
            + skill_suitability(stock, profile) * 0.1
            + stock.fundamentalScore * 0.15
            + stock.momentumScore * 0.1
            + stability_or_growth_bias(stock, profile) * 0.1
        )
        scored.append(
            Recommendation(
                rank=0,
                symbol=stock.symbol,
                fitScore=fit_score,
                riskLevel=stock.riskLevel,
                reason=reason_for(stock, profile, fit_score),
                profileFitReason=profile_fit_reason(stock, profile),
                keyRisks=key_risks(stock),
            )
        )

    return [
        recommendation.model_copy(update={"rank": index + 1})
        for index, recommendation in enumerate(
            sorted(scored, key=lambda item: item.fitScore, reverse=True)[:count]
        )
    ]


def infer_router_decision(message: str, snapshot: AIStateSnapshot) -> RouterDecision:
    stock = find_stock_by_text(snapshot, message)
    all_stocks = find_all_stocks_by_text(snapshot, message)
    sub_tab_match = dashboard_sub_tab_from(message)
    layout = layout_from(message)
    side = trade_side_from(message)
    quantity = quantity_from(message)
    intents = actionable_intents(message, snapshot)
    composition_request = is_composition_request(message, snapshot)
    if composition_request and (mentions_dashboard_surface(message) or mentions_dashboard_card_surface(message)):
        intents = [intent for intent in intents if intent[0] != "market_worker"]
    explicit_multi_action = has_any(message, ["그리고", "하고", "또", "도"])
    explicit_multi_action = explicit_multi_action or has_clean_any(message, ["그리고", "동시에", "같이", "한번에", "하고나서"])
    if any(route == "view_mode_worker" for route, _ in intents) and not explicit_multi_action:
        intents = [
            intent
            for intent in intents
            if intent[0]
            not in ("navigation_worker", "portfolio_worker", "watchlist_worker", "market_worker", "scope_resolver")
        ]
    if any(route == "navigation_worker" for route, _ in intents):
        intents = [
            intent
            for intent in intents
            if intent[0] not in ("portfolio_worker", "watchlist_worker", "market_worker")
        ]

    if len(intents) > 1:
        return RouterDecision(
            route="clarify_worker",
            clarificationOptions=[label for _, label in intents],
            reason=f"multi_intent:{','.join(route for route, _ in intents)}",
        )

    view_mode = view_mode_from(message)
    composition_has_supported_view_scope = bool(
        view_mode
        and (app_tab_from(message) or has_any(message, ["전체", "앱", "전역", "모든"]))
    )
    if composition_request and not composition_has_supported_view_scope:
        return RouterDecision(
            route="clarify_worker",
            clarificationOptions=["보기 모드 변경", "정보량 조절", "테마 변경", "글자 크기 변경", "탭 이동"],
            reason="unsupported_ui_scope",
        )

    if is_view_mode_request(message) and view_mode:
        return RouterDecision(
            route="view_mode_worker",
            viewScope=view_scope_from(message, snapshot),
            viewMode=view_mode,
            reason="view mode keyword",
        )

    if is_tab_navigation_request(message):
        return RouterDecision(
            route="navigation_worker",
            activeTab=sub_tab_match[0] if sub_tab_match else app_tab_from(message),
            activeSubTab=sub_tab_match[1] if sub_tab_match else None,
            reason="tab navigation keyword",
        )

    theme_id = theme_id_from(message)
    if theme_id:
        return RouterDecision(route="theme_worker", themeId=theme_id, reason="theme keyword")

    font_scale = font_scale_from(message)
    if font_scale:
        return RouterDecision(route="font_worker", fontScale=font_scale, reason="font keyword")

    intent_routes = [route for route, _ in intents]
    if "comparison_worker" in intent_routes:
        return RouterDecision(
            route="comparison_worker",
            symbols=[stock.symbol for stock in all_stocks[:3]],
            reason="comparison keyword",
        )

    if "watchlist_worker" in intent_routes:
        watchlist_action = "SHOW"
        if stock and has_clean_any(message, ["해제", "제거", "빼", "삭제", "remove"]):
            watchlist_action = "REMOVE"
        elif stock:
            watchlist_action = "ADD"
        return RouterDecision(
            route="watchlist_worker",
            symbol=stock.symbol if stock else None,
            watchlistAction=watchlist_action,
            reason="watchlist keyword",
        )

    if "recommendation_worker" in intent_routes:
        return RouterDecision(
            route="recommendation_worker",
            symbol=stock.symbol if stock else None,
            reason="recommendation refresh keyword",
        )

    if "portfolio_worker" in intent_routes:
        return RouterDecision(route="portfolio_worker", reason="portfolio keyword")

    if "market_worker" in intent_routes:
        return RouterDecision(
            route="market_worker",
            rankingType=ranking_type_from(message),
            reason="market keyword",
        )

    if "risk_worker" in intent_routes:
        return RouterDecision(
            route="risk_worker",
            symbol=stock.symbol if stock else snapshot.recentStockSymbol,
            reason="risk keyword",
        )

    if "비교" in message:
        return RouterDecision(
            route="comparison_worker",
            symbols=[stock.symbol for stock in all_stocks[:3]],
            reason="comparison keyword",
        )

    if "관심" in message:
        watchlist_action = "SHOW"
        if stock and ("해제" in message or "삭제" in message or "제거" in message or "빼" in message or "remove" in message.lower()):
            watchlist_action = "REMOVE"
        elif stock:
            watchlist_action = "ADD"
        return RouterDecision(
            route="watchlist_worker",
            symbol=stock.symbol if stock else None,
            watchlistAction=watchlist_action,
            reason="watchlist keyword",
        )

    if "추천" in message and ("다시" in message or "새로" in message or "제외" in message or "빼" in message):
        return RouterDecision(
            route="recommendation_worker",
            symbol=stock.symbol if stock else None,
            reason="recommendation refresh keyword",
        )

    if "포트폴리오" in message or "내 자산" in message:
        return RouterDecision(route="portfolio_worker", reason="portfolio keyword")

    if "랭킹" in message or "시장" in message or "급등" in message or "급락" in message:
        return RouterDecision(
            route="market_worker",
            rankingType=ranking_type_from(message),
            reason="market keyword",
        )

    if "위험" in message or "리스크" in message:
        return RouterDecision(
            route="risk_worker",
            symbol=stock.symbol if stock else snapshot.recentStockSymbol,
            reason="risk keyword",
        )

    if side:
        return RouterDecision(
            route="trade_worker",
            symbol=stock.symbol if stock else None,
            tradeSide=side,
            quantity=quantity,
            reason="trade keyword",
        )

    if is_stock_detail_request(message, stock):
        return RouterDecision(
            route="stock_detail_worker",
            symbol=stock.symbol,
            reason="stock detail keyword",
        )

    return RouterDecision(route="fallback_worker", reason="no route matched")
