"use client";

import { ArrowDownRight, ArrowUpRight, BarChart3 } from "lucide-react";
import { ModalFrame } from "@/components/modals/ModalFrame";
import { ModalListButton, ModalMetric, ModalMetricGrid, ModalNotice } from "@/components/modals/ModalPrimitives";
import { Badge } from "@/components/ui/Badge";
import { getMarketRanking } from "@/features/stocks/stockLookup";
import { formatKRW, formatPercent, riskLabel } from "@/lib/format";
import { useDemoStore } from "@/lib/demoStore";
import type { RankingType } from "@/types/domain";

const labels: Record<RankingType, string> = {
  GAINERS: "급등 종목",
  LOSERS: "급락 종목",
  VOLUME: "거래량 급증",
  ETF: "ETF 랭킹",
};

const descriptions: Record<RankingType, string> = {
  GAINERS: "오늘 가격 반응이 강한 종목을 먼저 봅니다.",
  LOSERS: "하락 폭이 큰 종목의 변동 원인을 확인합니다.",
  VOLUME: "평소보다 거래가 몰린 종목을 모읍니다.",
  ETF: "ETF 중심으로 시장 흐름을 봅니다.",
};

export function MarketRankingModal({ rankingType = "GAINERS" }: { rankingType?: RankingType }) {
  const { state, dispatch } = useDemoStore();
  const stocks = getMarketRanking(state.stocks, rankingType);
  const topStock = stocks[0];

  return (
    <ModalFrame
      title={labels[rankingType]}
      description={descriptions[rankingType]}
      width="max-w-2xl"
      testId="modal-market-ranking"
    >
      <div className="space-y-4">
        {topStock ? (
          <ModalMetricGrid>
            <ModalMetric label="선두 종목" value={topStock.name} tone="blue" />
            <ModalMetric label="현재가" value={formatKRW(topStock.currentPrice)} />
            <ModalMetric label="등락률" value={formatPercent(topStock.changeRate)} tone={topStock.changeRate >= 0 ? "green" : "red"} />
          </ModalMetricGrid>
        ) : null}

        <div className="space-y-2">
          {stocks.map((stock, index) => {
            const Icon = stock.changeRate >= 0 ? ArrowUpRight : ArrowDownRight;
            return (
              <ModalListButton
                key={stock.symbol}
                onClick={() =>
                  dispatch({
                    type: "OPEN_MODAL",
                    modal: { type: "STOCK_DETAIL", symbol: stock.symbol },
                  })
                }
              >
                <div className="grid grid-cols-[2.4rem_1fr_auto] items-center gap-3">
                  <span className="flex h-9 w-9 items-center justify-center rounded-[0.9rem] bg-slate-950 text-sm font-black text-white">
                    {index + 1}
                  </span>
                  <span className="min-w-0">
                    <span className="block truncate font-black tracking-[0]">{stock.name}</span>
                    <span className="mt-0.5 block truncate text-xs font-semibold text-slate-500">
                      {stock.sector} · 거래량 {stock.volume.toLocaleString("ko-KR")}
                    </span>
                  </span>
                  <span className="text-right">
                    <span className="block text-sm font-black numeric">{formatKRW(stock.currentPrice)}</span>
                    <span className={stock.changeRate >= 0 ? "text-emerald-600" : "text-red-600"}>
                      <Icon className="mr-0.5 inline h-3.5 w-3.5" />
                      {formatPercent(stock.changeRate)}
                    </span>
                    <span className="mt-1 block">
                      <Badge tone={stock.riskLevel === "HIGH" ? "red" : stock.riskLevel === "LOW" ? "green" : "amber"}>
                        위험 {riskLabel(stock.riskLevel)}
                      </Badge>
                    </span>
                  </span>
                </div>
              </ModalListButton>
            );
          })}
        </div>

        <ModalNotice title="데모 데이터" icon={BarChart3}>
          현재 랭킹은 데모용 시장 데이터로 구성되어 있습니다. 실제 매매 전에는 실시간 호가와 공시를 함께 확인해야 합니다.
        </ModalNotice>
      </div>
    </ModalFrame>
  );
}
