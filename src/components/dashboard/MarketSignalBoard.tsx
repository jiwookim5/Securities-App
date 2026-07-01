"use client";

import { ArrowDown, ArrowUp, BarChart3, Landmark, Layers3, LineChart } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import {
  DashboardCard,
  GraphCaption,
  MetricTile,
  MiniSparkline,
  ScoreBar,
  SurfacePanel,
  mutedText,
  toneSurface,
} from "@/components/dashboard/DashboardPrimitives";
import { MarketHeatmapPanel } from "@/components/dashboard/TabVisualizations";
import { appThemes, resolveTabMode, skillExperience } from "@/features/dashboard/viewConfig";
import { getMarketRanking } from "@/features/stocks/stockLookup";
import { cn } from "@/lib/cn";
import { formatKRW, formatPercent } from "@/lib/format";
import { useDemoStore } from "@/lib/demoStore";
import type { DashboardSubTabId, RankingType } from "@/types/domain";

const bonds = [
  { name: "국고채 3년", yield: "3.28%", change: "-0.04%p", note: "단기 안정성 확인" },
  { name: "국고채 10년", yield: "3.41%", change: "-0.02%p", note: "중장기 금리 흐름" },
  { name: "미국 10년물", yield: "4.18%", change: "+0.03%p", note: "성장주 부담 확인" },
];

const rankingMeta: Record<RankingType, { title: string; icon: LucideIcon; tone: "blue" | "green" | "amber" | "red" | "slate" }> = {
  GAINERS: { title: "급등", icon: ArrowUp, tone: "green" },
  LOSERS: { title: "급락", icon: ArrowDown, tone: "red" },
  VOLUME: { title: "거래량", icon: BarChart3, tone: "blue" },
  ETF: { title: "ETF", icon: Layers3, tone: "amber" },
};

export function MarketSignalBoard({ subTab }: { subTab: DashboardSubTabId }) {
  if (subTab === "MARKET.ETF") return <EtfMarket />;
  if (subTab === "MARKET.BONDS") return <BondMarket />;
  if (subTab === "MARKET.RANKING") return <RankingMarket />;
  return <StockMarket />;
}

function StockMarket() {
  const { state, dispatch } = useDemoStore();
  const theme = appThemes[state.dynamicUI.themeId];
  const mode = resolveTabMode(state.dynamicUI, "MARKET");
  const dark = Boolean(theme.isDark);
  const experience = skillExperience(mode);
  const rankingTypes =
    mode.skillMode === "BEGINNER"
      ? (mode.riskMode === "SAFE" ? (["LOSERS"] as RankingType[]) : (["GAINERS"] as RankingType[]))
      : mode.riskMode === "SAFE"
      ? (["LOSERS", "VOLUME", "GAINERS"] as RankingType[])
      : mode.riskMode === "AGGRESSIVE"
        ? (["GAINERS", "VOLUME", "LOSERS"] as RankingType[])
        : (["GAINERS", "LOSERS", "VOLUME"] as RankingType[]);

  return (
    <DashboardCard
      title="주식 시장"
      kicker="시장"
      description={marketDescription(mode.skillMode)}
      dark={dark}
      className={theme.cardClassName}
    >
      <div className={cn("grid gap-2", mode.skillMode === "BEGINNER" ? "grid-cols-2" : "grid-cols-3")}>
        {[
          <MetricTile key="up" icon={ArrowUp} label="급등" value={`${getMarketRanking(state.stocks, "GAINERS").length}개`} tone="green" dark={dark} />,
          <MetricTile key="down" icon={ArrowDown} label="급락" value={`${getMarketRanking(state.stocks, "LOSERS").length}개`} tone="red" dark={dark} />,
          <MetricTile key="volume" icon={BarChart3} label="거래량" value={`${getMarketRanking(state.stocks, "VOLUME").length}개`} tone="blue" dark={dark} />,
        ].slice(0, mode.skillMode === "BEGINNER" ? 2 : 3)}
      </div>

      {mode.skillMode === "BEGINNER" ? (
        <SurfacePanel dark={dark} emphasis>
          <p className="text-sm font-black tracking-[0]">초보자용 시장 읽기</p>
          <p className={cn("mt-1 text-xs font-semibold leading-5", mutedText(dark))}>
            급등과 급락 개수를 먼저 비교하세요. 급락이 더 많으면 매수를 서두르지 말고, 급등이 많으면 관심 종목만 좁혀보세요.
          </p>
        </SurfacePanel>
      ) : null}

      {experience.showComparisonVisual ? (
        <MarketHeatmapPanel
          stocks={state.stocks}
          dark={dark}
          mode={mode}
          onOpen={(symbol) => dispatch({ type: "OPEN_MODAL", modal: { type: "STOCK_DETAIL", symbol } })}
        />
      ) : null}

      {rankingTypes.map((rankingType) => {
        const meta = rankingMeta[rankingType];
        const Icon = meta.icon;
        const ranking = getMarketRanking(state.stocks, rankingType).slice(0, mode.skillMode === "EXPERT" ? 4 : mode.density === "LOW" ? 2 : 3);
        return (
          <SurfacePanel key={rankingType} dark={dark} emphasis>
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <span className={cn("flex h-9 w-9 items-center justify-center rounded-[0.95rem]", toneSurface(meta.tone, dark))}>
                  <Icon className="h-4 w-4" />
                </span>
                <span className="font-black tracking-[0]">{meta.title}</span>
              </div>
              <button
                className={cn("text-xs font-black", dark ? "text-sky-300" : "text-blue-600")}
                onClick={() => dispatch({ type: "OPEN_MODAL", modal: { type: "MARKET_RANKING", rankingType } })}
              >
                상위 {ranking.length}
              </button>
            </div>
            <RankingRows rankingType={rankingType} maxItems={ranking.length} />
          </SurfacePanel>
        );
      })}
    </DashboardCard>
  );
}

