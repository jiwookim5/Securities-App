"use client";

import { Activity, Gauge, Layers3, ShieldCheck, TrendingUp } from "lucide-react";
import type { ReactNode } from "react";
import { GraphCaption } from "@/components/dashboard/DashboardPrimitives";
import { AllocationRingPanel } from "@/components/dashboard/TabVisualizations";
import { Card } from "@/components/ui/Card";
import { appThemes, resolveTabMode, skillExperience } from "@/features/dashboard/viewConfig";
import {
  portfolioMarketValue,
  totalEvaluationAmount,
  totalReturnRate,
} from "@/features/portfolio/tradeEngine";
import { cn } from "@/lib/cn";
import { formatKRW, formatPercent } from "@/lib/format";
import { useDemoStore } from "@/lib/demoStore";
import type { DashboardSubTabId, StockMock, ViewMode } from "@/types/domain";

export function MyStatusPanel({ subTab }: { subTab: DashboardSubTabId }) {
  if (subTab === "ASSET_SUMMARY.ALLOCATION") return <AssetAllocation />;
  if (subTab === "ASSET_SUMMARY.PERFORMANCE") return <AssetPerformance />;
  return <AssetSummary />;
}

function AssetSummary() {
  const { state } = useDemoStore();
  const marketValue = portfolioMarketValue(state.portfolio, state.stocks);
  const total = totalEvaluationAmount(state.portfolio, state.stocks);
  const returnRate = totalReturnRate(state.portfolio, state.stocks);
  const theme = appThemes[state.dynamicUI.themeId];
  const mode = resolveTabMode(state.dynamicUI, "ASSET_SUMMARY");
  const dark = Boolean(theme.isDark);
  const experience = skillExperience(mode);
  const cashWeight = total > 0 ? (state.portfolio.cashBalance / total) * 100 : 0;
  const holdingsWeight = total > 0 ? (marketValue / total) * 100 : 0;

  return (
    <Card variant="hero" className={cn("overflow-hidden", theme.cardClassName)}>
      <div className={cn("relative overflow-hidden border-b p-3.5", heroSurface(mode, dark))}>
        <div
          aria-hidden="true"
          className={cn(
            "absolute inset-x-4 top-0 h-px",
            dark ? "bg-white/14" : "bg-white/90",
          )}
        />
        <div className="relative flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className={cn("text-[11px] font-black", mutedText(dark))}>자산 현황</p>
            <h2 className="mt-1 text-[18px] font-black tracking-[0]">총 평가금액</h2>
          </div>
          <span
            className={cn(
              "numeric shrink-0 rounded-full px-2.5 py-1 text-xs font-black",
              returnTone(returnRate, dark),
            )}
          >
            {formatPercent(returnRate)}
          </span>
        </div>

        <div className="relative mt-3.5">
          <p className={cn("text-xs font-semibold", mutedText(dark))}>현재 가상 자산 총액</p>
          <div className="mt-1 flex items-end justify-between gap-3">
            <strong className="numeric block break-keep text-[30px] font-black leading-[2.1rem] tracking-[0]">
              {formatKRW(total)}
            </strong>
            <span
              className={cn(
                "mb-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-[1rem]",
                returnTone(returnRate, dark),
              )}
            >
              <TrendingUp className="h-5 w-5" />
            </span>
          </div>
        </div>

        <div className="relative mt-3.5 grid grid-cols-2 gap-2.5">
          <HeroStat
            dark={dark}
            label="현금"
            value={formatKRW(state.portfolio.cashBalance)}
            tone="blue"
          />
          <HeroStat
            dark={dark}
            label="보유 평가금액"
            value={formatKRW(marketValue)}
            tone="amber"
          />
        </div>

        <AllocationBar
          cashWeight={cashWeight}
          holdingsWeight={holdingsWeight}
          dark={dark}
          className="relative mt-3"
        />
      </div>

      <div className={cn("space-y-3 p-3", dark ? "bg-[#0d1828]/54" : "bg-white/44")}>
        {mode.skillMode === "BEGINNER" ? (
          <AssetModeCue
            dark={dark}
            lens="초보자용"
            text={beginnerAssetGuideText(holdingsWeight, returnRate)}
          />
        ) : null}
        {experience.showComparisonVisual ? (
          <AllocationRingPanel
            cashWeight={cashWeight}
            holdingsWeight={holdingsWeight}
            dark={dark}
            mode={mode}
          />
        ) : null}
        {experience.showAdvancedMetrics ? (
          <ExpertAssetDiagnostics
            cashWeight={cashWeight}
            holdingsWeight={holdingsWeight}
            returnRate={returnRate}
            dark={dark}
          />
        ) : null}
      </div>
    </Card>
  );
}

