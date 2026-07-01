"use client";

import { Activity, Bookmark, ChartNoAxesCombined, Newspaper, ShieldAlert, ShoppingCart, Sparkles } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { Area, Bar, CartesianGrid, ComposedChart, Line, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Button } from "@/components/ui/Button";
import { ModalFrame } from "@/components/modals/ModalFrame";
import {
  ModalMetric,
  ModalMetricGrid,
  ModalNotice,
  useModalStyle,
} from "@/components/modals/ModalPrimitives";
import {
  stockDetailCompositionForProfile,
  stockDetailSlotDefinitions,
} from "@/features/uiComposition/componentSlotManifest";
import { findStockBySymbol } from "@/features/stocks/stockLookup";
import { cn } from "@/lib/cn";
import { formatCompactKRW, formatKRW, formatPercent, riskLabel } from "@/lib/format";
import { useDemoStore } from "@/lib/demoStore";
import type { StockDetailSlotId, StockMock, UserProfile } from "@/types/domain";

type DetailDensity = "SIMPLE" | "NORMAL" | "COMPACT";
type SlotTone = "default" | "blue" | "green" | "amber" | "red";

export function StockDetailModal({ symbol }: { symbol: string }) {
  const { state, dispatch } = useDemoStore();
  const { dark } = useModalStyle();
  const stock = findStockBySymbol(state.stocks, symbol);
  const holding = state.portfolio.holdings.find((item) => item.symbol === symbol);
  const watched = state.watchlistSymbols.includes(symbol);
  const composition =
    state.componentCompositions["MODAL.STOCK_DETAIL"] ??
    stockDetailCompositionForProfile(state.profile);

  if (!stock) return null;
  const detailStock = stock;

  const visibleSlots = new Set(composition.visibleSlots);
  const orderedSlots = composition.slotOrder.filter(
    (slot): slot is StockDetailSlotId =>
      slot in stockDetailSlotDefinitions && visibleSlots.has(slot),
  );
  const slotsByRegion = {
    MAIN: orderedSlots.filter((slot) => stockDetailSlotDefinitions[slot].region === "MAIN"),
    SIDE: orderedSlots.filter((slot) => stockDetailSlotDefinitions[slot].region === "SIDE"),
    FOOTER: orderedSlots.filter((slot) => stockDetailSlotDefinitions[slot].region === "FOOTER"),
  };

  function renderSlot(slot: StockDetailSlotId) {
    switch (slot) {
      case "PRICE_SUMMARY":
        return <PriceSummary stock={detailStock} density={composition.density} />;
      case "PRICE_CHART":
        return <PriceChart stock={detailStock} density={composition.density} />;
      case "AI_SUMMARY":
        return <InsightCard title="AI 요약" icon={Sparkles} body={detailStock.aiSummary} density={composition.density} />;
      case "BEGINNER_EXPLANATION":
        return <InsightCard title="쉬운 설명" icon={Sparkles} body={detailStock.beginnerSummary} density={composition.density} tone="green" />;
      case "NEWS_IMPACT":
        return <NewsImpact stock={detailStock} density={composition.density} />;
      case "NEWS_LIST":
        return <NewsList stock={detailStock} density={composition.density} />;
      case "FINANCIAL_METRICS":
        return <FinancialMetrics stock={detailStock} density={composition.density} />;
      case "MOMENTUM_METRICS":
        return <MomentumMetrics stock={detailStock} density={composition.density} />;
      case "HOLDING_CONTEXT":
        return <HoldingContext stock={detailStock} holding={holding} watched={watched} density={composition.density} />;
      case "PROFILE_FIT":
        return (
          <ProfileFit
            stock={detailStock}
            profile={state.profile}
            copyMode={composition.copyMode}
            density={composition.density}
          />
        );
      case "ACTION_BUTTONS":
        return (
          <ActionButtons
            symbol={symbol}
            holdingExists={Boolean(holding)}
            watched={watched}
            density={composition.density}
            onBuy={() =>
              dispatch({
                type: "SET_TRADE_TICKET",
                ticket: { symbol, side: "BUY", quantity: 1, priceType: "CURRENT_PRICE" },
              })
            }
            onSell={() =>
              dispatch({
                type: "SET_TRADE_TICKET",
                ticket: { symbol, side: "SELL", quantity: 1, priceType: "CURRENT_PRICE" },
              })
            }
            onWatch={() =>
              dispatch({
                type: watched ? "REMOVE_FROM_WATCHLIST" : "ADD_TO_WATCHLIST",
                symbol,
              })
            }
            onRisk={() =>
              dispatch({
                type: "OPEN_MODAL",
                modal: { type: "RISK", symbol },
              })
            }
          />
        );
      case "DATA_NOTICE":
        return <DataNotice density={composition.density} />;
      default:
        return null;
    }
  }

  return (
    <ModalFrame
      title={`${detailStock.name} 요약`}
      description={`${detailStock.symbol} · ${detailStock.market} · ${detailStock.sector}`}
      width="max-w-5xl"
      testId="modal-stock-detail"
    >
      <div className="space-y-4">
        <div
          className={cn(
            "grid gap-4 lg:grid-cols-[minmax(0,1.22fr)_minmax(18rem,0.78fr)]",
            composition.density === "COMPACT" && "gap-3 lg:grid-cols-[minmax(0,1.12fr)_minmax(18rem,0.88fr)]",
          )}
        >
          <div className={cn("space-y-4", composition.density === "COMPACT" && "space-y-3")}>
            {slotsByRegion.MAIN.map((slot) => (
              <div key={slot} data-testid={`stock-detail-slot-${slot}`}>
                {renderSlot(slot)}
              </div>
            ))}
          </div>

          <aside className={cn("space-y-3.5", dark && "text-slate-100")}>
            {slotsByRegion.SIDE.map((slot) => (
              <div key={slot} data-testid={`stock-detail-slot-${slot}`}>
                {renderSlot(slot)}
              </div>
            ))}
          </aside>
        </div>

        {slotsByRegion.FOOTER.length > 0 ? (
          <div className="space-y-3.5">
            {slotsByRegion.FOOTER.map((slot) => (
              <div key={slot} data-testid={`stock-detail-slot-${slot}`}>
                {renderSlot(slot)}
              </div>
            ))}
          </div>
        ) : null}
      </div>
    </ModalFrame>
  );
}

