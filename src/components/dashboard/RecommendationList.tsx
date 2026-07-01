"use client";

import { AlertTriangle, BarChart3, Eye, RotateCcw, ShoppingCart, Sparkles, Target, X } from "lucide-react";
import type { ReactNode } from "react";
import { RecommendationFitMatrix } from "@/components/dashboard/TabVisualizations";
import {
  DashboardCard,
  EmptyState,
  MetricTile,
  MiniSparkline,
  ScoreBar,
  SurfacePanel,
  mutedText,
  toneSurface,
} from "@/components/dashboard/DashboardPrimitives";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import {
  appThemes,
  densityLimit,
  resolveTabMode,
  riskFocus,
  skillExperience,
  skillFocus,
  skillModeCardPattern,
  skillModeDescription,
} from "@/features/dashboard/viewConfig";
import { calculateRecommendationsForMode } from "@/features/recommendations/scoring";
import { findStockBySymbol } from "@/features/stocks/stockLookup";
import { cn } from "@/lib/cn";
import { formatKRW, formatPercent, riskLabel } from "@/lib/format";
import { useDemoStore } from "@/lib/demoStore";
import type { DashboardSubTabId, InformationDensity, InvestmentRiskMode, SkillMode, StockMock, ViewMode } from "@/types/domain";

export function RecommendationList({ subTab }: { subTab: DashboardSubTabId }) {
  if (subTab === "RECOMMENDATIONS.POPULAR") return <PopularStocks />;
  if (subTab === "RECOMMENDATIONS.RATIONALE") return <RecommendationRationale />;
  if (subTab === "RECOMMENDATIONS.EXCLUDED") return <ExcludedRecommendations />;
  return <RecommendationPicks />;
}

function RecommendationPicks() {
  const { state, dispatch } = useDemoStore();
  const theme = appThemes[state.dynamicUI.themeId];
  const mode = resolveTabMode(state.dynamicUI, "RECOMMENDATIONS");
  const dark = Boolean(theme.isDark);
  const experience = skillExperience(mode);
  const visibleReasons = densityLimit(mode);
  const refreshRecommendations = () => {
    dispatch({
      type: "SET_RECOMMENDATIONS",
      recommendations: calculateRecommendationsForMode(
        state.stocks,
        state.profile,
        mode,
        state.excludedRecommendationSymbols,
      ),
      excludedSymbols: state.excludedRecommendationSymbols,
    });
  };

  return (
    <DashboardCard
      title="AI 추천"
      description={skillModeDescription(mode)}
      badge={
        <div className="flex items-center gap-1.5">
          <CountBadge dark={dark}>{state.recommendations.length}개</CountBadge>
          <button
            type="button"
            className={cn(
              "inline-flex h-9 w-9 items-center justify-center rounded-[0.9rem] border text-xs font-black transition hover:-translate-y-0.5",
              dark
                ? "border-slate-700 bg-slate-900/70 text-sky-200 hover:border-sky-400/60 hover:bg-slate-800"
                : "border-slate-200 bg-white/82 text-blue-700 hover:border-blue-200 hover:bg-blue-50",
            )}
            aria-label="현재 모드 기준으로 추천 새로고침"
            title="현재 모드 기준으로 추천 새로고침"
            onClick={refreshRecommendations}
          >
            <RotateCcw className="h-4 w-4" />
          </button>
        </div>
      }
      dark={dark}
      className={theme.cardClassName}
    >
      <SurfacePanel
        dark={dark}
        className={cn(
          "flex items-center justify-between gap-3 py-3",
          dark ? "bg-slate-950/40" : "bg-white/72",
        )}
      >
        <div className="min-w-0">
          <p className={cn("text-[10px] font-black", mutedText(dark))}>추천 기준</p>
          <p className="mt-0.5 text-sm font-black tracking-[0]">
            {mode.riskMode === "SAFE" ? "안정 우선" : mode.riskMode === "AGGRESSIVE" ? "기회 우선" : "균형 우선"} · {experience.lens}
          </p>
        </div>
        <Button size="sm" variant="secondary" className="shrink-0 rounded-[0.9rem] text-xs" onClick={refreshRecommendations}>
          <RotateCcw className="h-4 w-4" />
          새로고침
        </Button>
      </SurfacePanel>

      {mode.skillMode === "BEGINNER" ? (
        <SurfacePanel dark={dark} emphasis>
          <p className="text-sm font-black tracking-[0]">초보자용 추천 읽기</p>
          <p className={cn("mt-1 text-xs font-semibold leading-5", mutedText(dark))}>
            1위부터 보되 이유와 위험을 같이 읽으세요. 이유가 이해되지 않으면 매수보다 관심 등록이 먼저입니다.
          </p>
        </SurfacePanel>
      ) : null}

      {experience.showComparisonVisual ? (
        <RecommendationFitMatrix
          recommendations={state.recommendations}
          stocks={state.stocks}
          dark={dark}
          mode={mode}
          onOpen={(symbol) => dispatch({ type: "OPEN_MODAL", modal: { type: "STOCK_DETAIL", symbol } })}
        />
      ) : null}

      <div className="space-y-3">
        {state.recommendations.slice(0, experience.primaryItemCount).map((recommendation) => {
          const stock = findStockBySymbol(state.stocks, recommendation.symbol);
          if (!stock) return null;
          const isFeatured = recommendation.rank === 1;
          return (
            <RecommendationCard
              key={recommendation.symbol}
              stock={stock}
              rank={recommendation.rank}
              fitScore={recommendation.fitScore}
              reasons={recommendationReasons(stock, mode.riskMode, recommendation.profileFitReason).slice(0, isFeatured ? visibleReasons : 1)}
              risks={recommendation.keyRisks.slice(0, mode.density === "HIGH" ? 3 : 1)}
              dark={dark}
              riskMode={mode.riskMode}
              skillMode={mode.skillMode}
              density={mode.density}
              featured={isFeatured}
              showSparkline={experience.showSparkline}
              showMetrics={experience.metricCount > 0 && mode.skillMode !== "BEGINNER"}
              showExpert={experience.showExpertAnalysis}
              onOpen={() => dispatch({ type: "OPEN_MODAL", modal: { type: "STOCK_DETAIL", symbol: stock.symbol } })}
              onBuy={() =>
                dispatch({
                  type: "SET_TRADE_TICKET",
                  ticket: { symbol: stock.symbol, side: "BUY", quantity: 1, priceType: "CURRENT_PRICE" },
                })
              }
              onExclude={() => excludeRecommendation(state, dispatch, stock.symbol, mode)}
            />
          );
        })}
      </div>
    </DashboardCard>
  );
}

