import type {
  AppTabId,
  AppThemeId,
  DashboardSubTabId,
  DynamicUIState,
  InformationDensity,
  InvestmentRiskMode,
  SkillMode,
  UserProfile,
  ViewMode,
} from "@/types/domain";

export const appTabs: { id: AppTabId; label: string; shortLabel: string }[] = [
  { id: "ASSET_SUMMARY", label: "자산 현황", shortLabel: "자산" },
  { id: "PORTFOLIO", label: "포트폴리오", shortLabel: "포트폴리오" },
  { id: "RECOMMENDATIONS", label: "추천", shortLabel: "추천" },
  { id: "WATCHLIST", label: "관심", shortLabel: "관심" },
  { id: "MARKET", label: "시장", shortLabel: "시장" },
];

export const appSubTabs: Record<
  AppTabId,
  { id: DashboardSubTabId; label: string; description: string }[]
> = {
  ASSET_SUMMARY: [
    { id: "ASSET_SUMMARY.SUMMARY", label: "현황", description: "총 평가금액, 현금, 보유 평가금액, 총 수익률" },
    { id: "ASSET_SUMMARY.ALLOCATION", label: "배분", description: "현금, 보유, 섹터 비중" },
    { id: "ASSET_SUMMARY.PERFORMANCE", label: "성과", description: "수익률 흐름과 변동" },
  ],
  PORTFOLIO: [
    { id: "PORTFOLIO.HOLDINGS", label: "보유", description: "보유 종목과 비중" },
    { id: "PORTFOLIO.TRADES", label: "체결", description: "가상 매수와 매도 기록" },
    { id: "PORTFOLIO.DIAGNOSIS", label: "진단", description: "현금 비중과 집중도" },
  ],
  RECOMMENDATIONS: [
    { id: "RECOMMENDATIONS.PICKS", label: "추천", description: "현재 프로필 기준 후보 8개" },
    { id: "RECOMMENDATIONS.POPULAR", label: "인기", description: "거래량, 뉴스, 모멘텀이 몰린 종목" },
    { id: "RECOMMENDATIONS.RATIONALE", label: "근거", description: "추천 기준과 점수" },
    { id: "RECOMMENDATIONS.EXCLUDED", label: "제외", description: "추천에서 제외한 종목" },
  ],
  WATCHLIST: [
    { id: "WATCHLIST.LIST", label: "목록", description: "관심 종목 목록" },
    { id: "WATCHLIST.SIGNALS", label: "신호", description: "가격과 모멘텀 변화" },
    { id: "WATCHLIST.NOTES", label: "메모", description: "AI 관찰 이유" },
  ],
  MARKET: [
    { id: "MARKET.STOCKS", label: "주식", description: "급등, 급락, 거래량" },
    { id: "MARKET.ETF", label: "ETF", description: "ETF 흐름" },
    { id: "MARKET.BONDS", label: "채권", description: "금리와 채권 신호" },
    { id: "MARKET.RANKING", label: "랭킹", description: "시장 상위 순위" },
  ],
};

export const defaultSubTabs: Record<AppTabId, DashboardSubTabId> = {
  ASSET_SUMMARY: "ASSET_SUMMARY.SUMMARY",
  PORTFOLIO: "PORTFOLIO.HOLDINGS",
  RECOMMENDATIONS: "RECOMMENDATIONS.PICKS",
  WATCHLIST: "WATCHLIST.LIST",
  MARKET: "MARKET.STOCKS",
};

export function isSubTabForTab(tab: AppTabId, subTab: DashboardSubTabId | undefined) {
  return Boolean(subTab && appSubTabs[tab].some((item) => item.id === subTab));
}

export const appThemes: Record<
  AppThemeId,
  {
    label: string;
    description: string;
    className: string;
    backdropClassName: string;
    cardClassName: string;
    accentClassName: string;
    mutedClassName: string;
    isDark?: boolean;
  }
