"use client";

import { BellRing, Eye, NotebookText, PackageOpen, ShoppingCart, Trash2, TrendingUp } from "lucide-react";
import type { ReactNode } from "react";
import {
  DashboardCard,
  EmptyState,
  MiniSparkline,
  ScoreBar,
  SurfacePanel,
  mutedText,
  toneSurface,
} from "@/components/dashboard/DashboardPrimitives";
import { WatchSignalTimeline } from "@/components/dashboard/TabVisualizations";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { appThemes, resolveTabMode, skillExperience } from "@/features/dashboard/viewConfig";
import { findStockBySymbol } from "@/features/stocks/stockLookup";
import { cn } from "@/lib/cn";
import { formatKRW, formatPercent, riskLabel } from "@/lib/format";
import { useDemoStore } from "@/lib/demoStore";
import type { DashboardSubTabId, InvestmentRiskMode, StockMock } from "@/types/domain";

export function WatchlistTab({ subTab }: { subTab: DashboardSubTabId }) {
  if (subTab === "WATCHLIST.SIGNALS") return <WatchSignals />;
  if (subTab === "WATCHLIST.NOTES") return <WatchNotes />;
  return <WatchList />;
}

function useWatchStocks() {
  const { state } = useDemoStore();
  return state.watchlistSymbols
    .map((symbol) => findStockBySymbol(state.stocks, symbol))
    .filter((stock): stock is StockMock => Boolean(stock));
}

function WatchList() {
  const { state, dispatch } = useDemoStore();
  const theme = appThemes[state.dynamicUI.themeId];
  const mode = resolveTabMode(state.dynamicUI, "WATCHLIST");
  const dark = Boolean(theme.isDark);
  const experience = skillExperience(mode);
  const stocks = useWatchStocks();

  return (
    <DashboardCard
      title="관심 목록"
      kicker="관심"
      description={watchDescription(mode.skillMode)}
      badge={<CountBadge dark={dark}>{stocks.length}개</CountBadge>}
      dark={dark}
      className={theme.cardClassName}
    >
      {mode.skillMode === "BEGINNER" ? (
        <SurfacePanel dark={dark} emphasis>
          <p className="text-sm font-black tracking-[0]">초보자용 관심 읽기</p>
          <p className={cn("mt-1 text-xs font-semibold leading-5", mutedText(dark))}>
            가격보다 관심 이유를 먼저 읽으세요. 위험 신호가 보이면 매수 검토를 미루고 원인을 확인합니다.
          </p>
        </SurfacePanel>
      ) : null}

      {experience.showComparisonVisual ? (
        <WatchSignalTimeline stocks={stocks} dark={dark} mode={mode} />
      ) : null}

      {stocks.length === 0 ? (
        <EmptyState
          dark={dark}
          icon={PackageOpen}
          title="관심 종목이 없습니다."
          description="추천 종목에서 관심 등록을 하거나 AI에게 관심 종목 추가를 요청할 수 있습니다."
          action={
            <Button variant="primary" onClick={() => dispatch({ type: "SET_ACTIVE_TAB", tab: "RECOMMENDATIONS" })}>
              추천 보러가기
            </Button>
          }
        />
      ) : (
        <div className="space-y-3">
          {stocks.slice(0, experience.primaryItemCount).map((stock) => (
            <SurfacePanel key={stock.symbol} dark={dark} emphasis>
              <div className="flex items-start justify-between gap-3">
                <button
                  className="min-w-0 text-left"
                  onClick={() => dispatch({ type: "OPEN_MODAL", modal: { type: "STOCK_DETAIL", symbol: stock.symbol } })}
                >
                  <p className="truncate font-black tracking-[0]">{stock.name}</p>
                  <p className={cn("mt-1 text-xs font-semibold", mutedText(dark))}>
                    {stock.sector} · {stock.market}
                  </p>
                </button>
                <div className="shrink-0 text-right">
                  <p className="numeric font-black">{formatKRW(stock.currentPrice)}</p>
                  <p className={stock.changeRate >= 0 ? "text-xs font-bold text-emerald-600" : "text-xs font-bold text-red-600"}>
                    {formatPercent(stock.changeRate)}
                  </p>
                </div>
              </div>

              {experience.showSparkline ? (
                <MiniSparkline
                  tone={stock.changeRate >= 0 ? "positive" : "negative"}
                  dark={dark}
                  points={stock.prices.map((point) => point.close)}
                  volumePoints={stock.prices.map((point) => point.volume)}
                />
              ) : null}

              {experience.metricCount > 0 ? (
                <div className="mt-2 flex flex-wrap gap-2">
                  <Badge tone={stock.riskLevel === "HIGH" ? "red" : stock.riskLevel === "LOW" ? "green" : "amber"}>
                    위험 {riskLabel(stock.riskLevel)}
                  </Badge>
                  {mode.skillMode !== "BEGINNER" ? <Badge tone="blue">모멘텀 {Math.round(stock.momentumScore)}</Badge> : null}
                  {mode.skillMode !== "BEGINNER" || mode.density === "HIGH" ? <Badge tone="slate">안정성 {Math.round(stock.stabilityScore)}</Badge> : null}
                </div>
              ) : null}

              <div className="mt-4 grid grid-cols-[1fr_1fr_42px] items-center gap-2">
                <Button
                  size="sm"
                  variant="primary"
                  onClick={() =>
                    dispatch({
                      type: "SET_TRADE_TICKET",
                      ticket: { symbol: stock.symbol, side: "BUY", quantity: 1, priceType: "CURRENT_PRICE" },
                    })
                  }
                >
                  <ShoppingCart className="h-4 w-4" />
                  매수 검토
                </Button>
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => dispatch({ type: "OPEN_MODAL", modal: { type: "STOCK_DETAIL", symbol: stock.symbol } })}
                >
                  <Eye className="h-4 w-4" />
                  보기
                </Button>
                <Button size="icon" variant="ghost" aria-label={`${stock.name} 관심 해제`} onClick={() => dispatch({ type: "REMOVE_FROM_WATCHLIST", symbol: stock.symbol })}>
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            </SurfacePanel>
          ))}
        </div>
      )}
    </DashboardCard>
  );
}