function RecommendationCard({
  stock,
  rank,
  fitScore,
  reasons,
  risks,
  dark,
  riskMode,
  skillMode,
  density,
  featured,
  showSparkline,
  showMetrics,
  showExpert,
  onOpen,
  onBuy,
  onExclude,
}: {
  stock: StockMock;
  rank: number;
  fitScore: number;
  reasons: string[];
  risks: string[];
  dark: boolean;
  riskMode: InvestmentRiskMode;
  skillMode: SkillMode;
  density: InformationDensity;
  featured: boolean;
  showSparkline: boolean;
  showMetrics: boolean;
  showExpert: boolean;
  onOpen: () => void;
  onBuy: () => void;
  onExclude: () => void;
}) {
  const riskTone = stock.riskLevel === "HIGH" ? "red" : stock.riskLevel === "LOW" ? "green" : "amber";

  if (!featured && density !== "HIGH") {
    const shouldShowCompactSparkline = showSparkline || rank <= 3;

    return (
      <SurfacePanel dark={dark} emphasis className="p-3">
        <div className="flex items-start justify-between gap-3">
          <button className="min-w-0 text-left" onClick={onOpen}>
            <div className="flex items-center gap-2.5">
              <span className={cn("flex h-8 w-8 shrink-0 items-center justify-center rounded-[0.9rem] text-xs font-black", toneSurface(riskMode === "AGGRESSIVE" ? "red" : riskMode === "SAFE" ? "green" : "blue", dark))}>
                {rank}
              </span>
              <span className="min-w-0">
                <span className="block truncate font-black tracking-[0]">{stock.name}</span>
                <span className={cn("mt-0.5 block text-xs font-semibold", mutedText(dark))}>
                  {formatKRW(stock.currentPrice)} · {formatPercent(stock.changeRate)}
                </span>
              </span>
            </div>
          </button>
          <div className="shrink-0 text-right">
            <p className="numeric text-base font-black text-[color:var(--app-accent-strong,#1d4ed8)]">
              {skillMode === "BEGINNER" ? "추천" : fitScore}
            </p>
            <p className={cn("text-[10px] font-black", mutedText(dark))}>
              {skillMode === "BEGINNER" ? "후보" : "적합"}
            </p>
          </div>
        </div>

        <div className="mt-2 flex flex-wrap gap-1.5">
          <Badge tone={riskTone}>위험 {riskLabel(stock.riskLevel)}</Badge>
          {skillMode !== "BEGINNER" ? <Badge tone="blue">적합도 {fitScore}</Badge> : null}
          <Badge tone="slate">{stock.sector}</Badge>
        </div>

        {shouldShowCompactSparkline ? (
          <MiniSparkline
            tone={stock.changeRate >= 0 ? "positive" : "negative"}
            dark={dark}
            className="mt-2"
            points={stock.prices.map((point) => point.close)}
            volumePoints={stock.prices.map((point) => point.volume)}
          />
        ) : null}

        {reasons[0] ? (
          <p className={cn("mt-2 rounded-[0.85rem] px-3 py-2 text-xs font-bold leading-5", dark ? "bg-slate-900/68 text-slate-300" : "bg-slate-50/92 text-slate-600")}>
            {reasons[0]}
          </p>
        ) : null}

        {risks[0] ? (
          <p className={cn("mt-2 line-clamp-1 text-xs font-bold", stock.riskLevel === "HIGH" ? "text-red-600" : mutedText(dark))}>
            주의: {risks[0]}
          </p>
        ) : null}

        <div className="mt-3 grid grid-cols-[1fr_1fr_36px] items-center gap-2">
          <Button size="sm" variant="secondary" onClick={onOpen}>
            <Eye className="h-4 w-4" />
            보기
          </Button>
          <Button size="sm" variant="primary" onClick={onBuy}>
            <ShoppingCart className="h-4 w-4" />
            매수 검토
          </Button>
          <Button size="icon" variant="ghost" aria-label={`${stock.name} 추천 제외`} onClick={onExclude}>
            <X className="h-4 w-4" />
          </Button>
        </div>
      </SurfacePanel>
    );
  }

  return (
    <SurfacePanel dark={dark} emphasis>
      <div className="flex items-start justify-between gap-3">
        <button className="min-w-0 text-left" onClick={onOpen}>
          <div className="flex items-center gap-2">
            <span className={cn("flex h-9 w-9 shrink-0 items-center justify-center rounded-[0.95rem] text-xs font-black", toneSurface(riskMode === "AGGRESSIVE" ? "red" : riskMode === "SAFE" ? "green" : "blue", dark))}>
              {rank}
            </span>
            <span className="truncate font-black tracking-[0]">{stock.name}</span>
          </div>
          <p className={cn("mt-1 text-xs font-semibold", mutedText(dark))}>
            {formatKRW(stock.currentPrice)} · {formatPercent(stock.changeRate)}
          </p>
        </button>
        <FitDial value={fitScore} dark={dark} />
      </div>

      {showSparkline && (featured || density === "HIGH") ? (
        <MiniSparkline
          tone={stock.changeRate >= 0 ? "positive" : "negative"}
          dark={dark}
          points={stock.prices.map((point) => point.close)}
          volumePoints={stock.prices.map((point) => point.volume)}
        />
      ) : null}

      <div className="mt-2 flex flex-wrap gap-2">
        <Badge tone={riskTone}>위험 {riskLabel(stock.riskLevel)}</Badge>
        {skillMode === "BEGINNER" ? <Badge tone="blue">쉬운 후보</Badge> : <Badge tone="blue">적합도 {fitScore}</Badge>}
        <Badge tone="slate">{stock.sector}</Badge>
      </div>

      <div className="mt-3 space-y-2">
        {reasons.map((reason) => (
          <p key={reason} className={cn("rounded-[0.95rem] px-3 py-2 text-sm font-semibold leading-6", dark ? "bg-slate-900/70 text-slate-300" : "bg-slate-50/92 text-slate-600")}>
            {reason}
          </p>
        ))}
      </div>

      {featured || density === "HIGH" ? (
        <ModeDecisionPanel
          stock={stock}
          riskMode={riskMode}
          skillMode={skillMode}
          density={density}
          fitScore={fitScore}
          dark={dark}
        />
      ) : null}

      {showMetrics ? (
        <div className="mt-3 grid grid-cols-3 gap-2">
          <ScoreBar dark={dark} label={riskMode === "AGGRESSIVE" ? "모멘텀" : "안정성"} value={riskMode === "AGGRESSIVE" ? stock.momentumScore : stock.stabilityScore} tone={riskMode === "AGGRESSIVE" ? "red" : "green"} />
          <ScoreBar dark={dark} label="재무" value={stock.fundamentalScore} tone="blue" />
          <ScoreBar dark={dark} label={riskMode === "SAFE" ? "배당" : "거래량"} value={riskMode === "SAFE" ? stock.dividendScore ?? 0 : stock.volumeSpikeScore} tone="amber" />
        </div>
      ) : null}

      {showExpert ? (
        <div className={cn("mt-3 rounded-[1rem] border px-3 py-2 text-xs font-semibold leading-5", dark ? "border-slate-700 text-slate-300" : "border-slate-200 text-slate-600")}>
          <p className="flex items-center gap-1 font-black">
            <AlertTriangle className="h-3.5 w-3.5" />
            주의할 점
          </p>
          <ul className="mt-1 list-disc space-y-1 pl-4">
            {risks.map((risk) => <li key={risk}>{risk}</li>)}
          </ul>
          <p className="mt-2">전문가 해석: {expertNote(stock, riskMode)}</p>
        </div>
      ) : risks[0] ? (
        <p className={cn("mt-3 text-xs font-bold", stock.riskLevel === "HIGH" ? "text-red-600" : mutedText(dark))}>주의: {risks[0]}</p>
      ) : null}

      <div className="mt-4 grid grid-cols-[1fr_1fr_42px] items-center gap-2">
        <Button size="sm" variant="secondary" onClick={onOpen}>
          <Eye className="h-4 w-4" />
          보기
        </Button>
        <Button size="sm" variant="primary" onClick={onBuy}>
          <ShoppingCart className="h-4 w-4" />
          매수 검토
        </Button>
        <Button size="icon" variant="ghost" aria-label={`${stock.name} 추천 제외`} onClick={onExclude}>
          <X className="h-4 w-4" />
        </Button>
      </div>
    </SurfacePanel>
  );
}