function SlotCard({
  title,
  description,
  icon: Icon,
  children,
  density,
  tone = "default",
  className,
}: {
  title?: string;
  description?: string;
  icon?: LucideIcon;
  children: ReactNode;
  density: DetailDensity;
  tone?: SlotTone;
  className?: string;
}) {
  const { dark } = useModalStyle();
  return (
    <section
      className={cn(
        "rounded-[1.15rem] border p-3.5 shadow-[0_14px_34px_rgba(29,48,83,0.06)]",
        density === "NORMAL" && "p-4",
        density === "SIMPLE" && "p-3.5",
        slotTone(tone, dark),
        className,
      )}
    >
      {title || description ? (
        <div className="mb-3 flex items-start gap-2.5">
          {Icon ? (
            <span className={cn("flex h-8 w-8 shrink-0 items-center justify-center rounded-[0.85rem]", iconTone(tone, dark))}>
              <Icon className="h-4 w-4" />
            </span>
          ) : null}
          <div className="min-w-0">
            {title ? <h3 className="text-sm font-black tracking-[0]">{title}</h3> : null}
            {description ? (
              <p className={cn("mt-1 text-xs font-semibold leading-5", dark ? "text-slate-400" : "text-slate-500")}>
                {description}
              </p>
            ) : null}
          </div>
        </div>
      ) : null}
      {children}
    </section>
  );
}