function WatchSignals() {
  const { state } = useDemoStore();
  const theme = appThemes[state.dynamicUI.themeId];
  const mode = resolveTabMode(state.dynamicUI, "WATCHLIST");
  const dark = Boolean(theme.isDark);
  const experience = skillExperience(mode);
  const stocks = useWatchStocks().slice(0, experience.primaryItemCount);

  return (
    <DashboardCard
      title="관심 신호"
      kicker="관심"
      description="등락률, 모멘텀, 안정성을 한 번에 확인합니다."
      dark={dark}
      className={theme.cardClassName}
    >
      <WatchSignalTimeline stocks={stocks} dark={dark} mode={mode} />

      {stocks.length === 0 ? (
        <EmptyState dark={dark} icon={TrendingUp} title="볼 신호가 없습니다." description="관심 종목을 추가하면 가격과 모멘텀 신호가 표시됩니다." />
      ) : (
        <div className="space-y-3">
          {stocks.map((stock) => (
            <SurfacePanel key={stock.symbol} dark={dark}>
              <div className="flex items-center justify-between gap-3">
                <div className="flex min-w-0 items-center gap-2.5">
                  <span className={cn("flex h-9 w-9 shrink-0 items-center justify-center rounded-[0.95rem]", stock.changeRate >= 0 ? toneSurface("green", dark) : toneSurface("red", dark))}>
                    <TrendingUp className="h-4 w-4" />
                  </span>
                  <div className="min-w-0">
                    <p className="truncate font-black tracking-[0]">{stock.name}</p>
                    <p className={cn("text-xs font-semibold", mutedText(dark))}>{stock.sector}</p>
                  </div>
                </div>
                <span className={stock.changeRate >= 0 ? "shrink-0 text-sm font-black text-emerald-600" : "shrink-0 text-sm font-black text-red-600"}>
                  {formatPercent(stock.changeRate)}
                </span>
              </div>
              <div className={cn("mt-3 grid gap-2", experience.showAdvancedMetrics ? "grid-cols-3" : "grid-cols-2")}>
                <ScoreBar dark={dark} label="모멘텀" value={stock.momentumScore} tone="blue" />
                <ScoreBar dark={dark} label="안정성" value={stock.stabilityScore} tone="green" />
                {experience.showAdvancedMetrics ? (
                  <ScoreBar dark={dark} label="뉴스" value={stock.newsMomentumScore} tone="amber" />
                ) : null}
              </div>
            </SurfacePanel>
          ))}
        </div>
      )}
    </DashboardCard>
  );
}

