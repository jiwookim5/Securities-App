"use client";

import { BarChart3, CircleDollarSign, Layers3, Signal, Target } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/cn";
import { formatPercent, riskLabel } from "@/lib/format";
import { skillExperience } from "@/features/dashboard/viewConfig";
import type { Holding, InvestmentRiskMode, Recommendation, StockMock, ViewMode } from "@/types/domain";

type Tone = "blue" | "green" | "amber" | "red" | "slate";

export function AllocationRingPanel({
  cashWeight,
  holdingsWeight,
  dark,
  mode,
}: {
  cashWeight: number;
  holdingsWeight: number;
  dark: boolean;
  mode: ViewMode;
}) {
  const cash = clamp(cashWeight);
  const holdings = clamp(holdingsWeight);
  const rest = Math.max(0, 100 - cash - holdings);
  const gradient = `conic-gradient(var(--app-accent-bg, #2563eb) 0 ${cash}%, ${dark ? "#facc15" : "#f59e0b"} ${cash}% ${cash + holdings}%, ${dark ? "#475569" : "#cbd5e1"} ${cash + holdings}% 100%)`;

  return (
    <VisualPanel
      dark={dark}
      icon={CircleDollarSign}
      title={mode.skillMode === "BEGINNER" ? "자산 상태 그림" : mode.skillMode === "EXPERT" ? "현금/노출 링" : "자산 구성 링"}
      description={allocationCopy(mode.riskMode, mode.skillMode)}
    >
      <div className="grid grid-cols-[7.25rem_1fr] items-center gap-4">
        <div className="relative h-28 w-28 rounded-full p-3 shadow-[inset_0_1px_1px_rgba(255,255,255,0.4)]" style={{ background: gradient }}>
          <div className={cn("flex h-full w-full flex-col items-center justify-center rounded-full", dark ? "bg-[#08111f]" : "bg-white")}>
            <span className={cn("text-[10px] font-black", dark ? "text-slate-400" : "text-slate-500")}>보유</span>
            <strong className="numeric text-xl font-black tracking-[0]">{holdings.toFixed(0)}%</strong>
          </div>
        </div>
        <div className="space-y-2">
          <LegendRow dark={dark} label="현금" value={`${cash.toFixed(0)}%`} tone="blue" />
          <LegendRow dark={dark} label="보유" value={`${holdings.toFixed(0)}%`} tone="amber" />
          <LegendRow dark={dark} label="여유" value={`${rest.toFixed(0)}%`} tone="slate" />
        </div>
      </div>
    </VisualPanel>
  );
}

export function PortfolioExposureMap({
  holdings,
  stocks,
  dark,
  riskMode,
  onOpen,
}: {
  holdings: Holding[];
  stocks: StockMock[];
  dark: boolean;
  riskMode: InvestmentRiskMode;
  onOpen: (symbol: string) => void;
}) {
  const rows = holdings
    .map((holding) => {
      const stock = stocks.find((item) => item.symbol === holding.symbol);
      const currentPrice = stock?.currentPrice ?? holding.averagePrice;
      return {
        holding,
        stock,
        value: currentPrice * holding.quantity,
        returnRate: ((currentPrice - holding.averagePrice) / holding.averagePrice) * 100,
      };
    })
    .sort((a, b) => b.value - a.value)
    .slice(0, 5);
  const total = rows.reduce((sum, row) => sum + row.value, 0) || 1;

  return (
    <VisualPanel dark={dark} icon={Layers3} title="보유 노출 지도" description={portfolioCopy(riskMode)}>
      {rows.length === 0 ? (
        <div className={cn("rounded-[1rem] p-3 text-sm font-semibold leading-6", dark ? "bg-slate-950/44 text-slate-300" : "bg-slate-50 text-slate-600")}>
          아직 보유 종목이 없어 노출 지도를 만들 수 없습니다. 가상 매수를 하면 비중과 수익률이 이곳에 표시됩니다.
        </div>
      ) : (
        <div className="space-y-2">
          {rows.map((row) => {
            const width = Math.max(10, (row.value / total) * 100);
            return (
              <button
                key={row.holding.symbol}
                type="button"
                className="grid w-full grid-cols-[4.5rem_1fr_auto] items-center gap-2 text-left"
                onClick={() => onOpen(row.holding.symbol)}
              >
                <span className="truncate text-xs font-black">{row.stock?.name ?? row.holding.symbol}</span>
                <span className={cn("h-7 overflow-hidden rounded-full", dark ? "bg-slate-900" : "bg-slate-100")}>
                  <span
                    className={cn("block h-full rounded-full", row.returnRate >= 0 ? "bg-emerald-500" : "bg-red-500")}
                    style={{ width: `${width}%` }}
                  />
                </span>
                <span className={cn("numeric text-xs font-black", row.returnRate >= 0 ? "text-emerald-600" : "text-red-600")}>
                  {formatPercent(row.returnRate)}
                </span>
              </button>
            );
          })}
        </div>
      )}
    </VisualPanel>
  );
}

