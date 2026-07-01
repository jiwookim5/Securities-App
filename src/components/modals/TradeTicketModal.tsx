"use client";

import { AlertTriangle, Calculator } from "lucide-react";
import { ModalFrame } from "@/components/modals/ModalFrame";
import {
  ModalActionBar,
  ModalMetric,
  ModalMetricGrid,
  ModalNotice,
  ModalSection,
  useModalStyle,
} from "@/components/modals/ModalPrimitives";
import { Button } from "@/components/ui/Button";
import { appThemes } from "@/features/dashboard/viewConfig";
import { holdingQuantity } from "@/features/portfolio/tradeEngine";
import { findStockBySymbol } from "@/features/stocks/stockLookup";
import { cn } from "@/lib/cn";
import { formatKRW } from "@/lib/format";
import { useDemoStore } from "@/lib/demoStore";

export function TradeTicketModal() {
  const { state, dispatch } = useDemoStore();
  const { dark } = useModalStyle();
  const theme = appThemes[state.dynamicUI.themeId];
  const ticket = state.tradeTicket;
  const stock = ticket ? findStockBySymbol(state.stocks, ticket.symbol) : undefined;

  if (!ticket || !stock) return null;

  const quantity = ticket.quantity ?? 0;
  const estimatedAmount = quantity * stock.currentPrice;
  const heldQuantity = holdingQuantity(state.portfolio, stock.symbol);
  const isBuy = ticket.side === "BUY";

  return (
    <ModalFrame
      title={`가상 ${isBuy ? "매수" : "매도"}`}
      description={`${stock.name} · ${stock.symbol} · 현재가 주문만 지원`}
      width="max-w-md"
      testId="modal-trade-ticket"
    >
      <div className="space-y-4">
        <ModalMetricGrid className="grid-cols-1 sm:grid-cols-2">
          <ModalMetric label="현재가" value={formatKRW(stock.currentPrice)} tone="blue" />
          <ModalMetric
            label={isBuy ? "보유 현금" : "보유 수량"}
            value={isBuy ? formatKRW(state.portfolio.cashBalance) : `${heldQuantity}주`}
            tone={isBuy ? "green" : "amber"}
          />
        </ModalMetricGrid>

        <ModalSection title="주문 수량" description="AI가 주문창을 열어도 체결은 사용자가 직접 확정해야 합니다.">
          <label className="block">
            <span className={cn("text-xs font-black", dark ? "text-slate-300" : "text-slate-600")}>수량</span>
            <input
              type="number"
              min={1}
              value={ticket.quantity ?? ""}
              onChange={(event) =>
                dispatch({
                  type: "UPDATE_TRADE_QUANTITY",
                  quantity: event.target.value ? Number(event.target.value) : undefined,
                })
              }
              className={cn(
                "mt-2 h-12 w-full rounded-[0.95rem] border px-3 text-[16px] font-black outline-none transition-colors focus:ring-2",
                dark
                  ? "border-slate-700 bg-slate-950 text-slate-100 focus:border-[color:var(--app-accent-bg,#67e8f9)] focus:ring-[color:var(--app-accent-soft,rgba(103,232,249,0.18))]"
                  : "border-slate-200 bg-white text-slate-950 focus:border-[color:var(--app-accent-bg,#2563eb)] focus:ring-[color:var(--app-accent-soft,rgba(37,99,235,0.14))]",
              )}
              placeholder="수량 입력"
            />
          </label>
        </ModalSection>

        <div className={cn("rounded-[1.15rem] p-4 ring-1", dark ? "bg-slate-950/60 ring-slate-700" : "bg-slate-50 ring-slate-200")}>
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className={cn("text-xs font-bold", dark ? "text-slate-400" : "text-slate-500")}>예상 주문금액</p>
              <p className="mt-1 text-2xl font-black tracking-[0] numeric">{formatKRW(estimatedAmount)}</p>
            </div>
            <span className={cn("flex h-10 w-10 items-center justify-center rounded-[0.95rem]", theme.mutedClassName)}>
              <Calculator className="h-5 w-5" />
            </span>
          </div>
        </div>

        {ticket.inlineError ? (
          <ModalNotice title="체결할 수 없어요" tone="red" icon={AlertTriangle}>
            {ticket.inlineError}
          </ModalNotice>
        ) : (
          <ModalNotice title="가상 체결 안내" tone="amber" icon={AlertTriangle}>
            이 화면은 데모용 주문창입니다. 아래 버튼을 눌러야 포트폴리오에 반영됩니다.
          </ModalNotice>
        )}

        <ModalActionBar>
          <Button variant="secondary" onClick={() => dispatch({ type: "CLOSE_MODAL" })}>
            취소
          </Button>
          <Button variant="primary" onClick={() => dispatch({ type: "CONFIRM_VIRTUAL_TRADE" })}>
            가상 체결
          </Button>
        </ModalActionBar>
      </div>
    </ModalFrame>
  );
}
