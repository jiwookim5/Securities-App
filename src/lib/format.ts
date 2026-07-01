import type { LayoutPreset, StockMock } from "@/types/domain";

export function formatKRW(value: number) {
  return `${Math.round(value).toLocaleString("ko-KR")}원`;
}

export function formatCompactKRW(value: number) {
  if (value >= 1_0000_0000_0000) {
    return `${(value / 1_0000_0000_0000).toFixed(1)}조`;
  }
  if (value >= 1_0000_0000) {
    return `${(value / 1_0000_0000).toFixed(1)}억`;
  }
  return formatKRW(value);
}

export function formatPercent(value: number) {
  const sign = value > 0 ? "+" : "";
  return `${sign}${value.toFixed(2)}%`;
}

export function riskLabel(risk: StockMock["riskLevel"]) {
  if (risk === "LOW") return "낮음";
  if (risk === "MEDIUM") return "중간";
  return "높음";
}

export function presetLabel(preset: LayoutPreset) {
  const labels: Record<LayoutPreset, string> = {
    BEGINNER_SAFE: "초보자 안정형",
    BEGINNER_GROWTH: "초보자 성장형",
    BALANCED_DASHBOARD: "균형형 대시보드",
    NEWS_MOMENTUM: "뉴스 모멘텀",
    FUNDAMENTAL_INVESTOR: "기본적 분석형",
    EXPERT_TRADING: "전문가 트레이딩",
  };
  return labels[preset];
}

export function profileLabel(value: string) {
  const labels: Record<string, string> = {
    BEGINNER: "초보자",
    INTERMEDIATE: "중급자",
    EXPERT: "전문가",
    SAFE: "안정형",
    BALANCED: "균형형",
    AGGRESSIVE: "공격형",
    SHORT: "단기",
    MID: "중기",
    LONG: "장기",
    SIMPLE: "간단히",
    NORMAL: "보통",
    DETAILED: "자세히",
    DEFAULT: "기본",
    LARGE_TEXT: "큰 글자",
    HIGH_CONTRAST: "고대비",
  };
  return labels[value] ?? value;
}