> = {
  CALM_BLUE: {
    label: "Calm Blue",
    description: "차분한 기본 금융 화면",
    className: "bg-[oklch(97%_0.014_246)] text-slate-950",
    backdropClassName:
      "bg-[linear-gradient(155deg,rgba(42,101,255,0.10)_0%,transparent_30%),linear-gradient(18deg,rgba(0,137,109,0.08)_4%,transparent_38%),linear-gradient(180deg,oklch(98%_0.012_246)_0%,oklch(94%_0.018_172)_50%,oklch(95%_0.012_255)_100%)]",
    cardClassName:
      "border-slate-200/70 bg-white/82 shadow-[0_24px_70px_rgba(35,67,120,0.12)]",
    accentClassName: "bg-[#245bff] text-white",
    mutedClassName: "bg-[#eef4ff] text-[#263f73]",
  },
  SOFT_GREEN: {
    label: "Soft Green",
    description: "안정형 사용자에게 맞는 낮은 대비의 그린",
    className: "bg-[oklch(96.7%_0.024_158)] text-emerald-950",
    backdropClassName:
      "bg-[linear-gradient(160deg,rgba(7,126,91,0.12)_0%,transparent_32%),linear-gradient(28deg,rgba(110,136,70,0.08)_8%,transparent_40%),linear-gradient(180deg,oklch(97%_0.024_158)_0%,oklch(94%_0.030_151)_48%,oklch(95%_0.018_120)_100%)]",
    cardClassName:
      "border-emerald-100/90 bg-[rgba(253,255,251,0.86)] shadow-[0_24px_68px_rgba(20,105,82,0.12)]",
    accentClassName: "bg-[#08785d] text-white",
    mutedClassName: "bg-emerald-50 text-emerald-800",
  },
  WARM_IVORY: {
    label: "Warm Ivory",
    description: "초보자 화면에 어울리는 따뜻한 아이보리",
    className: "bg-[oklch(96.5%_0.026_78)] text-stone-950",
    backdropClassName:
      "bg-[linear-gradient(150deg,rgba(139,96,48,0.12)_0%,transparent_32%),linear-gradient(30deg,rgba(201,146,64,0.12)_0%,transparent_42%),linear-gradient(180deg,oklch(97%_0.025_82)_0%,oklch(93.5%_0.032_76)_54%,oklch(96%_0.020_93)_100%)]",
    cardClassName:
      "border-stone-200/80 bg-[#fffdf7]/88 shadow-[0_24px_68px_rgba(116,81,38,0.13)]",
    accentClassName: "bg-[#7a5730] text-white",
    mutedClassName: "bg-[#fff2d9] text-[#67451f]",
  },
  FOCUS_DARK: {
    label: "Focus Dark",
    description: "전문가 분석에 맞는 저조도 다크 테마",
    className: "bg-[#071019] text-slate-100",
    backdropClassName:
      "bg-[linear-gradient(158deg,rgba(45,212,191,0.10)_0%,transparent_32%),linear-gradient(24deg,rgba(96,165,250,0.10)_0%,transparent_38%),linear-gradient(180deg,#071019_0%,#0a1421_46%,#050a12_100%)]",
    cardClassName:
      "border-slate-700/78 bg-[#0d1828]/88 shadow-[0_28px_74px_rgba(0,0,0,0.42)]",
    accentClassName: "bg-cyan-300 text-slate-950",
    mutedClassName: "bg-slate-800 text-slate-300",
    isDark: true,
  },
};

export const riskModeLabels: Record<InvestmentRiskMode, string> = {
  SAFE: "안정형",
  BALANCED: "균형형",
  AGGRESSIVE: "공격형",
};

export const skillModeLabels: Record<SkillMode, string> = {
  BEGINNER: "초보자",
  INTERMEDIATE: "중급자",
  EXPERT: "전문가",
};

export const densityLabels: Record<InformationDensity, string> = {
  LOW: "정보 적게",
  MEDIUM: "정보 보통",
  HIGH: "정보 많이",
};

type SkillExperienceBase = {
  lens: string;
  summary: string;
  decisionStyle: string;
  cardPattern: string;
  actionHint: string;
  minPrimaryItems: number;
  maxPrimaryItems: number;
  minEvidenceItems: number;
  maxEvidenceItems: number;
  minMetricItems: number;
  maxMetricItems: number;
};

export type SkillExperience = SkillExperienceBase & {
  primaryItemCount: number;
  evidenceCount: number;
  metricCount: number;
  showSparkline: boolean;
  showComparisonVisual: boolean;
  showAdvancedMetrics: boolean;
  showExpertAnalysis: boolean;
};

const densityRank: Record<InformationDensity, number> = {
  LOW: 0,
  MEDIUM: 1,
  HIGH: 2,
};

export const skillExperienceBases: Record<SkillMode, SkillExperienceBase> = {
  BEGINNER: {
    lens: "설명형",
    summary: "핵심 결론, 쉬운 말, 위험 경고만 남겨 판단을 단순하게 만듭니다.",
    decisionStyle: "결론 → 쉬운 이유 → 주의 → 다음 행동",
    cardPattern: "큰 숫자, 상태 배지, 한 줄 설명",
    actionHint: "관심 추가, 상세 보기, 매수 전 재확인",
    minPrimaryItems: 2,
    maxPrimaryItems: 4,
    minEvidenceItems: 1,
    maxEvidenceItems: 3,
    minMetricItems: 0,
    maxMetricItems: 2,
  },
  INTERMEDIATE: {
    lens: "비교형",
    summary: "핵심 지표와 근거를 나란히 비교해서 사용자가 직접 고르게 돕습니다.",
    decisionStyle: "비교 → 근거 → 리스크 → 대안",
    cardPattern: "비교 카드, 지표 2~3개, 장단점",
    actionHint: "근거 보기, 대안 비교, 분할 매수 검토",
    minPrimaryItems: 3,
    maxPrimaryItems: 5,
    minEvidenceItems: 2,
    maxEvidenceItems: 4,
    minMetricItems: 2,
    maxMetricItems: 3,
  },
  EXPERT: {
    lens: "분석형",
    summary: "세부 지표, 반대 근거, 시나리오를 촘촘히 보여 빠른 분석을 돕습니다.",
    decisionStyle: "팩터 → 시나리오 → 반론 → 실행 조건",
    cardPattern: "고밀도 지표, 그래프, 팩터/반론 블록",
    actionHint: "조건 설정, 가격 알림, 리밸런싱 후보 확인",
    minPrimaryItems: 4,
    maxPrimaryItems: 7,
    minEvidenceItems: 3,
    maxEvidenceItems: 5,
    minMetricItems: 3,
    maxMetricItems: 5,
  },
};

