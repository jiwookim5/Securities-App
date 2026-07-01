import type { InformationDensity, Recommendation, StockMock, UserProfile, ViewMode } from "@/types/domain";

function clampScore(value: number) {
  return Math.max(0, Math.min(100, Math.round(value)));
}

function riskProfileMatch(stock: StockMock, profile: UserProfile) {
  if (profile.riskProfile === "SAFE") {
    return stock.riskLevel === "LOW"
      ? 100
      : stock.riskLevel === "MEDIUM"
        ? 62
        : 18;
  }

  if (profile.riskProfile === "AGGRESSIVE") {
    return stock.momentumScore * 0.7 + stock.newsMomentumScore * 0.3;
  }

  return stock.riskLevel === "HIGH" ? 58 : stock.riskLevel === "MEDIUM" ? 88 : 78;
}

function horizonMatch(stock: StockMock, profile: UserProfile) {
  if (profile.investmentHorizon === "SHORT") {
    return stock.momentumScore * 0.45 + stock.newsMomentumScore * 0.35 + stock.volumeSpikeScore * 0.2;
  }
  if (profile.investmentHorizon === "LONG") {
    return stock.fundamentalScore * 0.4 + stock.stabilityScore * 0.4 + stock.dividendScore * 0.2;
  }
  return stock.momentumScore * 0.45 + stock.fundamentalScore * 0.35 + stock.stabilityScore * 0.2;
}

function sectorMatch(stock: StockMock, profile: UserProfile) {
  if (profile.interestedSectors.includes(stock.sector)) return 100;
  if (stock.assetType === "ETF" && profile.interestedSectors.includes("ETF")) return 92;
  if (stock.tags.some((tag) => profile.interestedSectors.includes(tag))) return 74;
  return 42;
}

function skillSuitability(stock: StockMock, profile: UserProfile) {
  if (profile.skillLevel === "BEGINNER") {
    const etfBonus = stock.assetType === "ETF" ? 16 : 0;
    return clampScore(stock.stabilityScore * 0.7 + (100 - stock.volatilityScore) * 0.3 + etfBonus);
  }

  if (profile.skillLevel === "EXPERT") {
    return clampScore(stock.momentumScore * 0.45 + stock.volumeSpikeScore * 0.25 + stock.volatilityScore * 0.3);
  }

  return clampScore(stock.fundamentalScore * 0.35 + stock.momentumScore * 0.35 + stock.stabilityScore * 0.3);
}

function stabilityOrGrowthBias(stock: StockMock, profile: UserProfile) {
  if (profile.riskProfile === "AGGRESSIVE") {
    return stock.momentumScore * 0.7 + stock.newsMomentumScore * 0.3;
  }
  if (profile.riskProfile === "SAFE") {
    return stock.stabilityScore * 0.75 + stock.dividendScore * 0.25;
  }
  return stock.stabilityScore * 0.5 + stock.momentumScore * 0.5;
}

function reasonFor(stock: StockMock, profile: UserProfile, score: number) {
  const sector = profile.interestedSectors.includes(stock.sector)
    ? `${stock.sector} 관심 섹터와 맞습니다.`
    : stock.assetType === "ETF"
      ? "ETF를 통해 분산 노출을 줄 수 있습니다."
      : `${stock.sector} 섹터의 보조 후보입니다.`;

  const risk =
    profile.riskProfile === "SAFE"
      ? "안정성과 변동성을 우선 반영했습니다."
      : profile.riskProfile === "AGGRESSIVE"
        ? "모멘텀과 뉴스 반응을 더 크게 반영했습니다."
        : "재무와 모멘텀의 균형을 반영했습니다.";

  return `${sector} ${risk} 데모 적합도는 ${score}점입니다.`;
}

function profileFitReason(stock: StockMock, profile: UserProfile) {
  if (profile.skillLevel === "BEGINNER") {
    return stock.assetType === "ETF"
      ? "여러 종목에 나누어 투자하는 구조라 초보자 화면에서 설명하기 쉽습니다."
      : "익숙한 대형주 중심으로 쉬운 설명을 제공할 수 있습니다.";
  }

  if (profile.skillLevel === "EXPERT") {
    return "거래량, 모멘텀, 변동성 정보를 함께 확인하기 좋은 종목입니다.";
  }

  return "차트, 뉴스, 재무 정보를 균형 있게 보여주기 좋은 종목입니다.";
}

function keyRisks(stock: StockMock) {
  const risks = [];
  if (stock.volatilityScore >= 70) risks.push("단기 가격 변동성이 큽니다.");
  if (stock.fundamentalScore < 55) risks.push("재무 안정성 점수는 높지 않습니다.");
  if (stock.newsMomentumScore >= 75) risks.push("뉴스와 테마에 따른 가격 반응이 커질 수 있습니다.");
  if (stock.assetType === "ETF") risks.push("기초 지수나 테마 방향성에 영향을 받습니다.");
  if (risks.length === 0) risks.push("시장 전체 변동성은 항상 확인해야 합니다.");
  return risks.slice(0, 3);
}

export function calculateRecommendations(
  stocks: StockMock[],
  profile: UserProfile,
  excludedSymbols: string[] = [],
  count = 8,
): Recommendation[] {
  const excluded = new Set(excludedSymbols);

  return stocks
    .filter((stock) => !excluded.has(stock.symbol))
    .map((stock) => {
      const fitScore = clampScore(
        riskProfileMatch(stock, profile) * 0.25 +
          horizonMatch(stock, profile) * 0.15 +
          sectorMatch(stock, profile) * 0.15 +
          skillSuitability(stock, profile) * 0.1 +
          stock.fundamentalScore * 0.15 +
          stock.momentumScore * 0.1 +
          stabilityOrGrowthBias(stock, profile) * 0.1,
      );

      return {
        rank: 0,
        symbol: stock.symbol,
        fitScore,
        riskLevel: stock.riskLevel,
        reason: reasonFor(stock, profile, fitScore),
        profileFitReason: profileFitReason(stock, profile),
        keyRisks: keyRisks(stock),
      };
    })
    .sort((a, b) => b.fitScore - a.fitScore)
    .slice(0, count)
    .map((recommendation, index) => ({ ...recommendation, rank: index + 1 }));
}

function uiDensityForRecommendation(density: InformationDensity): UserProfile["uiDensity"] {
  if (density === "LOW") return "SIMPLE";
  if (density === "HIGH") return "DETAILED";
  return "NORMAL";
}

function horizonForMode(mode: ViewMode, fallback: UserProfile["investmentHorizon"]) {
  if (mode.riskMode === "SAFE") return "LONG";
  if (mode.riskMode === "AGGRESSIVE") return "SHORT";
  return fallback;
}

export function recommendationProfileForMode(profile: UserProfile, mode: ViewMode): UserProfile {
  return {
    ...profile,
    riskProfile: mode.riskMode,
    skillLevel: mode.skillMode,
    investmentHorizon: horizonForMode(mode, profile.investmentHorizon),
    uiDensity: uiDensityForRecommendation(mode.density),
  };
}

export function calculateRecommendationsForMode(
  stocks: StockMock[],
  profile: UserProfile,
  mode: ViewMode,
  excludedSymbols: string[] = [],
  count = 8,
) {
  return calculateRecommendations(
    stocks,
    recommendationProfileForMode(profile, mode),
    excludedSymbols,
    count,
  );
}