function PopularStocks() {
  const { state, dispatch } = useDemoStore();
  const theme = appThemes[state.dynamicUI.themeId];
  const mode = resolveTabMode(state.dynamicUI, "RECOMMENDATIONS");
  const dark = Boolean(theme.isDark);
  const experience = skillExperience(mode);
  const visibleCount = Math.max(5, experience.primaryItemCount);
  const popularStocks = [...state.stocks]
    .map((stock) => ({ stock, score: popularScore(stock) }))
    .sort((a, b) => b.score - a.score)
    .slice(0, visibleCount);
  const leader = popularStocks[0];
  const averageVolumeSignal = Math.round(popularStocks.reduce((sum, item) => sum + item.stock.volumeSpikeScore, 0) / Math.max(popularStocks.length, 1));
  const positiveCount = popularStocks.filter((item) => item.stock.changeRate >= 0).length;

  return (
    <DashboardCard
      title="인기 종목"
      kicker="AI 추천"
      description="거래량, 뉴스 반응, 모멘텀, 가격 변화를 합쳐 지금 관심이 몰린 종목을 봅니다."
      badge={<CountBadge dark={dark}>{popularStocks.length}개</CountBadge>}
      dark={dark}
      className={theme.cardClassName}
    >
      <div className="grid grid-cols-3 gap-2">
        <MetricTile icon={BarChart3} label="거래량 신호" value={`${averageVolumeSignal}`} tone="blue" dark={dark} />
        <MetricTile icon={Sparkles} label="상승 종목" value={`${positiveCount}/${popularStocks.length}`} tone="green" dark={dark} />
        <MetricTile icon={Target} label="인기 1위" value={leader?.stock.name ?? "-"} tone="amber" dark={dark} />
      </div>

      <SurfacePanel dark={dark} emphasis>
        <p className="text-sm font-black tracking-[0]">인기 종목 읽는 법</p>
        <p className={cn("mt-1 text-xs font-semibold leading-5", mutedText(dark))}>
          인기 점수는 매수 추천이 아니라 시장 관심도입니다. 거래량과 뉴스가 동시에 높으면 먼저 상세를 열어 이유를 확인하세요.
        </p>
      </SurfacePanel>

      <div className="space-y-3">
        {popularStocks.map(({ stock, score }, index) => (
          <SurfacePanel key={stock.symbol} dark={dark} emphasis className={index === 0 ? "relative overflow-hidden" : undefined}>
            {index === 0 ? (
              <span
                aria-hidden="true"
                className={cn(
                  "absolute inset-x-4 top-0 h-px",
                  dark ? "bg-cyan-300/30" : "bg-blue-200/90",
                )}
              />
            ) : null}
            <div className="flex items-start justify-between gap-3">
              <button
                type="button"
                className="min-w-0 text-left"
                onClick={() => dispatch({ type: "OPEN_MODAL", modal: { type: "STOCK_DETAIL", symbol: stock.symbol } })}
              >
                <div className="flex items-center gap-2.5">
                  <span className={cn("flex h-9 w-9 shrink-0 items-center justify-center rounded-[0.95rem] text-xs font-black", toneSurface(popularTone(stock), dark))}>
                    {index + 1}
                  </span>
                  <span className="min-w-0">
                    <span className="block truncate font-black tracking-[0]">{stock.name}</span>
                    <span className={cn("mt-0.5 block text-xs font-semibold", mutedText(dark))}>
                      {stock.sector} · {formatKRW(stock.currentPrice)} · {formatPercent(stock.changeRate)}
                    </span>
                  </span>
                </div>
              </button>
              <div className="shrink-0 text-right">
                <p className="numeric text-lg font-black text-[color:var(--app-accent-strong,#1d4ed8)]">{score}</p>
                <p className={cn("text-[10px] font-black", mutedText(dark))}>인기</p>
              </div>
            </div>

            <MiniSparkline
              tone={stock.changeRate >= 0 ? "positive" : "negative"}
              dark={dark}
              className="mt-2"
              points={stock.prices.map((point) => point.close)}
              volumePoints={stock.prices.map((point) => point.volume)}
            />

            <div className="mt-2 grid grid-cols-3 gap-2">
              <ScoreBar dark={dark} label="거래량" value={stock.volumeSpikeScore} tone="blue" />
              <ScoreBar dark={dark} label="뉴스" value={stock.newsMomentumScore} tone="amber" />
              <ScoreBar dark={dark} label="모멘텀" value={stock.momentumScore} tone={stock.changeRate >= 0 ? "green" : "red"} />
            </div>

            <p className={cn("mt-2 rounded-[0.9rem] px-3 py-2 text-xs font-bold leading-5", dark ? "bg-slate-900/68 text-slate-300" : "bg-slate-50/92 text-slate-600")}>
              {popularReason(stock)}
            </p>

            <div className="mt-3 grid grid-cols-[1fr_1fr_42px] items-center gap-2">
              <Button
                size="sm"
                variant="secondary"
                onClick={() => dispatch({ type: "OPEN_MODAL", modal: { type: "STOCK_DETAIL", symbol: stock.symbol } })}
              >
                <Eye className="h-4 w-4" />
                보기
              </Button>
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
                size="icon"
                variant="ghost"
                aria-label={`${stock.name} 관심 추가`}
                onClick={() => dispatch({ type: "ADD_TO_WATCHLIST", symbol: stock.symbol })}
              >
                <Sparkles className="h-4 w-4" />
              </Button>
            </div>
          </SurfacePanel>
        ))}
      </div>
    </DashboardCard>
  );
}