export function RecommendationFitMatrix({
  recommendations,
  stocks,
  dark,
  mode,
  onOpen,
}: {
  recommendations: Recommendation[];
  stocks: StockMock[];
  dark: boolean;
  mode: ViewMode;
  onOpen: (symbol: string) => void;
}) {
  const experience = skillExperience(mode);
  const rows = recommendations
    .slice(0, experience.primaryItemCount)
    .map((recommendation) => ({
      recommendation,
      stock: stocks.find((item) => item.symbol === recommendation.symbol),
    }))
    .filter((item): item is { recommendation: Recommendation; stock: StockMock } => Boolean(item.stock));

  return (
    <VisualPanel
      dark={dark}
      icon={Target}
      title={mode.skillMode === "BEGINNER" ? "상위 후보 쉬운 비교" : mode.skillMode === "EXPERT" ? "상위 후보 팩터 비교" : "상위 후보 빠른 비교"}
      description={recommendationCopy(mode)}
    >
      <div className="space-y-1.5">
        {rows.map(({ recommendation, stock }) => (
          <button
            key={stock.symbol}
            type="button"
            className={cn(
              "grid w-full grid-cols-[1.6rem_1fr_auto] items-center gap-2.5 rounded-[0.85rem] px-2.5 py-2 text-left transition-colors",
              dark ? "hover:bg-slate-900/70" : "hover:bg-slate-50",
            )}
            onClick={() => onOpen(stock.symbol)}
          >
            <span className={cn("flex h-6 w-6 items-center justify-center rounded-full text-[10px] font-black", dark ? "bg-slate-900 text-slate-300" : "bg-slate-100 text-slate-600")}>
              {recommendation.rank}
            </span>
            <div className="min-w-0">
              <p className="truncate text-sm font-black tracking-[0]">{stock.name}</p>
              <p className={cn("mt-0.5 truncate text-[11px] font-bold", dark ? "text-slate-400" : "text-slate-500")}>
                {stock.sector} · 위험 {riskLabel(stock.riskLevel)}
              </p>
            </div>
            <div className="grid w-16 gap-1">
              <span className="numeric text-right text-sm font-black text-[color:var(--app-accent-strong,#1d4ed8)]">{recommendation.fitScore}</span>
              <span className={cn("h-1.5 overflow-hidden rounded-full", dark ? "bg-slate-800" : "bg-slate-200")}>
                <span className="block h-full rounded-full bg-[color:var(--app-accent-bg,#2563eb)]" style={{ width: `${clamp(recommendation.fitScore)}%` }} />
              </span>
            </div>
          </button>
        ))}
      </div>
    </VisualPanel>
  );
}

