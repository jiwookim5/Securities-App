import type { RankingType, StockMock } from "@/types/domain";

export function findStockBySymbol(stocks: StockMock[], symbol?: string) {
  if (!symbol) return undefined;
  return stocks.find((stock) => stock.symbol === symbol);
}

export function findStockByText(stocks: StockMock[], text: string) {
  const normalized = text.replace(/\s+/g, "").toLowerCase();
  return stocks.find((stock) => {
    const name = stock.name.replace(/\s+/g, "").toLowerCase();
    return normalized.includes(stock.symbol.toLowerCase()) || normalized.includes(name);
  });
}

export function findAllStocksByText(stocks: StockMock[], text: string) {
  const normalized = text.replace(/\s+/g, "").toLowerCase();
  return stocks.filter((stock) => {
    const name = stock.name.replace(/\s+/g, "").toLowerCase();
    return normalized.includes(stock.symbol.toLowerCase()) || normalized.includes(name);
  });
}

export function getMarketRanking(stocks: StockMock[], rankingType: RankingType) {
  if (rankingType === "GAINERS") {
    return [...stocks]
      .filter((stock) => stock.changeRate > 0)
      .sort((a, b) => b.changeRate - a.changeRate)
      .slice(0, 5);
  }

  if (rankingType === "LOSERS") {
    return [...stocks]
      .filter((stock) => stock.changeRate < 0)
      .sort((a, b) => a.changeRate - b.changeRate)
      .slice(0, 5);
  }

  if (rankingType === "ETF") {
    return [...stocks]
      .filter((stock) => stock.assetType === "ETF")
      .sort((a, b) => b.stabilityScore + b.momentumScore - (a.stabilityScore + a.momentumScore))
      .slice(0, 5);
  }

  return [...stocks].sort((a, b) => b.volumeSpikeScore - a.volumeSpikeScore).slice(0, 5);
}
