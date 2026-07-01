"use client";

import {
  Clock3,
  Gauge,
  History,
  PackageOpen,
  PieChart,
  ShoppingCart,
  Target,
  Wallet,
} from "lucide-react";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/Button";
import {
  DashboardCard,
  EmptyState,
  MetricTile,
  MiniSparkline,
  ScoreBar,
  SurfacePanel,
  mutedText,
} from "@/components/dashboard/DashboardPrimitives";
import { PortfolioExposureMap } from "@/components/dashboard/TabVisualizations";
import { appThemes, resolveTabMode, riskFocus, skillExperience, skillFocus } from "@/features/dashboard/viewConfig";
import { portfolioMarketValue, totalEvaluationAmount, totalReturnRate } from "@/features/portfolio/tradeEngine";
import { findStockBySymbol } from "@/features/stocks/stockLookup";
import { cn } from "@/lib/cn";
import { formatKRW, formatPercent } from "@/lib/format";
import { useDemoStore } from "@/lib/demoStore";
import type { DashboardSubTabId } from "@/types/domain";

export function PortfolioTab({ subTab }: { subTab: DashboardSubTabId }) {
  if (subTab === "PORTFOLIO.TRADES") return <TradeHistoryPanel />;
  if (subTab === "PORTFOLIO.DIAGNOSIS") return <PortfolioDiagnosis />;
  return <HoldingsPanel />;
}

function HoldingsPanel() {
  const { state, dispatch } = useDemoStore();
  const theme = appThemes[state.dynamicUI.themeId];
  const mode = resolveTabMode(state.dynamicUI, "PORTFOLIO");
  const dark = Boolean(theme.isDark);
  const experience = skillExperience(mode);
  const marketValue = portfolioMarketValue(state.portfolio, state.stocks);
  const totalReturn = totalReturnRate(state.portfolio, state.stocks);
  const firstRecommendation = state.recommendations[0];
  const firstStock = firstRecommendation ? findStockBySymbol(state.stocks, firstRecommendation.symbol) : undefined;

  return (
    <DashboardCard
      title="보유"
      kicker="포트폴리오"
      description={portfolioDescription(mode.skillMode)}
      badge={<CountBadge dark={dark}>{state.portfolio.holdings.length}개</CountBadge>}
      dark={dark}
      className={theme.cardClassName}
    >
      <div className="grid grid-cols-2 gap-2.5">
        <MetricTile icon={PieChart} label="보유 평가금액" value={formatKRW(marketValue)} tone="blue" dark={dark} />
        <MetricTile icon={Gauge} label="총 수익률" value={formatPercent(totalReturn)} tone={totalReturn >= 0 ? "green" : "red"} dark={dark} />
      </div>

      {mode.skillMode === "BEGINNER" ? (
        <SurfacePanel dark={dark} emphasis>
          <p className="text-sm font-black tracking-[0]">초보자용 보유 읽기</p>
          <p className={cn("mt-1 text-xs font-semibold leading-5", mutedText(dark))}>
            보유는 금액보다 수익률과 비중을 같이 읽으세요. 손실 종목 비중이 크면 추가 매수 전에 이유를 확인합니다.
          </p>
        </SurfacePanel>
      ) : null}

      {experience.showComparisonVisual ? (
        <PortfolioExposureMap
          holdings={state.portfolio.holdings}
          stocks={state.stocks}
          dark={dark}
          riskMode={mode.riskMode}
          onOpen={(symbol) => dispatch({ type: "OPEN_MODAL", modal: { type: "STOCK_DETAIL", symbol } })}
        />
      ) : null}

      {state.portfolio.holdings.length === 0 ? (
        <EmptyState
          dark={dark}
          icon={PackageOpen}
          title="아직 보유 종목이 없습니다."
          description="추천 탭에서 후보를 확인하거나 관심 종목에서 매수 검토를 열 수 있습니다."
          action={
            firstStock ? (
              <Button
                variant="primary"
                onClick={() =>
                  dispatch({
                    type: "SET_TRADE_TICKET",
                    ticket: { symbol: firstStock.symbol, side: "BUY", quantity: 1, priceType: "CURRENT_PRICE" },
                  })
                }
              >
                <ShoppingCart className="h-4 w-4" />
                첫 추천 매수 검토
              </Button>
            ) : null
          }
        />
      ) : (
        <div className="space-y-3">
          {state.portfolio.holdings.slice(0, experience.primaryItemCount).map((holding) => {
            const stock = findStockBySymbol(state.stocks, holding.symbol);
            const currentPrice = stock?.currentPrice ?? holding.averagePrice;
            const value = currentPrice * holding.quantity;
            const returnRate = ((currentPrice - holding.averagePrice) / holding.averagePrice) * 100;
            const weight = marketValue > 0 ? (value / marketValue) * 100 : 0;

            return (
              <SurfacePanel key={holding.symbol} dark={dark} emphasis>
                <div className="flex items-start justify-between gap-3">
                  <button
                    className="min-w-0 text-left"
                    onClick={() => dispatch({ type: "OPEN_MODAL", modal: { type: "STOCK_DETAIL", symbol: holding.symbol } })}
                  >
                    <p className="truncate font-black tracking-[0]">{stock?.name ?? holding.symbol}</p>
                    <p className={cn("mt-1 text-xs font-semibold", mutedText(dark))}>
                      {holding.quantity}주 보유 · 비중 {weight.toFixed(1)}%
                    </p>
                  </button>
                  <div className="shrink-0 text-right">
                    <p className="numeric font-black">{formatKRW(value)}</p>
                    <p className={returnRate >= 0 ? "text-xs font-bold text-emerald-600" : "text-xs font-bold text-red-600"}>
                      {formatPercent(returnRate)}
                    </p>
                  </div>
                </div>

                {experience.showSparkline ? (
                  <MiniSparkline
                    tone={returnRate >= 0 ? "positive" : "negative"}
                    dark={dark}
                    points={stock?.prices.map((point) => point.close)}
                    volumePoints={stock?.prices.map((point) => point.volume)}
                  />
                ) : null}
                {mode.skillMode !== "BEGINNER" || mode.density === "HIGH" ? <WeightBar value={weight} dark={dark} /> : null}

                {experience.metricCount > 0 && mode.skillMode !== "BEGINNER" ? (
                  <div className="mt-3 grid grid-cols-2 gap-2">
                    <ScoreBar label="평균 단가" value={Math.min(100, (holding.averagePrice / currentPrice) * 100)} dark={dark} tone="slate" />
                    <ScoreBar label={mode.riskMode === "AGGRESSIVE" ? "모멘텀" : "안정성"} value={stock ? (mode.riskMode === "AGGRESSIVE" ? stock.momentumScore : stock.stabilityScore) : 50} dark={dark} tone={mode.riskMode === "AGGRESSIVE" ? "red" : "green"} />
                  </div>
                ) : null}
              </SurfacePanel>
            );
          })}
        </div>
      )}
    </DashboardCard>
  );
}