function PriceSummary({ stock, density }: { stock: StockMock; density: DetailDensity }) {
  const { dark } = useModalStyle();
  const changeTone = stock.changeRate >= 0 ? "text-emerald-600" : "text-red-600";
  const riskTone = stock.riskLevel === "HIGH" ? "red" : stock.riskLevel === "LOW" ? "green" : "amber";

  return (
    <SlotCard density={density} tone="blue" className="overflow-hidden">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <p className={cn("text-xs font-black", dark ? "text-sky-200" : "text-blue-700")}>현재가</p>
          <p className="numeric mt-1 break-keep text-[2rem] font-black leading-9 tracking-[0] sm:text-[2.35rem]">
            {formatKRW(stock.currentPrice)}
          </p>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <span className={cn("numeric text-sm font-black", changeTone)}>{formatPercent(stock.changeRate)}</span>
            <span className={cn("rounded-full px-2.5 py-1 text-xs font-black", dark ? "bg-slate-900/80 text-slate-300" : "bg-white/82 text-slate-600")}>
              위험 {riskLabel(stock.riskLevel)}
            </span>
          </div>
        </div>
        <div className="flex flex-wrap gap-1.5 sm:max-w-[16rem] sm:justify-end">
          {stock.tags.slice(0, density === "SIMPLE" ? 2 : 4).map((tag) => (
            <span
              key={tag}
              className={cn(
                "rounded-full px-2.5 py-1 text-xs font-black",
                dark ? "bg-slate-900/72 text-slate-300" : "bg-white/78 text-slate-600",
              )}
            >
              {tag}
            </span>
          ))}
        </div>
      </div>

      <ModalMetricGrid className="mt-4 sm:grid-cols-4">
        <ModalMetric label="시가총액" value={formatCompactKRW(stock.marketCap)} tone="blue" />
        <ModalMetric label="거래량" value={compactCount(stock.volume)} tone="slate" />
        <ModalMetric label="모멘텀" value={`${stock.momentumScore}`} tone={stock.changeRate >= 0 ? "green" : "amber"} />
        <ModalMetric label="위험도" value={riskLabel(stock.riskLevel)} tone={riskTone} />
      </ModalMetricGrid>
    </SlotCard>
  );
}

function PriceChart({ stock, density }: { stock: StockMock; density: DetailDensity }) {
  const { dark } = useModalStyle();
  const chartData = buildPriceChartData(stock);
  const stats = priceChartStats(stock);
  const profile = chartProfile(stock, stats);
  const lineColor = stats.return30d >= 0 ? "#10b981" : "#ef4444";
  const movingAverageColor = dark ? "#7dd3fc" : "#2563eb";
  const slowAverageColor = dark ? "#fcd34d" : "#d97706";
  const volumeColor = dark ? "rgba(148,163,184,0.30)" : "rgba(100,116,139,0.22)";
  const gradientId = `price-fill-${stock.symbol}`;

  return (
    <SlotCard
      title={profile.title}
      description={profile.description}
      icon={ChartNoAxesCombined}
      density={density}
    >
      <ModalMetricGrid className="mb-3 sm:grid-cols-4">
        <ModalMetric label="30일" value={formatPercent(stats.return30d)} tone={stats.return30d >= 0 ? "green" : "red"} />
        <ModalMetric label="고저폭" value={formatPercent(stats.rangePct)} tone={stats.rangePct >= 10 ? "amber" : "slate"} />
        <ModalMetric label="최근 5일" value={formatPercent(stats.recent5d)} tone={stats.recent5d >= 0 ? "green" : "red"} />
        <ModalMetric label="거래량 피크" value={compactCount(stats.peakVolume)} tone="blue" />
      </ModalMetricGrid>
      <div
        className={cn(
          "h-56 overflow-hidden rounded-[1rem] p-2 ring-1 sm:h-72",
          density === "COMPACT" && "h-44 sm:h-60",
          profile.surfaceClassName,
          dark ? "ring-slate-800" : "ring-slate-100",
        )}
      >
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={chartData} margin={{ top: 12, right: 10, bottom: 10, left: 10 }}>
            <defs>
              <linearGradient id={gradientId} x1="0" x2="0" y1="0" y2="1">
                <stop offset="5%" stopColor={lineColor} stopOpacity={0.34} />
                <stop offset="95%" stopColor={lineColor} stopOpacity={0.02} />
              </linearGradient>
            </defs>
            <CartesianGrid
              stroke={dark ? "rgba(148,163,184,0.12)" : "rgba(100,116,139,0.12)"}
              strokeDasharray="3 7"
              vertical={false}
            />
            <XAxis dataKey="date" hide />
            <YAxis yAxisId="price" hide domain={[(dataMin: number) => dataMin * 0.982, (dataMax: number) => dataMax * 1.018]} />
            <YAxis yAxisId="volume" hide orientation="right" domain={[0, (dataMax: number) => dataMax * 4]} />
            <Tooltip
              cursor={{ stroke: dark ? "rgba(148,163,184,0.32)" : "rgba(37,99,235,0.16)", strokeWidth: 2 }}
              contentStyle={{
                borderRadius: 14,
                border: dark ? "1px solid rgb(51 65 85)" : "1px solid rgb(226 232 240)",
                background: dark ? "#0f172a" : "#ffffff",
                color: dark ? "#e2e8f0" : "#0f172a",
                boxShadow: "0 18px 40px rgba(15,23,42,0.16)",
              }}
              formatter={(value, name) => {
                if (name === "거래량") return [compactCount(Number(value)), name];
                return [formatKRW(Number(value)), name];
              }}
              labelFormatter={(label) => String(label)}
            />
            <ReferenceLine
              yAxisId="price"
              y={chartData[0]?.close}
              stroke={dark ? "rgba(226,232,240,0.22)" : "rgba(15,23,42,0.16)"}
              strokeDasharray="6 7"
            />
            <Bar yAxisId="volume" dataKey="volume" name="거래량" fill={volumeColor} radius={[3, 3, 0, 0]} barSize={5} />
            <Area
              yAxisId="price"
              type="monotone"
              dataKey="close"
              name="종가"
              fill={`url(#${gradientId})`}
              stroke={lineColor}
              strokeWidth={3}
              dot={false}
              activeDot={{ r: 5 }}
            />
            <Line yAxisId="price" type="monotone" dataKey="ma5" name="5일선" stroke={movingAverageColor} strokeWidth={1.8} dot={false} strokeDasharray="5 4" />
            {density !== "SIMPLE" ? (
              <Line yAxisId="price" type="monotone" dataKey="ma12" name="12일선" stroke={slowAverageColor} strokeWidth={1.5} dot={false} strokeDasharray="2 5" />
            ) : null}
          </ComposedChart>
        </ResponsiveContainer>
      </div>
      <GraphCaption
        dark={dark}
        items={[
          { label: "패턴", value: profile.caption },
          { label: "기준선", value: "30일 전 가격" },
          { label: "막대", value: "거래량 변화" },
        ]}
      />
    </SlotCard>
  );
}