export function WatchSignalTimeline({
  stocks,
  dark,
  mode,
}: {
  stocks: StockMock[];
  dark: boolean;
  mode: ViewMode;
}) {
  const visible = stocks.slice(0, skillExperience(mode).primaryItemCount);

  return (
    <VisualPanel dark={dark} icon={Signal} title="관심 신호 타임라인" description={watchCopy(mode)}>
      {visible.length === 0 ? (
        <div className={cn("rounded-[1rem] p-3 text-sm font-semibold", dark ? "bg-slate-950/44 text-slate-300" : "bg-slate-50 text-slate-600")}>
          관심 종목을 추가하면 가격, 뉴스, 위험 신호가 시간순으로 정리됩니다.
        </div>
      ) : (
        <div className="space-y-3">
          {visible.map((stock, index) => (
            <div key={stock.symbol} className="grid grid-cols-[1.5rem_1fr_auto] items-center gap-2">
              <span className={cn("flex h-6 w-6 items-center justify-center rounded-full text-[10px] font-black", signalTone(stock.changeRate, dark))}>
                {index + 1}
              </span>
              <div className="min-w-0">
                <p className="truncate text-sm font-black tracking-[0]">{stock.name}</p>
                <p className={cn("text-[11px] font-bold", dark ? "text-slate-400" : "text-slate-500")}>
                  뉴스 {stock.newsMomentumScore} · 모멘텀 {stock.momentumScore}
                </p>
              </div>
              <span className={cn("numeric text-xs font-black", stock.changeRate >= 0 ? "text-emerald-600" : "text-red-600")}>
                {formatPercent(stock.changeRate)}
              </span>
            </div>
          ))}
        </div>
      )}
    </VisualPanel>
  );
}

export function MarketHeatmapPanel({
  stocks,
  dark,
  mode,
  onOpen,
}: {
  stocks: StockMock[];
  dark: boolean;
  mode: ViewMode;
  onOpen: (symbol: string) => void;
}) {
  const experience = skillExperience(mode);
  const ranked = [...stocks]
    .sort((a, b) => {
      if (mode.riskMode === "AGGRESSIVE") return b.momentumScore - a.momentumScore;
      if (mode.riskMode === "SAFE") return b.stabilityScore - a.stabilityScore;
      return Math.abs(b.changeRate) - Math.abs(a.changeRate);
    })
    .slice(0, mode.skillMode === "BEGINNER" ? 6 : experience.primaryItemCount + 4);

  return (
    <VisualPanel dark={dark} icon={BarChart3} title="시장 열지도" description={marketCopy(mode)}>
      <div className="grid grid-cols-3 gap-1.5">
        {ranked.map((stock) => (
          <button
            key={stock.symbol}
            type="button"
            className={cn(
              "min-h-[58px] rounded-[0.95rem] p-2 text-left transition-[transform,filter] active:scale-[0.98]",
              heatTone(stock, mode.riskMode, dark),
            )}
            onClick={() => onOpen(stock.symbol)}
          >
            <p className="truncate text-[11px] font-black tracking-[0]">{stock.name}</p>
            <p className="numeric mt-1 text-sm font-black">{formatPercent(stock.changeRate)}</p>
            <p className="mt-0.5 truncate text-[10px] font-bold opacity-70">{stock.sector}</p>
          </button>
        ))}
      </div>
    </VisualPanel>
  );
}

function VisualPanel({
  dark,
  icon: Icon,
  title,
  description,
  children,
}: {
  dark: boolean;
  icon: LucideIcon;
  title: string;
  description: string;
  children: ReactNode;
}) {
  return (
    <section
      className={cn(
        "rounded-[1.25rem] border p-3.5 shadow-[0_16px_34px_rgba(29,48,83,0.06)]",
        dark ? "border-slate-700/80 bg-slate-950/26" : "border-slate-200/70 bg-white/58",
      )}
    >
      <div className="mb-3 flex items-start gap-2.5">
        <span className={cn("flex h-9 w-9 shrink-0 items-center justify-center rounded-[0.9rem]", dark ? "bg-slate-900 text-slate-200" : "bg-slate-100 text-slate-700")}>
          <Icon className="h-4 w-4" />
        </span>
        <div className="min-w-0">
          <h3 className="text-sm font-black tracking-[0]">{title}</h3>
          <p className={cn("mt-0.5 text-[11px] font-semibold leading-4", dark ? "text-slate-400" : "text-slate-500")}>
            {description}
          </p>
        </div>
      </div>
      {children}
    </section>
  );
}

function LegendRow({ dark, label, value, tone }: { dark: boolean; label: string; value: string; tone: Tone }) {
  return (
    <div className={cn("flex items-center justify-between rounded-[0.85rem] px-3 py-2", dark ? "bg-slate-950/50" : "bg-white/76")}>
      <span className="flex items-center gap-2 text-xs font-black">
        <span className={cn("h-2.5 w-2.5 rounded-full", dotTone(tone))} />
        {label}
      </span>
      <span className="numeric text-xs font-black">{value}</span>
    </div>
  );
}