function TradeHistoryPanel() {
  const { state } = useDemoStore();
  const theme = appThemes[state.dynamicUI.themeId];
  const mode = resolveTabMode(state.dynamicUI, "PORTFOLIO");
  const dark = Boolean(theme.isDark);
  const experience = skillExperience(mode);
  const visibleTrades = state.portfolio.tradeHistory.slice(0, experience.primaryItemCount + 1);

  return (
    <DashboardCard
      title="체결"
      kicker="포트폴리오"
      description="가상 매수와 매도 기록을 시간순으로 확인합니다."
      badge={<CountBadge dark={dark}>{state.portfolio.tradeHistory.length}건</CountBadge>}
      dark={dark}
      className={theme.cardClassName}
    >
      {visibleTrades.length === 0 ? (
        <EmptyState
          dark={dark}
          icon={History}
          title="아직 체결 내역이 없습니다."
          description="매수 검토를 완료하면 이곳에 체결 기록과 금액이 쌓입니다."
        />
      ) : (
        <div className="space-y-2.5">
          {visibleTrades.map((trade) => {
            const stock = findStockBySymbol(state.stocks, trade.symbol);
            return (
              <SurfacePanel key={trade.id} dark={dark} className="flex items-center justify-between gap-3 py-3">
                <div className="flex min-w-0 items-center gap-2.5">
                  <span className={cn("flex h-9 w-9 shrink-0 items-center justify-center rounded-[0.9rem]", trade.side === "BUY" ? "bg-blue-50 text-blue-700" : "bg-red-50 text-red-700")}>
                    <Clock3 className="h-4 w-4" />
                  </span>
                  <div className="min-w-0">
                    <p className="truncate font-black tracking-[0]">{stock?.name ?? trade.symbol}</p>
                    <p className={cn("mt-0.5 text-xs font-semibold", mutedText(dark))}>{formatKRW(trade.totalAmount)}</p>
                  </div>
                </div>
                <span className={trade.side === "BUY" ? "shrink-0 text-sm font-black text-blue-600" : "shrink-0 text-sm font-black text-red-600"}>
                  {trade.side === "BUY" ? "매수" : "매도"} {trade.quantity}주
                </span>
              </SurfacePanel>
            );
          })}
        </div>
      )}
    </DashboardCard>
  );
}