export function skillExperience(mode: ViewMode): SkillExperience {
  const base = skillExperienceBases[mode.skillMode];
  const rank = densityRank[mode.density];
  const primaryItemCount = clampNumber(base.minPrimaryItems + rank, base.minPrimaryItems, base.maxPrimaryItems);
  const evidenceCount = clampNumber(base.minEvidenceItems + rank, base.minEvidenceItems, base.maxEvidenceItems);
  const metricCount = clampNumber(base.minMetricItems + rank, base.minMetricItems, base.maxMetricItems);

  return {
    ...base,
    primaryItemCount,
    evidenceCount,
    metricCount,
    showSparkline: mode.skillMode !== "BEGINNER" || mode.density !== "LOW",
    showComparisonVisual: mode.skillMode !== "BEGINNER" || mode.density === "HIGH",
    showAdvancedMetrics: mode.skillMode === "EXPERT" || (mode.skillMode === "INTERMEDIATE" && mode.density === "HIGH"),
    showExpertAnalysis: mode.skillMode === "EXPERT" && mode.density !== "LOW",
  };
}

export function skillModeDescription(mode: ViewMode) {
  const experience = skillExperience(mode);
  return `${experience.lens}: ${experience.summary}`;
}

export function skillModeCardPattern(mode: ViewMode) {
  const experience = skillExperience(mode);
  return `${experience.cardPattern} · ${experience.decisionStyle}`;
}

export function densityFromProfile(profile: UserProfile): InformationDensity {
  if (profile.uiDensity === "SIMPLE") return "LOW";
  if (profile.uiDensity === "DETAILED" || profile.skillLevel === "EXPERT") return "HIGH";
  return "MEDIUM";
}

export function defaultThemeForRisk(riskMode: InvestmentRiskMode, skillMode: SkillMode): AppThemeId {
  if (skillMode === "BEGINNER") return riskMode === "AGGRESSIVE" ? "CALM_BLUE" : "WARM_IVORY";
  if (riskMode === "SAFE") return "SOFT_GREEN";
  if (riskMode === "AGGRESSIVE" && skillMode === "EXPERT") return "FOCUS_DARK";
  return "CALM_BLUE";
}

export function viewModeFromProfile(profile: UserProfile): ViewMode {
  return {
    riskMode: profile.riskProfile,
    skillMode: profile.skillLevel,
    density: densityFromProfile(profile),
  };
}

export function defaultDynamicUIForProfile(profile: UserProfile): DynamicUIState {
  const globalMode = viewModeFromProfile(profile);
  return {
    globalMode,
    componentModes: {},
    themeId: defaultThemeForRisk(globalMode.riskMode, globalMode.skillMode),
    fontScale: profile.accessibilityMode === "LARGE_TEXT" ? "LARGE" : "NORMAL",
  };
}

export function resolveTabMode(dynamicUI: DynamicUIState, tab: AppTabId): ViewMode {
  return {
    ...dynamicUI.globalMode,
    ...dynamicUI.componentModes[tab],
  };
}

export function modeLabel(mode: ViewMode) {
  return `${riskModeLabels[mode.riskMode]} · ${skillModeLabels[mode.skillMode]} · ${densityLabels[mode.density]}`;
}

export function tabLabel(tab: AppTabId) {
  return appTabs.find((item) => item.id === tab)?.label ?? tab;
}

export function subTabLabel(tab: AppTabId, subTab: DashboardSubTabId) {
  return appSubTabs[tab].find((item) => item.id === subTab)?.label ?? subTab;
}

export function densityLimit(mode: ViewMode) {
  return skillExperience(mode).evidenceCount;
}

export function riskFocus(mode: ViewMode) {
  if (mode.riskMode === "SAFE") return "손실 방어, 변동성, 배당과 ETF를 먼저 보여줍니다.";
  if (mode.riskMode === "AGGRESSIVE") return "모멘텀, 거래량, 뉴스 반응처럼 빠른 기회 신호를 먼저 보여줍니다.";
  return "수익과 위험의 균형, 적합도와 분산 효과를 함께 보여줍니다.";
}

export function skillFocus(mode: ViewMode) {
  const experience = skillExperience(mode);
  return `${experience.summary} 화면은 ${experience.decisionStyle} 순서로 구성됩니다.`;
}

function clampNumber(value: number, min: number, max: number) {
  return Math.max(min, Math.min(max, value));
}