function AssetAllocation() {
  const { state } = useDemoStore();
  const theme = appThemes[state.dynamicUI.themeId];
  const mode = resolveTabMode(state.dynamicUI, "ASSET_SUMMARY");
  const dark = Boolean(theme.isDark);
  const experience = skillExperience(mode);
  const marketValue = portfolioMarketValue(state.portfolio, state.stocks);
  const total = totalEvaluationAmount(state.portfolio, state.stocks);
  const cashWeight = total > 0 ? (state.portfolio.cashBalance / total) * 100 : 0;
  const holdingsWeight = total > 0 ? (marketValue / total) * 100 : 0;
  const sourceStocks =
    state.portfolio.holdings.length > 0
      ? state.portfolio.holdings
          .map((holding) => state.stocks.find((stock) => stock.symbol === holding.symbol))
          .filter((stock): stock is StockMock => Boolean(stock))
      : state.recommendations
          .slice(0, mode.density === "LOW" ? 3 : 5)
          .map((item) => state.stocks.find((stock) => stock.symbol === item.symbol))
          .filter((stock): stock is StockMock => Boolean(stock));
  const sectorRows = aggregateBy(sourceStocks, "sector").slice(0, experience.primaryItemCount);
  const riskRows = aggregateBy(sourceStocks, "riskLevel").slice(0, experience.primaryItemCount).map((row) => ({
    ...row,
    label: row.label === "LOW" ? "낮음" : row.label === "MEDIUM" ? "중간" : "높음",
  }));

  return (
    <Card variant="panel" className={cn("overflow-hidden", theme.cardClassName)}>
      <Header
        title="자산 배분"
        badge={state.portfolio.holdings.length > 0 ? "보유 기준" : "추천 기준"}
        dark={dark}
      />
      <div className="space-y-3 p-3.5">
        <Panel dark={dark} emphasis>
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className={mutedText(dark)}>현금/보유 비중</p>
              <strong className="mt-1 block text-lg tracking-[0]">
                현금 {cashWeight.toFixed(0)}% · 보유 {holdingsWeight.toFixed(0)}%
              </strong>
            </div>
            <Layers3 className={cn("h-5 w-5", dark ? "text-sky-200" : "text-blue-600")} />
          </div>
          <AllocationBar cashWeight={cashWeight} holdingsWeight={holdingsWeight} dark={dark} />
        </Panel>

        {experience.showComparisonVisual ? (
          <div className="grid grid-cols-1 gap-3">
            <DistributionBlock title={mode.skillMode === "EXPERT" ? "섹터 노출" : "섹터 비중"} rows={sectorRows} dark={dark} />
            <DistributionBlock title={mode.skillMode === "EXPERT" ? "위험 버킷" : "위험도 비중"} rows={riskRows} dark={dark} />
          </div>
        ) : null}

        {mode.skillMode === "BEGINNER" ? (
          <ModeNote dark={dark} text="초보자 화면에서는 현금과 보유 두 축만 먼저 봅니다. 섹터나 위험도 표는 정보량을 높이면 펼쳐집니다." />
        ) : null}

        <ModeNote
          dark={dark}
          text={
            mode.riskMode === "SAFE"
              ? "안정형에서는 현금, ETF, 낮은 위험 비중을 먼저 확인합니다."
              : mode.riskMode === "AGGRESSIVE"
                ? "공격형에서는 기회 섹터와 변동성 노출을 같이 봅니다."
                : "균형형에서는 현금과 보유, 섹터 쏠림을 함께 봅니다."
          }
        />
      </div>
    </Card>
  );
}