function buildPriceChartData(stock: StockMock) {
  return stock.prices.map((point, index, list) => ({
    ...point,
    ma5: averageClose(list.slice(Math.max(0, index - 4), index + 1)),
    ma12: averageClose(list.slice(Math.max(0, index - 11), index + 1)),
  }));
}

function averageClose(points: StockMock["prices"]) {
  const sum = points.reduce((total, point) => total + point.close, 0);
  return Math.round(sum / Math.max(points.length, 1));
}

function priceChartStats(stock: StockMock) {
  const first = stock.prices[0]?.close ?? stock.currentPrice;
  const last = stock.prices.at(-1)?.close ?? stock.currentPrice;
  const high = Math.max(...stock.prices.map((point) => point.close), last);
  const low = Math.min(...stock.prices.map((point) => point.close), last);
  const recentStart = stock.prices.at(-6)?.close ?? first;
  const peakVolume = Math.max(...stock.prices.map((point) => point.volume), stock.volume);
  return {
    return30d: ((last - first) / first) * 100,
    rangePct: ((high - low) / first) * 100,
    recent5d: ((last - recentStart) / recentStart) * 100,
    peakVolume,
  };
}

function chartProfile(stock: StockMock, stats: ReturnType<typeof priceChartStats>) {
  const highVol = stats.rangePct >= 13 || stock.riskLevel === "HIGH";
  if (stock.volumeSpikeScore >= 85) {
    return {
      title: "거래량 돌파 차트",
      description: "가격선과 거래량 피크를 함께 보며 단기 수급이 붙은 구간을 확인합니다.",
      caption: "수급 집중",
      surfaceClassName: "bg-[radial-gradient(circle_at_18%_12%,rgba(14,165,233,0.16),transparent_34%),linear-gradient(180deg,rgba(15,23,42,0.04),transparent)]",
    };
  }
  if (highVol && stats.return30d >= 0) {
    return {
      title: "모멘텀 추적 차트",
      description: "상승 추세 안에서 흔들림이 큰 종목입니다. 5일선 이탈 여부를 함께 봅니다.",
      caption: "상승 변동",
      surfaceClassName: "bg-[radial-gradient(circle_at_76%_16%,rgba(16,185,129,0.18),transparent_32%),linear-gradient(180deg,rgba(15,23,42,0.04),transparent)]",
    };
  }
  if (highVol) {
    return {
      title: "변동성 경계 차트",
      description: "고점과 저점 폭이 넓은 종목입니다. 반등보다 손실 구간을 먼저 확인합니다.",
      caption: "고저폭 큼",
      surfaceClassName: "bg-[radial-gradient(circle_at_24%_14%,rgba(239,68,68,0.15),transparent_34%),linear-gradient(180deg,rgba(15,23,42,0.04),transparent)]",
    };
  }
  if (stock.riskLevel === "LOW") {
    return {
      title: "방어형 밴드 차트",
      description: "움직임이 작고 안정적인 흐름입니다. 큰 수익보다 변동성 관리에 가깝습니다.",
      caption: "저변동",
      surfaceClassName: "bg-[radial-gradient(circle_at_18%_18%,rgba(20,184,166,0.14),transparent_32%),linear-gradient(180deg,rgba(15,23,42,0.035),transparent)]",
    };
  }
  return {
    title: "균형 흐름 차트",
    description: "가격 방향, 5일선, 거래량을 함께 보며 무리 없는 진입 구간인지 확인합니다.",
    caption: "균형 흐름",
    surfaceClassName: "bg-[radial-gradient(circle_at_70%_14%,rgba(37,99,235,0.15),transparent_34%),linear-gradient(180deg,rgba(15,23,42,0.04),transparent)]",
  };
}