function EtfMarket() {
  const { state, dispatch } = useDemoStore();
  const theme = appThemes[state.dynamicUI.themeId];
  const mode = resolveTabMode(state.dynamicUI, "MARKET");
  const dark = Boolean(theme.isDark);
  const experience = skillExperience(mode);
  const etfs = getMarketRanking(state.stocks, "ETF").slice(0, experience.primaryItemCount);

  return (
    <DashboardCard
      title="ETF"
      kicker="시장"
      description="분산 투자 후보와 안정성 흐름을 확인합니다."
      badge={<CountBadge dark={dark}>{etfs.length}개</CountBadge>}
      dark={dark}
      className={theme.cardClassName}
    >
      <div className="space-y-3">
        {etfs.map((stock, index) => (
          <SurfacePanel key={stock.symbol} dark={dark}>
            <button
              className="grid w-full grid-cols-[36px_1fr_auto] items-center gap-3 text-left"
              onClick={() => dispatch({ type: "OPEN_MODAL", modal: { type: "STOCK_DETAIL", symbol: stock.symbol } })}
            >
              <span className={cn("flex h-9 w-9 items-center justify-center rounded-[0.95rem] text-sm font-black", toneSurface("amber", dark))}>
                {index + 1}
              </span>
              <span className="min-w-0">
                <span className="block truncate font-black tracking-[0]">{stock.name}</span>
                <span className={cn("text-xs font-semibold", mutedText(dark))}>
                  안정성 {stock.stabilityScore} · 모멘텀 {stock.momentumScore}
                </span>
              </span>
              <span className="text-right text-sm">
                <span className="numeric block font-black">{formatKRW(stock.currentPrice)}</span>
                <span className={stock.changeRate >= 0 ? "font-bold text-emerald-600" : "font-bold text-red-600"}>
                  {formatPercent(stock.changeRate)}
                </span>
              </span>
            </button>
            {experience.showSparkline ? (
              <MiniSparkline
                tone={stock.changeRate >= 0 ? "positive" : "negative"}
                dark={dark}
                points={stock.prices.map((point) => point.close)}
                volumePoints={stock.prices.map((point) => point.volume)}
              />
            ) : null}
          </SurfacePanel>
        ))}
      </div>
    </DashboardCard>
  );
}

function BondMarket() {
  const { state } = useDemoStore();
  const theme = appThemes[state.dynamicUI.themeId];
  const mode = resolveTabMode(state.dynamicUI, "MARKET");
  const dark = Boolean(theme.isDark);
  const experience = skillExperience(mode);

  return (
    <DashboardCard
      title="채권"
      kicker="시장"
      description="금리 흐름과 주식시장 부담을 함께 확인합니다."
      dark={dark}
      className={theme.cardClassName}
    >
      <SurfacePanel dark={dark} emphasis>
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className={cn("text-xs font-bold", mutedText(dark))}>금리 방향</p>
            <h3 className="mt-1 text-lg font-black tracking-[0]">단기 금리 완화</h3>
          </div>
          <LineChart className={cn("h-6 w-6", dark ? "text-sky-300" : "text-blue-600")} />
        </div>
        <MiniSparkline tone="neutral" dark={dark} />
        {experience.showComparisonVisual ? (
          <GraphCaption
            dark={dark}
            className="mt-2"
            items={[
              { label: "금리", value: "아래로 갈수록 완화" },
              { label: "주식", value: "성장주 부담 확인" },
              { label: "채권", value: "안정형 보조 지표" },
            ]}
          />
        ) : null}
      </SurfacePanel>

      {bonds.slice(0, mode.skillMode === "BEGINNER" ? 2 : 3).map((bond) => (
        <SurfacePanel key={bond.name} dark={dark}>
          <div className="flex items-start justify-between gap-3">
            <div className="flex min-w-0 items-center gap-2.5">
              <span className={cn("flex h-9 w-9 shrink-0 items-center justify-center rounded-[0.95rem]", toneSurface("slate", dark))}>
                <Landmark className="h-4 w-4" />
              </span>
              <div className="min-w-0">
                <p className="truncate font-black tracking-[0]">{bond.name}</p>
                <p className={cn("mt-1 text-xs font-semibold", mutedText(dark))}>{bond.note}</p>
              </div>
            </div>
            <div className="shrink-0 text-right">
              <p className="font-black">{bond.yield}</p>
              <p className={bond.change.startsWith("-") ? "text-xs font-bold text-emerald-600" : "text-xs font-bold text-red-600"}>{bond.change}</p>
            </div>
          </div>
        </SurfacePanel>
      ))}

      {experience.metricCount > 0 ? (
        <SurfacePanel dark={dark}>
          <p className="text-sm font-black tracking-[0]">해석</p>
          <p className={cn("mt-1 text-xs font-semibold leading-5", mutedText(dark))}>
            안정형은 금리 하락 시 채권과 배당형 자산의 흐름을 함께 보고, 공격형은 금리 반등이 성장주에 주는 부담을 확인합니다.
          </p>
          {experience.showAdvancedMetrics ? (
            <div className="mt-3 grid grid-cols-3 gap-2">
              <ScoreBar dark={dark} label="금리 민감" value={72} tone="blue" />
              <ScoreBar dark={dark} label="방어 신호" value={64} tone="green" />
              <ScoreBar dark={dark} label="성장주 부담" value={58} tone="amber" />
            </div>
          ) : null}
        </SurfacePanel>
      ) : null}
    </DashboardCard>
  );
}

