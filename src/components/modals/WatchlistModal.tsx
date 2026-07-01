"use client";

import { Eye, Trash2 } from "lucide-react";
import { ModalFrame } from "@/components/modals/ModalFrame";
import { ModalEmptyState, ModalListButton, ModalMetric, ModalMetricGrid, ModalNotice } from "@/components/modals/ModalPrimitives";
import { Button } from "@/components/ui/Button";
import { findStockBySymbol } from "@/features/stocks/stockLookup";
import { formatKRW, formatPercent } from "@/lib/format";
import { useDemoStore } from "@/lib/demoStore";
import type { StockMock } from "@/types/domain";

export function WatchlistModal() {
  const { state, dispatch } = useDemoStore();
  const stocks = state.watchlistSymbols
    .map((symbol) => findStockBySymbol(state.stocks, symbol))
    .filter((stock): stock is StockMock => Boolean(stock));

  return (
    <ModalFrame
      title="관심 종목"
      description="사용자가 따로 지켜보는 종목과 최근 가격 신호입니다."
      width="max-w-2xl"
      testId="modal-watchlist"
    >
      <div className="space-y-4">
        <ModalMetricGrid>
          <ModalMetric label="관심 종목" value={`${stocks.length}개`} tone="blue" />
          <ModalMetric
            label="상승 종목"
            value={`${stocks.filter((stock) => stock.changeRate >= 0).length}개`}
            tone="green"
          />
          <ModalMetric
            label="고위험"
            value={`${stocks.filter((stock) => stock.riskLevel === "HIGH").length}개`}
            tone="amber"
          />
        </ModalMetricGrid>

        {stocks.length === 0 ? (
          <ModalEmptyState
            title="관심 종목이 없습니다"
            description="추천 목록에서 관심 추가를 누르거나 AI에게 관심 종목 추가를 요청해보세요."
          />
        ) : (
          <div className="space-y-2">
            {stocks.map((stock) => (
              <ModalListButton key={stock.symbol}>
                <div className="grid grid-cols-[1fr_auto] gap-3">
                  <button
                    className="min-w-0 text-left"
                    onClick={() =>
                      dispatch({
                        type: "OPEN_MODAL",
                        modal: { type: "STOCK_DETAIL", symbol: stock.symbol },
                      })
                    }
                  >
                    <p className="truncate font-black tracking-[0]">{stock.name}</p>
                    <p className="mt-1 text-xs font-semibold text-slate-500">
                      {stock.symbol} · {stock.sector}
                    </p>
                  </button>
                  <div className="text-right">
                    <p className="text-sm font-black numeric">{formatKRW(stock.currentPrice)}</p>
                    <p className={stock.changeRate >= 0 ? "text-xs font-black text-emerald-600" : "text-xs font-black text-red-600"}>
                      {formatPercent(stock.changeRate)}
                    </p>
                  </div>
                </div>
                <div className="mt-3 grid grid-cols-2 gap-2">
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() =>
                      dispatch({
                        type: "OPEN_MODAL",
                        modal: { type: "STOCK_DETAIL", symbol: stock.symbol },
                      })
                    }
                  >
                    <Eye className="h-4 w-4" />
                    보기
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => dispatch({ type: "REMOVE_FROM_WATCHLIST", symbol: stock.symbol })}
                  >
                    <Trash2 className="h-4 w-4" />
                    해제
                  </Button>
                </div>
              </ModalListButton>
            ))}
          </div>
        )}

        <ModalNotice title="관심 목록 기준">
          관심 종목은 추천 결과와 별도로 유지됩니다. 관심 해제는 목록에서만 제거하며, 보유 종목이나 추천 계산에는 영향을 주지 않습니다.
        </ModalNotice>
      </div>
    </ModalFrame>
  );
}