function InsightCard({
  title,
  body,
  density,
  tone = "blue",
  icon,
}: {
  title: string;
  body: string;
  density: DetailDensity;
  tone?: SlotTone;
  icon: LucideIcon;
}) {
  return (
    <SlotCard title={title} icon={icon} density={density} tone={tone}>
      <p className="text-sm font-semibold leading-6 opacity-82">{body}</p>
    </SlotCard>
  );
}

function NewsImpact({ stock, density }: { stock: StockMock; density: DetailDensity }) {
  const positive = stock.news.filter((news) => news.sentiment === "POSITIVE").length;
  const negative = stock.news.filter((news) => news.sentiment === "NEGATIVE").length;
  const tone: SlotTone = negative > positive ? "amber" : positive > negative ? "green" : "default";
  const headline =
    negative > positive
      ? "단기 변동성 신호가 조금 더 강합니다."
      : positive > negative
        ? "긍정 뉴스가 현재 관심을 끌고 있습니다."
        : "뉴스 흐름은 중립에 가깝습니다.";

  return (
    <SlotCard title="뉴스 영향" icon={Newspaper} density={density} tone={tone}>
      <p className="text-sm font-black tracking-[0]">{headline}</p>
      <div className="mt-3 grid grid-cols-3 gap-2">
        <MiniCount label="긍정" value={positive} tone="green" />
        <MiniCount label="중립" value={stock.news.length - positive - negative} tone="slate" />
        <MiniCount label="부정" value={negative} tone="red" />
      </div>
    </SlotCard>
  );
}

function NewsList({ stock, density }: { stock: StockMock; density: DetailDensity }) {
  const { dark } = useModalStyle();
  const limit = density === "COMPACT" ? 2 : 3;

  return (
    <SlotCard title="뉴스 목록" description="데모용 뉴스 데이터 기준입니다." icon={Newspaper} density={density}>
      <div className="space-y-2.5">
        {stock.news.slice(0, limit).map((news) => (
          <article
            key={news.title}
            className={cn(
              "rounded-[1rem] p-3 ring-1",
              dark ? "bg-slate-950/48 ring-slate-800" : "bg-slate-50/86 ring-slate-100",
            )}
          >
            <div className="flex items-start justify-between gap-3">
              <p className="text-sm font-black leading-5 tracking-[0]">{news.title}</p>
              <SentimentBadge sentiment={news.sentiment} />
            </div>
            <p className={cn("mt-1.5 text-xs font-semibold leading-5", dark ? "text-slate-400" : "text-slate-500")}>
              {news.summary}
            </p>
          </article>
        ))}
      </div>
    </SlotCard>
  );
}