function RankingMarket() {
  const { state, dispatch } = useDemoStore();
  const theme = appThemes[state.dynamicUI.themeId];
  const mode = resolveTabMode(state.dynamicUI, "MARKET");
  const dark = Boolean(theme.isDark);
  const experience = skillExperience(mode);
  const types: RankingType[] =
    mode.skillMode === "BEGINNER"
      ? ["GAINERS", "LOSERS"]
      : mode.density === "LOW"
        ? ["GAINERS", "LOSERS"]
        : ["GAINERS", "LOSERS", "VOLUME", "ETF"];

  return (
    <DashboardCard
      title="시장 랭킹"
      kicker="시장"
      description="랭킹별 흐름을 한 화면에서 비교합니다."
      dark={dark}
      className={theme.cardClassName}
    >
      {types.map((type) => {
        const meta = rankingMeta[type];
        const Icon = meta.icon;
        return (
          <SurfacePanel key={type} dark={dark}>
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <span className={cn("flex h-8 w-8 items-center justify-center rounded-[0.85rem]", toneSurface(meta.tone, dark))}>
                  <Icon className="h-4 w-4" />
                </span>
                <p className="font-black tracking-[0]">{meta.title}</p>
              </div>
              <button
                className={cn("text-xs font-black", dark ? "text-sky-300" : "text-blue-600")}
                onClick={() => dispatch({ type: "OPEN_MODAL", modal: { type: "MARKET_RANKING", rankingType: type } })}
              >
                전체 보기
              </button>
            </div>
            <RankingRows rankingType={type} maxItems={Math.min(4, experience.primaryItemCount)} />
          </SurfacePanel>
        );
      })}
    </DashboardCard>
  );
}

function RankingRows({ rankingType, maxItems }: { rankingType: RankingType; maxItems: number }) {
  const { state, dispatch } = useDemoStore();
  const theme = appThemes[state.dynamicUI.themeId];
  const dark = Boolean(theme.isDark);
  const ranking = getMarketRanking(state.stocks, rankingType).slice(0, maxItems);

  return (
    <div className="mt-3 space-y-2">
      {ranking.map((stock) => (
        <button
          key={stock.symbol}
          className="grid w-full grid-cols-[1fr_auto] items-center gap-3 text-left text-sm"
          onClick={(event) => {
            event.stopPropagation();
            dispatch({ type: "OPEN_MODAL", modal: { type: "STOCK_DETAIL", symbol: stock.symbol } });
          }}
        >
          <span className={cn("truncate font-semibold", dark ? "text-slate-300" : "text-slate-600")}>{stock.name}</span>
          <span className={stock.changeRate >= 0 ? "numeric font-black text-emerald-600" : "numeric font-black text-red-600"}>
            {formatPercent(stock.changeRate)}
          </span>
        </button>
      ))}
      {rankingType === "VOLUME" ? (
        <ScoreBar dark={dark} label="거래량 민감도" value={ranking[0]?.volumeSpikeScore ?? 0} tone="blue" />
      ) : null}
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

function marketDescription(skillMode: "BEGINNER" | "INTERMEDIATE" | "EXPERT") {
  if (skillMode === "BEGINNER") return "시장 분위기와 위험 신호를 쉬운 말로 먼저 봅니다.";
  if (skillMode === "EXPERT") return "열지도, 거래량, 금리 민감도까지 촘촘히 분석합니다.";
  return "상승, 하락, 거래량을 비교해 시장 흐름을 판단합니다.";
}