function RecommendationRationale() {
  const { state } = useDemoStore();
  const theme = appThemes[state.dynamicUI.themeId];
  const mode = resolveTabMode(state.dynamicUI, "RECOMMENDATIONS");
  const dark = Boolean(theme.isDark);
  const experience = skillExperience(mode);
  const topStocks = state.recommendations
    .slice(0, experience.primaryItemCount)
    .map((recommendation) => ({
      recommendation,
      stock: findStockBySymbol(state.stocks, recommendation.symbol),
    }))
    .filter((item): item is { recommendation: typeof item.recommendation; stock: StockMock } => Boolean(item.stock));

  return (
    <DashboardCard
      title="추천 근거"
      kicker="AI 추천"
      description={skillModeCardPattern(mode)}
      dark={dark}
      className={theme.cardClassName}
    >
      <div className="grid grid-cols-3 gap-2">
        <MetricTile icon={Target} label="안정성" value={`${mode.riskMode === "SAFE" ? 90 : 64}`} tone="green" dark={dark} />
        <MetricTile icon={Sparkles} label="성장성" value={`${mode.riskMode === "AGGRESSIVE" ? 88 : 70}`} tone="blue" dark={dark} />
        <MetricTile icon={BarChart3} label="설명량" value={`${mode.density === "HIGH" ? 92 : mode.density === "MEDIUM" ? 68 : 42}`} tone="amber" dark={dark} />
      </div>

      <SurfacePanel dark={dark}>
        <p className="text-sm font-black tracking-[0]">현재 기준</p>
        <p className={cn("mt-1 text-xs font-semibold leading-5", mutedText(dark))}>
          {riskFocus(mode)} {skillFocus(mode)}
        </p>
      </SurfacePanel>

      <SurfacePanel dark={dark} emphasis>
        <p className="text-sm font-black tracking-[0]">{experience.lens} 추천 문법</p>
        <p className={cn("mt-1 text-xs font-semibold leading-5", mutedText(dark))}>
          {experience.summary} 주요 후보 {experience.primaryItemCount}개, 근거 {experience.evidenceCount}개,
          지표 {experience.metricCount}개까지 현재 조합에 맞춰 펼칩니다.
        </p>
      </SurfacePanel>

      <div className="space-y-2.5">
        {topStocks.map(({ recommendation, stock }) => (
          <SurfacePanel key={stock.symbol} dark={dark}>
            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="truncate font-black tracking-[0]">{recommendation.rank}. {stock.name}</p>
                <p className={cn("mt-1 text-xs font-semibold leading-5", mutedText(dark))}>{recommendation.profileFitReason}</p>
              </div>
              <span className="shrink-0 text-sm font-black text-[color:var(--app-accent-strong,#1d4ed8)]">{recommendation.fitScore}</span>
            </div>
            {experience.metricCount > 0 ? (
              <div className="mt-3 grid grid-cols-3 gap-2">
                <ScoreBar dark={dark} label="재무" value={stock.fundamentalScore} tone="blue" />
                <ScoreBar dark={dark} label="모멘텀" value={stock.momentumScore} tone="green" />
                <ScoreBar dark={dark} label="방어력" value={100 - stock.volatilityScore} tone="amber" />
              </div>
            ) : null}
          </SurfacePanel>
        ))}
      </div>
    </DashboardCard>
  );
}