function PortfolioDiagnosis() {
  const { state } = useDemoStore();
  const theme = appThemes[state.dynamicUI.themeId];
  const mode = resolveTabMode(state.dynamicUI, "PORTFOLIO");
  const dark = Boolean(theme.isDark);
  const experience = skillExperience(mode);
  const total = totalEvaluationAmount(state.portfolio, state.stocks);
  const cashWeight = total > 0 ? (state.portfolio.cashBalance / total) * 100 : 0;
  const holdingCount = state.portfolio.holdings.length;
  const concentration = holdingCount <= 1 ? 100 : Math.max(20, Math.round(100 / holdingCount));

  return (
    <DashboardCard
      title="진단"
      kicker="포트폴리오"
      description="현금 비중, 집중도, 다음 행동 힌트를 정리합니다."
      dark={dark}
      className={theme.cardClassName}
    >
      <div className="grid grid-cols-2 gap-2.5">
        {[
          <MetricTile key="cash" icon={Wallet} label="현금 비중" value={`${cashWeight.toFixed(0)}%`} tone="blue" dark={dark} />,
          <MetricTile key="holdings" icon={PieChart} label="보유 종목" value={`${holdingCount}개`} tone="amber" dark={dark} />,
          <MetricTile key="concentration" icon={Target} label="집중도" value={holdingCount === 0 ? "대기" : `${concentration}%`} tone="green" dark={dark} />,
          <MetricTile key="status" icon={ShoppingCart} label="상태" value={holdingCount === 0 ? "검토 전" : "운용 중"} tone="slate" dark={dark} />,
        ].slice(0, mode.skillMode === "BEGINNER" ? 2 : 4)}
      </div>

      <SurfacePanel dark={dark} emphasis>
        <p className="text-sm font-black tracking-[0]">진단 요약</p>
        <p className={cn("mt-2 text-sm font-semibold leading-6", mutedText(dark))}>
          {holdingCount === 0
            ? "현재는 현금 100% 상태입니다. 추천 탭에서 후보를 보고 첫 가상 매수를 검토하면 진단이 더 풍부해집니다."
            : `${riskFocus(mode)} ${skillFocus(mode)}`}
        </p>
        {experience.showAdvancedMetrics ? (
          <div className="mt-3 grid grid-cols-2 gap-2">
            <ScoreBar label="현금 여력" value={cashWeight} dark={dark} tone="blue" />
            <ScoreBar label="분산 여력" value={100 - concentration} dark={dark} tone="green" />
          </div>
        ) : null}
      </SurfacePanel>
    </DashboardCard>
  );
}

function portfolioDescription(skillMode: "BEGINNER" | "INTERMEDIATE" | "EXPERT") {
  if (skillMode === "BEGINNER") return "금액, 수익률, 비중처럼 이해하기 쉬운 항목만 먼저 봅니다.";
  if (skillMode === "EXPERT") return "노출, 집중도, 진입 단가, 리밸런싱 여력을 함께 분석합니다.";
  return "보유 비중과 성과를 비교해 다음 조정 후보를 찾습니다.";
}

function WeightBar({ value, dark }: { value: number; dark: boolean }) {
  return (
    <div className="mt-3">
      <div className={cn("h-2 overflow-hidden rounded-full", dark ? "bg-slate-800" : "bg-slate-100")}>
        <div className="h-full rounded-full bg-blue-600" style={{ width: `${Math.max(2, Math.min(100, value))}%` }} />
      </div>
      <div className={cn("mt-1 flex justify-between text-[11px] font-bold", mutedText(dark))}>
        <span>비중</span>
        <span>{value.toFixed(1)}%</span>
      </div>
    </div>
  );
}

function CountBadge({ children, dark }: { children: ReactNode; dark: boolean }) {
  return (
    <span className={cn("rounded-full px-2.5 py-1 text-xs font-black", dark ? "bg-[color:var(--app-accent-soft,rgba(56,189,248,0.15))] text-[color:var(--app-accent-bg,#38bdf8)]" : "bg-[color:var(--app-accent-soft,#eff6ff)] text-[color:var(--app-accent-strong,#1d4ed8)]")}>
      {children}
    </span>
  );
}