function AssetPerformance() {
  const { state } = useDemoStore();
  const theme = appThemes[state.dynamicUI.themeId];
  const mode = resolveTabMode(state.dynamicUI, "ASSET_SUMMARY");
  const dark = Boolean(theme.isDark);
  const experience = skillExperience(mode);
  const returnRate = totalReturnRate(state.portfolio, state.stocks);
  const marketValue = portfolioMarketValue(state.portfolio, state.stocks);
  const total = totalEvaluationAmount(state.portfolio, state.stocks);
  const cashWeight = total > 0 ? (state.portfolio.cashBalance / total) * 100 : 0;
  const holdingsWeight = total > 0 ? (marketValue / total) * 100 : 0;
  const trend = [
    { label: "1일", value: returnRate / 5 },
    { label: "1주", value: returnRate / 2 },
    { label: "1개월", value: returnRate },
  ];
  const max = Math.max(1, ...trend.map((item) => Math.abs(item.value)));

  return (
    <Card variant="panel" className={cn("overflow-hidden", theme.cardClassName)}>
      <Header
        title="성과"
        badge={mode.skillMode === "EXPERT" ? "전문가 보기" : "흐름 보기"}
        dark={dark}
      />
      <div className="space-y-3 p-3.5">
        <Panel dark={dark} emphasis>
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className={mutedText(dark)}>현재 총 수익률</p>
              <strong
                className={cn(
                  "numeric mt-1 block text-3xl tracking-[0]",
                  returnRate >= 0 ? "text-emerald-600" : "text-red-600",
                )}
              >
                {formatPercent(returnRate)}
              </strong>
            </div>
            <Activity className={cn("h-7 w-7", returnRate >= 0 ? "text-emerald-500" : "text-red-500")} />
          </div>
          <PerformanceSparkline positive={returnRate >= 0} dark={dark} />
          {experience.showComparisonVisual ? (
            <GraphCaption
              dark={dark}
              className="mt-3"
              items={[
                { label: "선", value: "수익률 방향" },
                { label: "막대", value: "기간별 변화폭" },
                { label: "색", value: returnRate >= 0 ? "수익 우위" : "손실 우위" },
              ]}
            />
          ) : null}
        </Panel>

        {experience.showComparisonVisual ? (
        <Panel dark={dark}>
          <p className="text-sm font-semibold">기간별 변화</p>
          <div className="mt-3 space-y-3">
            {trend.map((item) => (
              <div key={item.label}>
                <div className="flex justify-between text-xs">
                  <span className={mutedText(dark)}>{item.label}</span>
                  <span className={item.value >= 0 ? "text-emerald-600" : "text-red-600"}>
                    {formatPercent(item.value)}
                  </span>
                </div>
                <div className={cn("mt-1 h-2 overflow-hidden rounded-full", dark ? "bg-slate-800" : "bg-slate-100")}>
                  <div
                    className={cn("h-full rounded-full", item.value >= 0 ? "bg-emerald-500" : "bg-red-500")}
                    style={{ width: `${Math.max(8, (Math.abs(item.value) / max) * 100)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </Panel>
        ) : null}

        {experience.showAdvancedMetrics ? (
          <ExpertAssetDiagnostics
            cashWeight={cashWeight}
            holdingsWeight={holdingsWeight}
            returnRate={returnRate}
            dark={dark}
          />
        ) : null}

        {mode.density !== "LOW" ? (
          <ModeNote
            dark={dark}
            text={
              state.portfolio.holdings.length === 0
                ? "아직 보유 종목이 없어 성과는 현금 대기 상태입니다. 추천 탭에서 첫 후보를 검토해볼 수 있어요."
                : "성과 탭은 수익률 변화와 보유 비중이 함께 움직이는지 확인하는 화면입니다."
            }
          />
        ) : null}
      </div>
    </Card>
  );
}

function Header({ title, badge, dark }: { title: string; badge: string; dark: boolean }) {
  return (
    <div
      className={cn(
        "flex items-start justify-between gap-3 border-b px-4 pb-3.5 pt-4",
        dark ? "border-slate-800" : "border-slate-100",
      )}
    >
      <div>
        <p className={cn("text-[11px] font-black", mutedText(dark))}>자산 현황</p>
        <h2 className="mt-1 text-lg font-black tracking-[0]">{title}</h2>
      </div>
      <span
        className={cn(
          "rounded-full px-2.5 py-1 text-xs font-black",
          dark ? "bg-[color:var(--app-accent-soft,rgba(56,189,248,0.15))] text-[color:var(--app-accent-bg,#38bdf8)]" : "bg-[color:var(--app-accent-soft,#eff6ff)] text-[color:var(--app-accent-strong,#1d4ed8)]",
        )}
      >
        {badge}
      </span>
    </div>
  );
}

function Panel({
  children,
  dark,
  emphasis = false,
}: {
  children: ReactNode;
  dark: boolean;
  emphasis?: boolean;
}) {
  return (
    <div
      className={cn(
        "rounded-[1.1rem] border p-3.5",
        emphasis && "shadow-[0_14px_30px_rgba(29,48,83,0.07)]",
        dark ? "border-slate-700/80 bg-[#08111f]/72" : "border-slate-200/70 bg-white/66",
      )}
    >
      {children}
    </div>
  );
}

function AllocationBar({
  cashWeight,
  holdingsWeight,
  dark,
  className,
}: {
  cashWeight: number;
  holdingsWeight: number;
  dark: boolean;
  className?: string;
}) {
  const cash = clampPercent(cashWeight);
  const holdings = clampPercent(holdingsWeight);

  return (
    <div className={className}>
      <div className={cn("overflow-hidden rounded-full shadow-[inset_0_1px_2px_rgba(15,23,42,0.10)]", dark ? "bg-slate-900" : "bg-white/82")}>
        <div className="flex h-3 w-full">
          <div className="bg-[color:var(--app-accent-bg,#2563eb)]" style={{ width: `${cash}%` }} />
          <div className={dark ? "bg-amber-300" : "bg-amber-500"} style={{ width: `${holdings}%` }} />
        </div>
      </div>
      <div className={cn("mt-2 flex justify-between text-[11px] font-bold", mutedText(dark))}>
        <span>현금 {cash.toFixed(0)}%</span>
        <span>보유 {holdings.toFixed(0)}%</span>
      </div>
    </div>
  );
}

function HeroStat({
  dark,
  label,
  value,
  tone,
}: {
  dark: boolean;
  label: string;
  value: string;
  tone: "blue" | "amber";
}) {
  return (
    <div className={cn("min-h-[62px] rounded-[1rem] border px-3 py-2.5", heroStatTone(tone, dark))}>
      <p className={cn("text-[11px] font-bold", mutedText(dark))}>{label}</p>
      <strong className="numeric mt-1 block break-keep text-sm font-black leading-5 tracking-[0]">
        {value}
      </strong>
    </div>
  );
}

function DistributionBlock({
  title,
  rows,
  dark,
}: {
  title: string;
  rows: { label: string; value: number }[];
  dark: boolean;
}) {
  const total = rows.reduce((sum, row) => sum + row.value, 0) || 1;

  return (
    <Panel dark={dark}>
      <p className="text-sm font-semibold">{title}</p>
      <div className="mt-3 space-y-2.5">
        {rows.map((row) => {
          const percent = (row.value / total) * 100;
          return (
            <div key={row.label}>
              <div className="flex justify-between text-xs">
                <span className={mutedText(dark)}>{row.label}</span>
                <span>{percent.toFixed(0)}%</span>
              </div>
              <div className={cn("mt-1 h-2 overflow-hidden rounded-full", dark ? "bg-slate-800" : "bg-slate-100")}>
                <div
                  className="h-full rounded-full bg-[color:var(--app-accent-bg,#2563eb)]"
                  style={{ width: `${percent}%` }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </Panel>
  );
}

function PerformanceSparkline({ positive, dark }: { positive: boolean; dark: boolean }) {
  const stroke = positive ? "#10b981" : "#ef4444";
  const fill = positive
    ? dark
      ? "rgba(16,185,129,0.14)"
      : "rgba(16,185,129,0.10)"
    : dark
      ? "rgba(239,68,68,0.14)"
      : "rgba(239,68,68,0.10)";

  return (
    <svg viewBox="0 0 260 72" className="mt-4 h-[72px] w-full" role="img" aria-label="수익률 흐름 그래프">
      <path d="M8 58 C42 48, 58 52, 83 41 S128 23, 154 34 S198 52, 252 18" fill="none" stroke={dark ? "rgba(226,232,240,.16)" : "rgba(15,23,42,.10)"} strokeWidth="10" strokeLinecap="round" />
      <path d="M8 58 C42 48, 58 52, 83 41 S128 23, 154 34 S198 52, 252 18" fill="none" stroke={stroke} strokeWidth="4" strokeLinecap="round" />
      <path d="M8 60 C42 50, 58 54, 83 43 S128 25, 154 36 S198 54, 252 20 L252 70 L8 70 Z" fill={fill} />
      <circle cx="252" cy="18" r="5" fill={stroke} />
    </svg>
  );
}

function ModeNote({ text, dark }: { text: string; dark: boolean }) {
  return (
    <p
      className={cn(
        "rounded-[1rem] px-3.5 py-3 text-xs font-semibold leading-5",
        dark ? "bg-[color:var(--app-accent-soft,rgba(56,189,248,0.15))] text-slate-300" : "bg-[color:var(--app-accent-soft,#eff6ff)] text-[color:var(--app-accent-strong,#1d4ed8)]",
      )}
    >
      {text}
    </p>
  );
}

function AssetModeCue({
  dark,
  lens,
  text,
}: {
  dark: boolean;
  lens: string;
  text: string;
}) {
  return (
    <Panel dark={dark} emphasis>
      <div className="flex items-start gap-3">
        <span
          className={cn(
            "flex h-9 w-9 shrink-0 items-center justify-center rounded-[0.95rem]",
            dark ? "bg-emerald-300/15 text-emerald-200" : "bg-emerald-50 text-emerald-700",
          )}
        >
          <ShieldCheck className="h-4 w-4" />
        </span>
        <div className="min-w-0">
          <p className="text-sm font-black tracking-[0]">{lens} 자산 읽기</p>
          <p className={cn("mt-1 text-xs font-semibold leading-5", mutedText(dark))}>{text}</p>
        </div>
      </div>
    </Panel>
  );
}

function ExpertAssetDiagnostics({
  cashWeight,
  holdingsWeight,
  returnRate,
  dark,
}: {
  cashWeight: number;
  holdingsWeight: number;
  returnRate: number;
  dark: boolean;
}) {
  const riskBudget = Math.max(0, Math.min(100, 100 - Math.abs(returnRate) * 8));

  return (
    <Panel dark={dark}>
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="text-sm font-black tracking-[0]">전문가 진단 지표</p>
          <p className={cn("mt-0.5 text-xs font-semibold", mutedText(dark))}>
            현금 여력, 노출, 손익 변동을 함께 봅니다.
          </p>
        </div>
        <Gauge className={cn("h-5 w-5", dark ? "text-cyan-200" : "text-blue-600")} />
      </div>
      <div className="mt-3 grid grid-cols-3 gap-2">
        <MiniGauge dark={dark} label="현금 여력" value={cashWeight} />
        <MiniGauge dark={dark} label="노출" value={holdingsWeight} />
        <MiniGauge dark={dark} label="위험 여유" value={riskBudget} />
      </div>
    </Panel>
  );
}

function MiniGauge({ dark, label, value }: { dark: boolean; label: string; value: number }) {
  const width = Math.max(5, Math.min(100, value));

  return (
    <div className={cn("rounded-[0.9rem] px-2.5 py-2", dark ? "bg-slate-950/46" : "bg-white/74")}>
      <p className={cn("text-[10px] font-black", mutedText(dark))}>{label}</p>
      <p className="numeric mt-1 text-sm font-black">{width.toFixed(0)}%</p>
      <div className={cn("mt-1.5 h-1.5 overflow-hidden rounded-full", dark ? "bg-slate-800" : "bg-slate-100")}>
        <div className="h-full rounded-full bg-[color:var(--app-accent-bg,#2563eb)]" style={{ width: `${width}%` }} />
      </div>
    </div>
  );
}

function beginnerAssetGuideText(holdingsWeight: number, returnRate: number) {
  if (holdingsWeight < 5) return "현금이 대부분이면 바로 매수하기보다 첫 후보 1~2개만 고르세요.";
  if (returnRate >= 0) return "총액이 늘었는지 확인한 뒤, 보유 금액이 한 종목에 몰렸는지 보세요.";
  return "손실일 때는 수익률보다 보유 비중을 먼저 보세요. 비중이 큰 종목부터 이유를 확인합니다.";
}

function aggregateBy(stocks: StockMock[], key: "sector" | "riskLevel") {
  const map = new Map<string, number>();
  for (const stock of stocks) {
    map.set(stock[key], (map.get(stock[key]) ?? 0) + 1);
  }
  return Array.from(map.entries())
    .map(([label, value]) => ({ label, value }))
    .sort((a, b) => b.value - a.value);
}

function mutedText(dark: boolean) {
  return dark ? "text-slate-400" : "text-slate-500";
}

function returnTone(value: number, dark: boolean) {
  if (value >= 0) return dark ? "bg-emerald-400/15 text-emerald-200" : "bg-emerald-50 text-emerald-700";
  return dark ? "bg-red-400/15 text-red-200" : "bg-red-50 text-red-700";
}

function heroSurface(mode: ViewMode, dark: boolean) {
  if (dark) return "border-slate-800 bg-[linear-gradient(155deg,#07111f_0%,#0d1b2e_58%,#07111f_100%)]";
  if (mode.riskMode === "SAFE") {
    return "border-emerald-100 bg-[linear-gradient(150deg,#ffffff_0%,#eefaf3_50%,#e7f5ff_100%)]";
  }
  if (mode.riskMode === "AGGRESSIVE") {
    return "border-red-100 bg-[linear-gradient(150deg,#ffffff_0%,#fff1e8_48%,#f2f6ff_100%)]";
  }
  return "border-slate-100 bg-[linear-gradient(145deg,#ffffff_0%,#f4f8ff_46%,#edf8f2_100%)]";
}

function heroStatTone(tone: "blue" | "amber", dark: boolean) {
  if (dark) {
    return tone === "blue"
      ? "border-[color:var(--app-accent-soft,rgba(56,189,248,0.15))] bg-[color:var(--app-accent-soft,rgba(56,189,248,0.08))]"
      : "border-amber-300/16 bg-amber-300/8";
  }
  return tone === "blue"
    ? "border-[color:var(--app-accent-soft,#dbeafe)] bg-white/74 text-[color:var(--app-accent-strong,#1d4ed8)]"
    : "border-amber-100 bg-white/74 text-amber-950";
}

function clampPercent(value: number) {
  return Math.max(0, Math.min(100, value));
}