function FinancialMetrics({ stock, density }: { stock: StockMock; density: DetailDensity }) {
  return (
    <SlotCard title="재무 지표" description="가치와 실적 안정성을 볼 때 사용하는 항목입니다." icon={Activity} density={density}>
      <MetricGrid>
        <Metric label="시가총액" value={formatCompactKRW(stock.marketCap)} />
        <Metric label="PER" value={stock.per?.toFixed(1) ?? "-"} />
        <Metric label="PBR" value={stock.pbr?.toFixed(1) ?? "-"} />
        <Metric label="ROE" value={stock.roe ? `${stock.roe.toFixed(1)}%` : "-"} tone={stock.roe && stock.roe >= 10 ? "up" : undefined} />
        <Metric label="배당" value={stock.dividendYield ? `${stock.dividendYield.toFixed(1)}%` : "-"} />
        <Metric label="재무 점수" value={`${stock.fundamentalScore}`} tone={stock.fundamentalScore >= 75 ? "up" : undefined} />
      </MetricGrid>
    </SlotCard>
  );
}

function MomentumMetrics({ stock, density }: { stock: StockMock; density: DetailDensity }) {
  return (
    <SlotCard title="흐름 지표" description="가격, 거래량, 뉴스가 함께 움직이는지 봅니다." icon={ChartNoAxesCombined} density={density}>
      <MetricGrid>
        <Metric label="모멘텀" value={`${stock.momentumScore}`} tone={stock.momentumScore >= 75 ? "up" : undefined} />
        <Metric label="거래량" value={`${stock.volumeSpikeScore}`} tone={stock.volumeSpikeScore >= 75 ? "up" : undefined} />
        <Metric label="뉴스 반응" value={`${stock.newsMomentumScore}`} tone={stock.newsMomentumScore >= 75 ? "up" : undefined} />
        <Metric label="변동성" value={`${stock.volatilityScore}`} tone={stock.volatilityScore >= 70 ? "warning" : undefined} />
      </MetricGrid>
    </SlotCard>
  );
}

function HoldingContext({
  stock,
  holding,
  watched,
  density,
}: {
  stock: StockMock;
  holding?: { symbol: string; quantity: number; averagePrice: number };
  watched: boolean;
  density: DetailDensity;
}) {
  if (!holding) {
    return (
      <SlotCard title="내 보유 맥락" density={density} tone={watched ? "green" : "default"}>
        <p className="text-sm font-semibold leading-6 opacity-82">
          현재 보유 중인 종목은 아닙니다. {watched ? "관심 종목에 포함되어 있어 계속 추적 중입니다." : "관심 종목에 추가해 추적할 수 있습니다."}
        </p>
      </SlotCard>
    );
  }

  const currentValue = stock.currentPrice * holding.quantity;
  const returnRate = ((stock.currentPrice - holding.averagePrice) / holding.averagePrice) * 100;

  return (
    <SlotCard title="내 보유 맥락" density={density} tone={returnRate >= 0 ? "green" : "red"}>
      <MetricGrid>
        <Metric label="보유 수량" value={`${holding.quantity}주`} />
        <Metric label="평균 단가" value={formatKRW(holding.averagePrice)} />
        <Metric label="평가금액" value={formatKRW(currentValue)} />
        <Metric label="수익률" value={formatPercent(returnRate)} tone={returnRate >= 0 ? "up" : "down"} />
      </MetricGrid>
    </SlotCard>
  );
}

