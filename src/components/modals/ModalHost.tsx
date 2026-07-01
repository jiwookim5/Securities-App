"use client";

import { ComparisonModal } from "@/components/modals/ComparisonModal";
import { MarketRankingModal } from "@/components/modals/MarketRankingModal";
import { PortfolioModal } from "@/components/modals/PortfolioModal";
import { RiskPanel } from "@/components/modals/RiskPanel";
import { StockDetailModal } from "@/components/modals/StockDetailModal";
import { TradeTicketModal } from "@/components/modals/TradeTicketModal";
import { WatchlistModal } from "@/components/modals/WatchlistModal";
import { useDemoStore } from "@/lib/demoStore";

export function ModalHost() {
  const { state } = useDemoStore();
  const modal = state.activeModal;

  if (!modal) return null;

  if (modal.type === "STOCK_DETAIL") return <StockDetailModal symbol={modal.symbol} />;
  if (modal.type === "TRADE_TICKET") return <TradeTicketModal />;
  if (modal.type === "COMPARISON") return <ComparisonModal symbols={modal.symbols} />;
  if (modal.type === "RISK") return <RiskPanel symbol={modal.symbol} />;
  if (modal.type === "PORTFOLIO") return <PortfolioModal />;
  if (modal.type === "WATCHLIST") return <WatchlistModal />;
  if (modal.type === "MARKET_RANKING") return <MarketRankingModal rankingType={modal.rankingType} />;

  return null;
}
