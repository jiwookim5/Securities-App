"use client";

import { Scale } from "lucide-react";
import { ModalFrame } from "@/components/modals/ModalFrame";
import { ModalListButton, ModalMetric, ModalMetricGrid, ModalNotice, ModalSection } from "@/components/modals/ModalPrimitives";
import { Badge } from "@/components/ui/Badge";
import { findStockBySymbol } from "@/features/stocks/stockLookup";
import { formatKRW, formatPercent, riskLabel } from "@/lib/format";
import { useDemoStore } from "@/lib/demoStore";
import type { StockMock } from "@/types/domain";

export function ComparisonModal({ symbols }: { symbols: string[] }) {
  const { state } = useDemoStore();
  const stocks = symbols
    .map((symbol) => findStockBySymbol(state.stocks, symbol))
    .filter((stock): stock is StockMock => Boolean(stock));

  return (
    <ModalFrame
      title="종목 비교"
      description="가격, 위험, 재무 지표를 같은 기준으로 나란히 봅니다."
      width="max-w-4xl"
      testId="modal-comparison"
    >
      <div className="space-y-4">
        <div className="grid gap-3 md:grid-cols-2">
          {stocks.map((stock) => (
            <ModalListButton key={stock.symbol}>
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <h3 className="truncate font-black tracking-[0]">{stock.name}</h3>
                  <p className="mt-0.5 text-xs font-semibold text-slate-500">{stock.symbol} · {stock.sector}</p>
                </div>
                <Badge tone={stock.riskLevel === "HIGH" ? "red" : stock.riskLevel === "LOW" ? "green" : "amber"}>
                  위험 {riskLabel(stock.riskLevel)}
                </Badge>
              </div>

              <ModalMetricGrid className="mt-4 grid-cols-2">
                <ModalMetric label="현재가" value={formatKRW(stock.currentPrice)} tone="blue" />
                <ModalMetric label="등락률" value={formatPercent(stock.changeRate)} tone={stock.changeRate >= 0 ? "green" : "red"} />
                <ModalMetric label="PER" value={stock.per?.toFixed(1) ?? "-"} />
                <ModalMetric label="PBR" value={stock.pbr?.toFixed(1) ?? "-"} />
                <ModalMetric label="ROE" value={stock.roe ? `${stock.roe.toFixed(1)}%` : "-"} tone="green" />
                <ModalMetric label="배당" value={stock.dividendYield ? `${stock.dividendYield.toFixed(1)}%` : "-"} tone="amber" />
              </ModalMetricGrid>

              <p className="mt-4 text-sm font-semibold leading-6 text-slate-600">{stock.aiSummary}</p>
            </ModalListButton>
          ))}
        </div>

        <ModalSection title="비교 관점" description="숫자 하나보다 가격, 실적, 위험이 동시에 좋아지는지를 봅니다.">
          <ModalNotice title="해석 팁" icon={Scale}>
            공격형은 모멘텀과 거래량을 더 크게 보고, 안정형은 변동성과 배당을 더 크게 봅니다. 같은 점수라도 사용자 성향에 따라 우선순위가 달라집니다.
          </ModalNotice>
        </ModalSection>
      </div>
    </ModalFrame>
  );
}