function WatchNotes() {
  const { state } = useDemoStore();
  const theme = appThemes[state.dynamicUI.themeId];
  const mode = resolveTabMode(state.dynamicUI, "WATCHLIST");
  const dark = Boolean(theme.isDark);
  const experience = skillExperience(mode);
  const stocks = useWatchStocks().slice(0, experience.primaryItemCount);

  return (
    <DashboardCard
      title="관찰 메모"
      kicker="관심"
      description="AI가 붙인 관찰 이유와 다음 확인 포인트입니다."
      dark={dark}
      className={theme.cardClassName}
    >
      {stocks.length === 0 ? (
        <EmptyState dark={dark} icon={NotebookText} title="관찰 메모가 없습니다." description="관심 종목을 추가하면 AI 메모가 이곳에 표시됩니다." />
      ) : (
        <div className="space-y-3">
          {stocks.map((stock) => (
            <SurfacePanel key={stock.symbol} dark={dark}>
              <div className="flex items-start gap-3">
                <span className={cn("flex h-9 w-9 shrink-0 items-center justify-center rounded-[0.95rem]", toneSurface("slate", dark))}>
                  <NotebookText className="h-4 w-4" />
                </span>
                <div className="min-w-0">
                  <p className="font-black tracking-[0]">{stock.name}</p>
                  <p className={cn("mt-1 text-sm font-semibold leading-6", dark ? "text-slate-300" : "text-slate-600")}>
                    {noteFor(stock, mode.riskMode)}
                  </p>
                  {experience.metricCount > 0 ? (
                    <p className={cn("mt-2 flex items-center gap-1 text-xs font-bold", mutedText(dark))}>
                      <BellRing className="h-3.5 w-3.5" />
                      다음 확인: 가격 변화 {formatPercent(stock.changeRate)}, 뉴스 반응 {stock.newsMomentumScore}점
                    </p>
                  ) : null}
                </div>
              </div>
            </SurfacePanel>
          ))}
        </div>
      )}
    </DashboardCard>
  );
}

function noteFor(stock: StockMock, riskMode: InvestmentRiskMode) {
  if (riskMode === "SAFE") {
    return `${stock.sector} 섹터에서 안정성 ${stock.stabilityScore}점과 위험도 ${riskLabel(stock.riskLevel)}를 먼저 확인할 종목입니다.`;
  }
  if (riskMode === "AGGRESSIVE") {
    return `모멘텀 ${stock.momentumScore}점, 거래량 신호 ${stock.volumeSpikeScore}점으로 단기 흐름 관찰에 적합합니다.`;
  }
  return `가격 변화, 재무 ${stock.fundamentalScore}점, 모멘텀 ${stock.momentumScore}점을 균형 있게 비교할 종목입니다.`;
}

function watchDescription(skillMode: "BEGINNER" | "INTERMEDIATE" | "EXPERT") {
  if (skillMode === "BEGINNER") return "관심 이유와 위험 신호만 쉽게 정리합니다.";
  if (skillMode === "EXPERT") return "가격, 뉴스, 거래량, 변동성 신호를 촘촘히 추적합니다.";
  return "가격 변화와 핵심 지표를 비교해 관찰 우선순위를 잡습니다.";
}

function CountBadge({ children, dark }: { children: ReactNode; dark: boolean }) {
  return (
    <span className={cn("rounded-full px-2.5 py-1 text-xs font-black", dark ? "bg-[color:var(--app-accent-soft,rgba(56,189,248,0.15))] text-[color:var(--app-accent-bg,#38bdf8)]" : "bg-[color:var(--app-accent-soft,#eff6ff)] text-[color:var(--app-accent-strong,#1d4ed8)]")}>
      {children}
    </span>
  );
}