function ProfileFit({
  stock,
  profile,
  copyMode,
  density,
}: {
  stock: StockMock;
  profile: UserProfile;
  copyMode: "BEGINNER" | "BALANCED" | "EXPERT";
  density: DetailDensity;
}) {
  const sectorMatch = profile.interestedSectors.includes(stock.sector) || stock.tags.some((tag) => profile.interestedSectors.includes(tag));
  const riskFit =
    profile.riskProfile === "SAFE"
      ? stock.riskLevel === "LOW"
      : profile.riskProfile === "AGGRESSIVE"
        ? stock.momentumScore >= 70
        : stock.riskLevel !== "HIGH";
  const title = copyMode === "BEGINNER" ? "내 프로필에 맞는 이유" : "프로필 적합도";

  return (
    <SlotCard title={title} icon={ShieldAlert} density={density} tone={riskFit ? "green" : "amber"}>
      <div className="space-y-2 text-sm font-semibold leading-6 opacity-82">
        <p>{sectorMatch ? "관심 섹터와 연결되는 종목입니다." : "관심 섹터와 직접 연결성은 낮습니다."}</p>
        <p>{riskFit ? "현재 위험 성향 기준에서 무리 없는 편입니다." : "현재 위험 성향 기준에서는 주의가 필요합니다."}</p>
        {copyMode === "EXPERT" ? (
          <p>전문가 모드에서는 반대 근거까지 함께 확인한 뒤 비중을 조절하는 것이 좋습니다.</p>
        ) : null}
      </div>
    </SlotCard>
  );
}

function ActionButtons({
  symbol,
  holdingExists,
  watched,
  density,
  onBuy,
  onSell,
  onWatch,
  onRisk,
}: {
  symbol: string;
  holdingExists: boolean;
  watched: boolean;
  density: DetailDensity;
  onBuy: () => void;
  onSell: () => void;
  onWatch: () => void;
  onRisk: () => void;
}) {
  const { dark } = useModalStyle();
  return (
    <SlotCard title="다음 행동" density={density} tone="blue">
      <div className="grid gap-2 sm:grid-cols-2">
        <Button variant="primary" onClick={onBuy}>
          <ShoppingCart className="h-4 w-4" />
          가상 매수
        </Button>
        {holdingExists ? (
          <Button variant="secondary" onClick={onSell}>
            가상 매도
          </Button>
        ) : null}
        <Button variant="secondary" onClick={onWatch}>
          <Bookmark className="h-4 w-4" />
          {watched ? "관심 해제" : "관심 추가"}
        </Button>
        <Button variant="secondary" onClick={onRisk}>
          리스크 보기
        </Button>
      </div>
      <p className={cn("mt-3 text-[11px] font-semibold leading-5", dark ? "text-slate-500" : "text-slate-400")}>
        작업 대상: {symbol}. 가상 거래이며 실제 주문은 발생하지 않습니다.
      </p>
    </SlotCard>
  );
}

function DataNotice({ density }: { density: DetailDensity }) {
  return (
    <SlotCard density={density} tone="amber">
      <ModalNotice title="데모 데이터 안내" tone="amber">
        이 화면의 뉴스와 가격은 데모용 mock 데이터입니다. 실제 투자 판단이나 수익을 보장하지 않습니다.
      </ModalNotice>
    </SlotCard>
  );
}

function MetricGrid({ children }: { children: ReactNode }) {
  return <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">{children}</div>;
}

function Metric({
  label,
  value,
  tone,
}: {
  label: string;
  value: string;
  tone?: "up" | "down" | "warning";
}) {
  const { dark } = useModalStyle();
  return (
    <div className={cn("rounded-[0.95rem] p-3 ring-1", dark ? "bg-slate-950/48 ring-slate-800" : "bg-slate-50/86 ring-slate-100")}>
      <p className={cn("text-[11px] font-bold", dark ? "text-slate-500" : "text-slate-500")}>{label}</p>
      <p
        className={cn(
          "numeric mt-1 truncate text-sm font-black tracking-[0]",
          tone === "up" && "text-emerald-600",
          tone === "down" && "text-red-600",
          tone === "warning" && "text-amber-700",
        )}
      >
        {value}
      </p>
    </div>
  );
}

