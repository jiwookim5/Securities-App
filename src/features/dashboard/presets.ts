import type { LayoutPreset, UserProfile } from "@/types/domain";

export type PresetConfig = {
  id: LayoutPreset;
  label: string;
  theme: "light" | "dark";
  density: "low" | "medium" | "high";
  briefTone: string;
};

export const presetConfigs: Record<LayoutPreset, PresetConfig> = {
  BEGINNER_SAFE: {
    id: "BEGINNER_SAFE",
    label: "Beginner Safe",
    theme: "light",
    density: "low",
    briefTone: "쉬운 설명과 낮은 정보 밀도",
  },
  BEGINNER_GROWTH: {
    id: "BEGINNER_GROWTH",
    label: "Beginner Growth",
    theme: "light",
    density: "medium",
    briefTone: "성장 테마와 쉬운 차트",
  },
  BALANCED_DASHBOARD: {
    id: "BALANCED_DASHBOARD",
    label: "Balanced Dashboard",
    theme: "light",
    density: "medium",
    briefTone: "추천, 시장, 포트폴리오 균형",
  },
  NEWS_MOMENTUM: {
    id: "NEWS_MOMENTUM",
    label: "News Momentum",
    theme: "light",
    density: "medium",
    briefTone: "뉴스와 거래량 중심",
  },
  FUNDAMENTAL_INVESTOR: {
    id: "FUNDAMENTAL_INVESTOR",
    label: "Fundamental Investor",
    theme: "light",
    density: "medium",
    briefTone: "재무와 배당 중심",
  },
  EXPERT_TRADING: {
    id: "EXPERT_TRADING",
    label: "Expert Trading",
    theme: "dark",
    density: "high",
    briefTone: "고밀도 테이블과 빠른 액션",
  },
};

export function resolveDefaultPreset(profile: UserProfile): LayoutPreset {
  if (profile.skillLevel === "EXPERT") return "EXPERT_TRADING";
  if (
    profile.investmentHorizon === "LONG" &&
    (profile.preferredInfoTypes.includes("FINANCIALS") ||
      profile.preferredInfoTypes.includes("DIVIDEND"))
  ) {
    return "FUNDAMENTAL_INVESTOR";
  }
  if (
    profile.investmentHorizon === "SHORT" &&
    (profile.preferredInfoTypes.includes("NEWS") || profile.preferredInfoTypes.includes("CHART"))
  ) {
    return "NEWS_MOMENTUM";
  }
  if (profile.skillLevel === "BEGINNER" && profile.riskProfile === "SAFE") {
    return "BEGINNER_SAFE";
  }
  if (profile.skillLevel === "BEGINNER") {
    return "BEGINNER_GROWTH";
  }
  return "BALANCED_DASHBOARD";
}
