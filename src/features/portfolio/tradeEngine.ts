import type { DemoAppState, PortfolioState, StockMock, TradeHistoryItem, TradeTicketDraft } from "@/types/domain";
import { createId, isoNow } from "@/lib/ids";

type TradeResult =
  | { ok: true; portfolio: PortfolioState; trade: TradeHistoryItem }
  | { ok: false; error: string };

export function portfolioMarketValue(portfolio: PortfolioState, stocks: StockMock[]) {
  return portfolio.holdings.reduce((total, holding) => {
    const stock = stocks.find((item) => item.symbol === holding.symbol);
    return total + (stock?.currentPrice ?? holding.averagePrice) * holding.quantity;
  }, 0);
}

export function totalEvaluationAmount(portfolio: PortfolioState, stocks: StockMock[]) {
  return portfolio.cashBalance + portfolioMarketValue(portfolio, stocks);
}

export function totalReturnRate(portfolio: PortfolioState, stocks: StockMock[]) {
  return ((totalEvaluationAmount(portfolio, stocks) - portfolio.initialCash) / portfolio.initialCash) * 100;
}

export function holdingQuantity(portfolio: PortfolioState, symbol: string) {
  return portfolio.holdings.find((holding) => holding.symbol === symbol)?.quantity ?? 0;
}

export function confirmVirtualTrade(state: DemoAppState, ticket?: TradeTicketDraft): TradeResult {
  const tradeTicket = ticket ?? state.tradeTicket;
  if (!tradeTicket) return { ok: false, error: "주문 정보가 없습니다." };

  const stock = state.stocks.find((item) => item.symbol === tradeTicket.symbol);
  if (!stock) return { ok: false, error: "종목을 찾을 수 없습니다." };

  const quantity = tradeTicket.quantity ?? 0;
  if (!Number.isInteger(quantity) || quantity < 1) {
    return { ok: false, error: "수량은 1주 이상 입력해야 합니다." };
  }

  const totalAmount = stock.currentPrice * quantity;

  if (tradeTicket.side === "BUY") {
    if (totalAmount > state.portfolio.cashBalance) {
      return { ok: false, error: "보유 현금보다 주문금액이 큽니다." };
    }

    const existing = state.portfolio.holdings.find((holding) => holding.symbol === stock.symbol);
    const holdings = existing
      ? state.portfolio.holdings.map((holding) => {
          if (holding.symbol !== stock.symbol) return holding;
          const totalQuantity = holding.quantity + quantity;
          const averagePrice =
            (holding.averagePrice * holding.quantity + stock.currentPrice * quantity) / totalQuantity;
          return {
            ...holding,
            quantity: totalQuantity,
            averagePrice: Math.round(averagePrice),
          };
        })
      : [
          ...state.portfolio.holdings,
          { symbol: stock.symbol, quantity, averagePrice: stock.currentPrice },
        ];

    const trade: TradeHistoryItem = {
      id: createId("trade"),
      symbol: stock.symbol,
      side: "BUY",
      quantity,
      price: stock.currentPrice,
      totalAmount,
      executedAt: isoNow(),
    };

    return {
      ok: true,
      trade,
      portfolio: {
        ...state.portfolio,
        cashBalance: state.portfolio.cashBalance - totalAmount,
        holdings,
        tradeHistory: [trade, ...state.portfolio.tradeHistory],
      },
    };
  }

  const existing = state.portfolio.holdings.find((holding) => holding.symbol === stock.symbol);
  if (!existing || existing.quantity < quantity) {
    return { ok: false, error: "보유 수량보다 많은 수량은 매도할 수 없습니다." };
  }

  const nextQuantity = existing.quantity - quantity;
  const holdings =
    nextQuantity === 0
      ? state.portfolio.holdings.filter((holding) => holding.symbol !== stock.symbol)
      : state.portfolio.holdings.map((holding) =>
          holding.symbol === stock.symbol ? { ...holding, quantity: nextQuantity } : holding,
        );

  const trade: TradeHistoryItem = {
    id: createId("trade"),
    symbol: stock.symbol,
    side: "SELL",
    quantity,
    price: stock.currentPrice,
    totalAmount,
    executedAt: isoNow(),
  };

  return {
    ok: true,
    trade,
    portfolio: {
      ...state.portfolio,
      cashBalance: state.portfolio.cashBalance + totalAmount,
      holdings,
      tradeHistory: [trade, ...state.portfolio.tradeHistory],
    },
  };
}