function MiniCount({ label, value, tone }: { label: string; value: number; tone: "green" | "red" | "slate" }) {
  const { dark } = useModalStyle();
  return (
    <div className={cn("rounded-[0.9rem] px-3 py-2 ring-1", miniCountTone(tone, dark))}>
      <p className="text-[11px] font-bold opacity-70">{label}</p>
      <p className="mt-1 text-lg font-black tracking-[0]">{value}</p>
    </div>
  );
}

function SentimentBadge({ sentiment }: { sentiment: StockMock["news"][number]["sentiment"] }) {
  const label = sentiment === "POSITIVE" ? "긍정" : sentiment === "NEGATIVE" ? "부정" : "중립";
  const tone = sentiment === "POSITIVE" ? "text-emerald-700 bg-emerald-50" : sentiment === "NEGATIVE" ? "text-red-700 bg-red-50" : "text-slate-600 bg-slate-100";
  return <span className={cn("shrink-0 rounded-full px-2 py-0.5 text-[11px] font-black", tone)}>{label}</span>;
}

function GraphCaption({
  dark,
  items,
}: {
  dark: boolean;
  items: { label: string; value: string }[];
}) {
  return (
    <div className={cn("mt-3 grid gap-2 rounded-[1rem] p-2 sm:grid-cols-3", dark ? "bg-slate-950/42" : "bg-slate-50/90")}>
      {items.map((item) => (
        <div key={item.label} className="min-w-0 px-1">
          <p className={cn("text-[10px] font-black", dark ? "text-slate-500" : "text-slate-400")}>{item.label}</p>
          <p className="truncate text-xs font-black">{item.value}</p>
        </div>
      ))}
    </div>
  );
}

function compactCount(value: number) {
  if (value >= 100_000_000) return `${(value / 100_000_000).toFixed(1)}억`;
  if (value >= 10_000) return `${(value / 10_000).toFixed(0)}만`;
  return value.toLocaleString("ko-KR");
}

function slotTone(tone: SlotTone, dark: boolean) {
  if (dark) {
    const tones: Record<SlotTone, string> = {
      default: "border-slate-700/90 bg-[#08111f]/74",
      blue: "border-sky-300/18 bg-sky-300/[0.07]",
      green: "border-emerald-300/18 bg-emerald-300/[0.07]",
      amber: "border-amber-300/22 bg-amber-300/[0.08]",
      red: "border-red-300/22 bg-red-300/[0.07]",
    };
    return tones[tone];
  }
  const tones: Record<SlotTone, string> = {
    default: "border-slate-200/78 bg-white/84",
    blue: "border-blue-100 bg-[linear-gradient(145deg,rgba(255,255,255,.92),rgba(239,246,255,.86))]",
    green: "border-emerald-100 bg-emerald-50/72",
    amber: "border-amber-100 bg-amber-50/76",
    red: "border-red-100 bg-red-50/70",
  };
  return tones[tone];
}

function iconTone(tone: SlotTone, dark: boolean) {
  if (dark) {
    const tones: Record<SlotTone, string> = {
      default: "bg-slate-900 text-slate-300",
      blue: "bg-sky-300/15 text-sky-200",
      green: "bg-emerald-300/15 text-emerald-200",
      amber: "bg-amber-300/15 text-amber-200",
      red: "bg-red-300/15 text-red-200",
    };
    return tones[tone];
  }
  const tones: Record<SlotTone, string> = {
    default: "bg-slate-100 text-slate-600",
    blue: "bg-blue-100 text-blue-700",
    green: "bg-emerald-100 text-emerald-700",
    amber: "bg-amber-100 text-amber-700",
    red: "bg-red-100 text-red-700",
  };
  return tones[tone];
}

function miniCountTone(tone: "green" | "red" | "slate", dark: boolean) {
  if (dark) {
    const tones = {
      green: "bg-emerald-300/10 text-emerald-100 ring-emerald-700/50",
      red: "bg-red-300/10 text-red-100 ring-red-700/50",
      slate: "bg-slate-900/72 text-slate-200 ring-slate-700",
    };
    return tones[tone];
  }
  const tones = {
    green: "bg-emerald-50 text-emerald-800 ring-emerald-100",
    red: "bg-red-50 text-red-800 ring-red-100",
    slate: "bg-slate-50 text-slate-700 ring-slate-200",
  };
  return tones[tone];
}