function ModeDecisionPanel({
  stock,
  riskMode,
  skillMode,
  density,
  fitScore,
  dark,
}: {
  stock: StockMock;
  riskMode: InvestmentRiskMode;
  skillMode: SkillMode;
  density: InformationDensity;
  fitScore: number;
  dark: boolean;
}) {
  if (skillMode === "BEGINNER") {
    const steps = [
      { label: "이유", value: beginnerReason(stock, riskMode) },
      { label: "주의", value: riskMode === "AGGRESSIVE" ? "손실 폭을 먼저 정하세요." : "가격이 흔들릴 수 있어요." },
      { label: "다음", value: density === "LOW" ? "상세를 열어 확인" : "관심 등록 후 한 번 더 비교" },
    ];

    return (
      <div className={cn("mt-3 rounded-[1rem] p-2.5", dark ? "bg-slate-950/40" : "bg-white/72")}>
        <p className="text-xs font-black tracking-[0]">초보자 판단 순서</p>
        <div className="mt-2 space-y-1.5">
          {steps.map((step, index) => (
            <div key={step.label} className="grid grid-cols-[1.4rem_2.6rem_1fr] items-center gap-2 text-xs">
              <span className={cn("flex h-5 w-5 items-center justify-center rounded-full text-[10px] font-black", "bg-[color:var(--app-accent-bg,#2563eb)] text-[color:var(--app-accent-text,#ffffff)]")}>
                {index + 1}
              </span>
              <span className={cn("font-black", mutedText(dark))}>{step.label}</span>
              <span className="min-w-0 truncate font-semibold">{step.value}</span>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (skillMode === "EXPERT") {
    const contra =
      stock.riskLevel === "HIGH"
        ? "변동성 확대"
        : stock.per && stock.per > 24
          ? "밸류 부담"
          : "모멘텀 둔화";

    return (
      <div className={cn("mt-3 rounded-[1rem] border p-3", dark ? "border-slate-700 bg-slate-950/36" : "border-slate-200 bg-white/72")}>
        <div className="flex items-center justify-between gap-3">
          <p className="text-xs font-black tracking-[0]">전문가 팩터/반론</p>
          <span className="numeric text-xs font-black text-[color:var(--app-accent-strong,#1d4ed8)]">{fitScore}</span>
        </div>
        <div className="mt-2 grid grid-cols-2 gap-2">
          <ExpertCell dark={dark} label="가격" value={`${stock.momentumScore}`} />
          <ExpertCell dark={dark} label="재무" value={`${stock.fundamentalScore}`} />
          <ExpertCell dark={dark} label="거래량" value={`${stock.volumeSpikeScore}`} />
          <ExpertCell dark={dark} label="반론" value={contra} />
        </div>
      </div>
    );
  }

  return (
    <div className={cn("mt-3 rounded-[1rem] p-3", dark ? "bg-slate-950/36" : "bg-white/72")}>
      <p className="text-xs font-black tracking-[0]">중급자 근거 비교</p>
      <div className="mt-2 grid grid-cols-3 gap-2">
        <EvidenceDot dark={dark} label="적합" value={fitScore} tone="blue" />
        <EvidenceDot dark={dark} label="방어" value={stock.stabilityScore} tone="green" />
        <EvidenceDot dark={dark} label="기회" value={stock.momentumScore} tone={riskMode === "AGGRESSIVE" ? "red" : "amber"} />
      </div>
    </div>
  );
}

function ExpertCell({ dark, label, value }: { dark: boolean; label: string; value: string }) {
  return (
    <div className={cn("rounded-[0.8rem] px-2.5 py-2", dark ? "bg-slate-900/84" : "bg-slate-50/92")}>
      <p className={cn("text-[10px] font-bold", mutedText(dark))}>{label}</p>
      <p className="mt-0.5 truncate text-xs font-black">{value}</p>
    </div>
  );
}

function EvidenceDot({
  dark,
  label,
  value,
  tone,
}: {
  dark: boolean;
  label: string;
  value: number;
  tone: "blue" | "green" | "amber" | "red";
}) {
  const color = {
    blue: "var(--app-accent-bg, #2563eb)",
    green: "#10b981",
    amber: "#f59e0b",
    red: "#ef4444",
  }[tone];

  return (
    <div className="text-center">
      <div
        className="mx-auto flex h-12 w-12 items-center justify-center rounded-full p-1"
        style={{
          background: `conic-gradient(${color} 0 ${Math.max(4, Math.min(100, value))}%, ${dark ? "rgba(51,65,85,.9)" : "rgba(226,232,240,.9)"} ${value}% 100%)`,
        }}
      >
        <span className={cn("flex h-full w-full items-center justify-center rounded-full text-xs font-black", dark ? "bg-slate-950 text-slate-100" : "bg-white text-slate-950")}>
          {Math.round(value)}
        </span>
      </div>
      <p className={cn("mt-1 text-[10px] font-black", mutedText(dark))}>{label}</p>
    </div>
  );
}

function ExcludedRecommendations() {
  const { state, dispatch } = useDemoStore();
  const theme = appThemes[state.dynamicUI.themeId];
  const dark = Boolean(theme.isDark);
  const mode = resolveTabMode(state.dynamicUI, "RECOMMENDATIONS");
  const excludedStocks = state.excludedRecommendationSymbols
    .map((symbol) => findStockBySymbol(state.stocks, symbol))
    .filter((stock): stock is StockMock => Boolean(stock));

  return (
    <DashboardCard
      title="제외"
      kicker="AI 추천"
      description="추천에서 제외한 종목을 확인하고 다시 계산할 수 있습니다."
      badge={<CountBadge dark={dark}>{excludedStocks.length}개</CountBadge>}
      dark={dark}
      className={theme.cardClassName}
    >
      {excludedStocks.length === 0 ? (
        <EmptyState
          dark={dark}
          icon={X}
          title="제외한 종목이 없습니다."
          description="추천 카드의 제외 버튼을 누르면 이곳에서 다시 관리할 수 있습니다."
        />
      ) : (
        <div className="space-y-2.5">
          {excludedStocks.map((stock) => (
            <SurfacePanel key={stock.symbol} dark={dark} className="flex items-center justify-between gap-3 py-3">
              <div className="min-w-0">
                <p className="truncate font-black tracking-[0]">{stock.name}</p>
                <p className={cn("mt-1 text-xs font-semibold", mutedText(dark))}>{stock.sector} · {formatPercent(stock.changeRate)}</p>
              </div>
              <Badge tone={stock.riskLevel === "HIGH" ? "red" : stock.riskLevel === "LOW" ? "green" : "amber"}>
                {riskLabel(stock.riskLevel)}
              </Badge>
            </SurfacePanel>
          ))}
        </div>
      )}

      <Button
        variant="primary"
        className="w-full"
        onClick={() => {
          const recommendations = calculateRecommendationsForMode(state.stocks, state.profile, mode, []);
          dispatch({ type: "SET_RECOMMENDATIONS", recommendations, excludedSymbols: [] });
        }}
      >
        <RotateCcw className="h-4 w-4" />
        제외 목록 초기화
      </Button>
    </DashboardCard>
  );
}

function excludeRecommendation(
  state: ReturnType<typeof useDemoStore>["state"],
  dispatch: ReturnType<typeof useDemoStore>["dispatch"],
  symbol: string,
  mode: ViewMode,
) {
  const excludedSymbols = Array.from(new Set([...state.excludedRecommendationSymbols, symbol]));
  dispatch({
    type: "SET_RECOMMENDATIONS",
    recommendations: calculateRecommendationsForMode(state.stocks, state.profile, mode, excludedSymbols),
    excludedSymbols,
  });
}

function popularScore(stock: StockMock) {
  const priceReaction = Math.min(100, Math.abs(stock.changeRate) * 15);
  return Math.round(
    stock.volumeSpikeScore * 0.35 +
      stock.newsMomentumScore * 0.25 +
      stock.momentumScore * 0.25 +
      priceReaction * 0.15,
  );
}

function popularTone(stock: StockMock): "blue" | "green" | "amber" | "red" {
  if (stock.riskLevel === "HIGH" && Math.abs(stock.changeRate) >= 2.5) return "red";
  if (stock.changeRate >= 1.5) return "green";
  if (stock.volumeSpikeScore >= 75) return "amber";
  return "blue";
}

function popularReason(stock: StockMock) {
  if (stock.volumeSpikeScore >= 85 && stock.newsMomentumScore >= 80) {
    return `거래량 ${stock.volumeSpikeScore}점과 뉴스 반응 ${stock.newsMomentumScore}점이 동시에 높아 시장 관심이 강합니다.`;
  }
  if (stock.changeRate < 0 && stock.volumeSpikeScore >= 70) {
    return `가격은 밀렸지만 거래량 ${stock.volumeSpikeScore}점이 높아 변동성 원인을 확인할 필요가 있습니다.`;
  }
  if (stock.momentumScore >= 75) {
    return `모멘텀 ${stock.momentumScore}점이 높아 단기 흐름을 확인할 만한 인기 후보입니다.`;
  }
  return `뉴스, 거래량, 가격 반응을 합산했을 때 ${stock.sector} 섹터 안에서 관심도가 높은 편입니다.`;
}

function recommendationReasons(stock: StockMock, riskMode: InvestmentRiskMode, profileReason: string) {
  if (riskMode === "SAFE") {
    return [
      `안정성 ${stock.stabilityScore}점, 변동성 ${stock.volatilityScore}점으로 방어적인 검토에 맞습니다.`,
      stock.dividendScore && stock.dividendScore >= 70
        ? `배당 점수 ${stock.dividendScore}점으로 현금흐름 관점에서도 볼 만합니다.`
        : profileReason,
      `섹터는 ${stock.sector}이며 급격한 가격 변화보다 안정성을 먼저 봅니다.`,
    ];
  }
  if (riskMode === "AGGRESSIVE") {
    return [
      `모멘텀 ${stock.momentumScore}점, 거래량 신호 ${stock.volumeSpikeScore}점입니다.`,
      `뉴스 반응 점수 ${stock.newsMomentumScore}점으로 단기 이슈 민감도를 확인합니다.`,
      `변동성 ${stock.volatilityScore}점이므로 진입 전 손실 가능성을 함께 봐야 합니다.`,
    ];
  }
  return [
    profileReason,
    `재무 ${stock.fundamentalScore}점과 모멘텀 ${stock.momentumScore}점을 균형 있게 봅니다.`,
    `위험도는 ${riskLabel(stock.riskLevel)}이며 포트폴리오 분산 효과를 함께 확인합니다.`,
  ];
}

function beginnerReason(stock: StockMock, riskMode: InvestmentRiskMode) {
  if (riskMode === "SAFE") return `안정성 ${stock.stabilityScore}점`;
  if (riskMode === "AGGRESSIVE") return `모멘텀 ${stock.momentumScore}점`;
  return `적합한 ${stock.sector} 후보`;
}

function expertNote(stock: StockMock, riskMode: InvestmentRiskMode) {
  if (riskMode === "SAFE") return "방어 관점에서는 변동성보다 안정성, 배당, 현금흐름 지속성이 핵심입니다.";
  if (riskMode === "AGGRESSIVE") return "단기 관점에서는 거래량 신호와 뉴스 모멘텀이 동시에 살아있는지 봐야 합니다.";
  return `균형 관점에서는 ${stock.sector} 섹터 내 재무 안정성과 가격 반응이 같이 개선되는지 확인합니다.`;
}

function FitDial({ value, dark }: { value: number; dark: boolean }) {
  return (
    <div
      className="relative flex h-14 w-14 shrink-0 items-center justify-center rounded-full p-1"
      style={{ background: `conic-gradient(var(--app-accent-bg, #2563eb) 0 ${value}%, ${dark ? "rgba(51,65,85,.9)" : "rgba(226,232,240,.9)"} ${value}% 100%)` }}
    >
      <span className={cn("flex h-full w-full items-center justify-center rounded-full text-xs font-black", dark ? "bg-slate-950 text-slate-100" : "bg-white text-slate-950")}>
        {value}
      </span>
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
