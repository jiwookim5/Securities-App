"use client";

import { History, WalletCards } from "lucide-react";
import { ModalFrame } from "@/components/modals/ModalFrame";
import {
  ModalEmptyState,
  ModalListButton,
  ModalMetric,
  ModalMetricGrid,
  ModalNotice,
  ModalSection,
} from "@/components/modals/ModalPrimitives";
import { Badge } from "@/components/ui/Badge";
import { portfolioMarketValue, totalReturnRate } from "@/features/portfolio/tradeEngine";
import { findStockBySymbol } from "@/features/stocks/stockLookup";
import { formatKRW, formatPercent } from "@/lib/format";
import { useDemoStore } from "@/lib/demoStore";

export function PortfolioModal() {
  const { state } = useDemoStore();
  const marketValue = portfolioMarketValue(state.portfolio, state.stocks);
  const totalValue = state.portfolio.cashBalance + marketValue;
  const returnRate = totalReturnRate(state.portfolio, state.stocks);

  return (
    <ModalFrame
      title="포트폴리오"
      description="현금, 보유 종목, 가상 체결 내역을 한 화면에서 확인합니다."
      width="max-w-4xl"
      testId="modal-portfolio"
    >
      <div className="space-y-5">
        <ModalMetricGrid className="grid-cols-2 lg:grid-cols-4">
          <ModalMetric label="총 평가금액" value={formatKRW(totalValue)} tone="blue" />
          <ModalMetric label="현금" value={formatKRW(state.portfolio.cashBalance)} tone="green" />
          <ModalMetric label="보유 평가금액" value={formatKRW(marketValue)} tone="amber" />
          <ModalMetric label="총 수익률" value={formatPercent(returnRate)} tone={returnRate >= 0 ? "green" : "red"} />
        </ModalMetricGrid>

        <div className="grid gap-5 lg:grid-cols-2">
          <ModalSection title="보유 종목" description="현재 포트폴리오에 반영된 가상 보유 내역입니다.">
            <div className="space-y-2">
              {state.portfolio.holdings.length === 0 ? (
                <ModalEmptyState
                  title="보유 종목이 없습니다"
                  description="추천 종목에서 가상 매수를 실행하면 이곳에 보유 내역이 생깁니다."
                />
              ) : (
                state.portfolio.holdings.map((holding) => {
                  const stock = findStockBySymbol(state.stocks, holding.symbol);
                  const value = (stock?.currentPrice ?? holding.averagePrice) * holding.quantity;
                  const changeRate = stock
                    ? ((stock.currentPrice - holding.averagePrice) / holding.averagePrice) * 100
                    : 0;
                  return (
                    <ModalListButton key={holding.symbol}>
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="truncate font-black tracking-[0]">{stock?.name ?? holding.symbol}</p>
                          <p className="mt-1 text-xs font-semibold text-slate-500">
                            평균 {formatKRW(holding.averagePrice)} · 평가 {formatKRW(value)}
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="text-sm font-black numeric">{holding.quantity}주</p>
                          <Badge tone={changeRate >= 0 ? "green" : "red"}>{formatPercent(changeRate)}</Badge>
                        </div>
                      </div>
                    </ModalListButton>
                  );
                })
              )}
            </div>
          </ModalSection>

          <ModalSection title="체결 내역" description="최근 가상 체결 기록을 최신순으로 봅니다.">
            <div className="space-y-2">
              {state.portfolio.tradeHistory.length === 0 ? (
                <ModalEmptyState
                  title="체결 내역이 없습니다"
                  description="AI에게 매수 또는 매도 창을 요청한 뒤 가상 체결을 눌러보세요."
                />
              ) : (
                state.portfolio.tradeHistory.slice(0, 8).map((trade) => {
                  const stock = findStockBySymbol(state.stocks, trade.symbol);
                  return (
                    <ModalListButton key={trade.id}>
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="truncate font-black tracking-[0]">
                            {stock?.name ?? trade.symbol} {trade.side === "BUY" ? "매수" : "매도"}
                          </p>
                          <p className="mt-1 text-xs font-semibold text-slate-500">
                            {formatKRW(trade.price)} · {formatKRW(trade.totalAmount)}
                          </p>
                        </div>
                        <Badge tone={trade.side === "BUY" ? "blue" : "amber"}>{trade.quantity}주</Badge>
                      </div>
                    </ModalListButton>
                  );
                })
              )}
            </div>
          </ModalSection>
        </div>

        <ModalNotice title="포트폴리오 기준" icon={state.portfolio.tradeHistory.length ? History : WalletCards}>
          이 포트폴리오는 데모용 가상 체결만 반영합니다. 실제 계좌, 세금, 수수료, 체결 지연은 포함하지 않습니다.
        </ModalNotice>
      </div>
    </ModalFrame>
  );
}