function dotTone(tone: Tone) {
  const tones: Record<Tone, string> = {
    blue: "bg-[color:var(--app-accent-bg,#2563eb)]",
    green: "bg-emerald-500",
    amber: "bg-amber-500",
    red: "bg-red-500",
    slate: "bg-slate-500",
  };
  return tones[tone];
}

function signalTone(changeRate: number, dark: boolean) {
  if (changeRate >= 0) return dark ? "bg-emerald-300 text-slate-950" : "bg-emerald-500 text-white";
  return dark ? "bg-red-300 text-slate-950" : "bg-red-500 text-white";
}

function heatTone(stock: StockMock, riskMode: InvestmentRiskMode, dark: boolean) {
  const positive = stock.changeRate >= 0;
  if (riskMode === "SAFE") {
    return dark ? "bg-emerald-300/12 text-emerald-100 ring-1 ring-emerald-300/18" : "bg-emerald-50 text-emerald-900 ring-1 ring-emerald-100";
  }
  if (riskMode === "AGGRESSIVE") {
    return positive
      ? dark
        ? "bg-red-300/14 text-red-100 ring-1 ring-red-300/20"
        : "bg-red-50 text-red-900 ring-1 ring-red-100"
      : dark
        ? "bg-slate-900 text-slate-300 ring-1 ring-slate-700"
        : "bg-slate-100 text-slate-700 ring-1 ring-slate-200";
  }
  return positive
    ? dark
      ? "bg-sky-300/14 text-sky-100 ring-1 ring-sky-300/20"
      : "bg-[color:var(--app-accent-soft,#eff6ff)] text-[color:var(--app-accent-strong,#1d4ed8)] ring-1 ring-[color:var(--app-accent-soft,#dbeafe)]"
    : dark
      ? "bg-amber-300/14 text-amber-100 ring-1 ring-amber-300/20"
      : "bg-amber-50 text-amber-900 ring-1 ring-amber-100";
}

function allocationCopy(riskMode: InvestmentRiskMode, skillMode: ViewMode["skillMode"]) {
  if (skillMode === "BEGINNER") return "현금과 보유만 먼저 구분합니다.";
  if (skillMode === "EXPERT") return "현금 여력과 위험 노출을 동시에 봅니다.";
  if (riskMode === "SAFE") return "현금과 방어 비중을 먼저 확인합니다.";
  if (riskMode === "AGGRESSIVE") return "보유 노출이 얼마나 커졌는지 먼저 봅니다.";
  return "현금과 보유의 균형을 확인합니다.";
}

function portfolioCopy(riskMode: InvestmentRiskMode) {
  if (riskMode === "SAFE") return "큰 손실 구간을 만들 수 있는 집중 종목을 찾습니다.";
  if (riskMode === "AGGRESSIVE") return "수익 기여와 과열 노출을 함께 봅니다.";
  return "비중과 성과가 한 종목에 쏠렸는지 확인합니다.";
}

function recommendationCopy(mode: ViewMode) {
  if (mode.skillMode === "BEGINNER") return "추천 이유를 점수보다 쉬운 비교로 보여줍니다.";
  if (mode.skillMode === "EXPERT") return "팩터별 점수로 추천 우선순위를 검토합니다.";
  return "적합도, 재무, 흐름을 같은 눈금으로 비교합니다.";
}

function watchCopy(mode: ViewMode) {
  if (mode.riskMode === "SAFE") return "관심 종목의 위험 신호를 먼저 정리합니다.";
  if (mode.riskMode === "AGGRESSIVE") return "가격과 뉴스 반응이 큰 종목을 먼저 봅니다.";
  return "관심 종목의 변화 순서를 빠르게 훑습니다.";
}

function marketCopy(mode: ViewMode) {
  if (mode.riskMode === "SAFE") return "안정성이 높은 종목과 금리 부담을 함께 봅니다.";
  if (mode.riskMode === "AGGRESSIVE") return "모멘텀과 열기가 강한 영역을 먼저 드러냅니다.";
  return "상승, 하락, 거래량을 균형 있게 비교합니다.";
}

function clamp(value: number) {
  return Math.max(0, Math.min(100, value));
}
