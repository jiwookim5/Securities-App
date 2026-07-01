"use client";

import { Activity, BarChart3, Layers3, ShieldCheck, Sparkles, TrendingUp } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/cn";
import {
  densityLabels,
  riskModeLabels,
  skillModeLabels,
} from "@/features/dashboard/viewConfig";
import type { InformationDensity, InvestmentRiskMode, SkillMode, ViewMode } from "@/types/domain";

type ModeVisualDeckProps = {
  mode: ViewMode;
  dark: boolean;
  context?: "asset" | "recommendation";
  className?: string;
};

type ModePatternRailProps = {
  mode: ViewMode;
  dark: boolean;
  context?: "asset" | "recommendation";
  className?: string;
};

type PatternCardKey =
  | "allocation"
  | "risk"
  | "heatmap"
  | "signals"
  | "digest"
  | "rebalance"
  | "action"
  | "scenario";

type PatternCardModel = {
  key: PatternCardKey;
  title: string;
  source: string;
  rationale: string;
  tone: "blue" | "green" | "amber" | "red" | "slate";
  visual: PatternCardKey;
};

export function ModeVisualDeck({ mode, dark, context = "asset", className }: ModeVisualDeckProps) {
  const compact = context === "recommendation";

  if (compact) {
    return (
      <div className={cn("grid grid-cols-3 gap-2.5", className)}>
        <RiskPurposeVisual mode={mode.riskMode} dark={dark} compact />
        <SkillLensVisual mode={mode.skillMode} dark={dark} compact />
        <DensityVisual mode={mode.density} dark={dark} compact />
      </div>
    );
  }

  return (
    <div className={cn("grid grid-cols-2 gap-2.5", className)}>
      <ModeSignature mode={mode} dark={dark} />
      <RiskPurposeVisual mode={mode.riskMode} dark={dark} />
      <SkillLensVisual mode={mode.skillMode} dark={dark} />
      <DensityVisual mode={mode.density} dark={dark} className="col-span-2" />
    </div>
  );
}

export function ModePatternRail({ mode, dark, context = "asset", className }: ModePatternRailProps) {
  const compact = context === "recommendation";
  const cards = buildPatternCards(mode);
  const combination = modeCombinationCopy(mode);

  return (
    <section
      className={cn(
        "rounded-[1.25rem] border px-3 py-3",
        dark ? "border-slate-700/75 bg-slate-950/24" : "border-slate-200/70 bg-white/50",
        className,
      )}
    >
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <p className={cn("text-[10px] font-bold", dark ? "text-slate-400" : "text-slate-500")}>외부 앱 패턴 기반</p>
          <h3 className="truncate text-sm font-black tracking-[0]">모드 근거 보드</h3>
        </div>
        <span className={cn("rounded-full px-2.5 py-1 text-[10px] font-black", dark ? "bg-white/10 text-slate-200" : "bg-slate-950 text-white")}>
          {cards.length}개 생성
        </span>
      </div>

      <div className={cn("mt-2 rounded-[0.95rem] px-3 py-2", dark ? "bg-white/7 text-slate-200" : "bg-white/76 text-slate-700")}>
        <p className="text-[11px] font-black tracking-[0]">{combination.title}</p>
        <p className={cn("mt-0.5 text-[10px] font-semibold leading-[15px]", dark ? "text-slate-400" : "text-slate-500")}>
          {combination.description}
        </p>
      </div>

      <div className="mt-2.5 flex snap-x gap-2.5 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {cards.map((card) => (
          <PatternCard key={card.key} card={card} dark={dark} compact={compact} mode={mode} />
        ))}
      </div>
    </section>
  );
}

function ModeSignature({ mode, dark }: { mode: ViewMode; dark: boolean }) {
  return (
    <div
      className={cn(
        "col-span-2 overflow-hidden rounded-[1.35rem] border p-3.5",
        panelTone(modeTone(mode.riskMode), dark),
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className={cn("text-[10px] font-bold", dark ? "text-slate-400" : "text-slate-500")}>현재 화면 기준</p>
          <h3 className="mt-1 text-[15px] font-black tracking-[0]">
            {riskModeLabels[mode.riskMode]} · {skillModeLabels[mode.skillMode]} · {densityLabels[mode.density]}
          </h3>
          <p className={cn("mt-1 text-[11px] font-semibold leading-4", dark ? "text-slate-300/86" : "text-slate-600")}>
            {signatureCopy(mode)}
          </p>
        </div>
        <span className={cn("flex h-10 w-10 shrink-0 items-center justify-center rounded-[1rem]", dark ? "bg-white/10" : "bg-white/80")}>
          {mode.riskMode === "SAFE" ? <ShieldCheck className="h-5 w-5" /> : mode.riskMode === "AGGRESSIVE" ? <TrendingUp className="h-5 w-5" /> : <Activity className="h-5 w-5" />}
        </span>
      </div>

      <div className="mt-3 grid grid-cols-[1.2fr_0.8fr] gap-2.5">
        <SignalStackVisual dark={dark} riskMode={mode.riskMode} />
        <ScenarioFanVisual dark={dark} density={mode.density} />
      </div>
    </div>
  );
}

function RiskPurposeVisual({
  mode,
  dark,
  compact = false,
}: {
  mode: InvestmentRiskMode;
  dark: boolean;
  compact?: boolean;
}) {
  const copy = riskCopy[mode];
  const Icon = mode === "SAFE" ? ShieldCheck : mode === "AGGRESSIVE" ? TrendingUp : Activity;

  return (
    <ModePanel dark={dark} compact={compact} tone={copy.tone}>
      <PanelTitle icon={Icon} eyebrow="투자 성향" title={compact ? copy.shortTitle : copy.title} dark={dark} compact={compact} />
      <div className={cn("mt-2.5", compact ? "h-[52px]" : "h-[78px]")}>
        {mode === "SAFE" ? <GuardRailChart dark={dark} compact={compact} /> : null}
        {mode === "BALANCED" ? <BalanceTriangle dark={dark} compact={compact} /> : null}
        {mode === "AGGRESSIVE" ? <MomentumSparkline dark={dark} compact={compact} /> : null}
      </div>
      <p className={captionClass(dark, compact)}>{copy.caption}</p>
    </ModePanel>
  );
}

function SkillLensVisual({
  mode,
  dark,
  compact = false,
}: {
  mode: SkillMode;
  dark: boolean;
  compact?: boolean;
}) {
  const copy = skillCopy[mode];
  const Icon = mode === "EXPERT" ? BarChart3 : mode === "INTERMEDIATE" ? Layers3 : Sparkles;

  return (
    <ModePanel dark={dark} compact={compact} tone={copy.tone}>
      <PanelTitle icon={Icon} eyebrow="숙련도" title={compact ? copy.shortTitle : copy.title} dark={dark} compact={compact} />
      <div className={cn("mt-2.5", compact ? "h-[52px]" : "h-[78px]")}>
        {mode === "BEGINNER" ? <BeginnerSteps dark={dark} /> : null}
        {mode === "INTERMEDIATE" ? <EvidenceBars dark={dark} /> : null}
        {mode === "EXPERT" ? <FactorRadar dark={dark} /> : null}
      </div>
      <p className={captionClass(dark, compact)}>{copy.caption}</p>
    </ModePanel>
  );
}

function DensityVisual({
  mode,
  dark,
  compact = false,
  className,
}: {
  mode: InformationDensity;
  dark: boolean;
  compact?: boolean;
  className?: string;
}) {
  const copy = densityCopy[mode];

  return (
    <ModePanel dark={dark} compact={compact} tone={copy.tone} className={className}>
      <PanelTitle icon={Layers3} eyebrow="정보량" title={compact ? copy.shortTitle : copy.title} dark={dark} compact={compact} />
      <div className={cn("mt-2.5", compact ? "h-[52px]" : "h-[78px]")}>
        <InformationMatrix mode={mode} dark={dark} />
      </div>
      <p className={captionClass(dark, compact)}>{copy.caption}</p>
    </ModePanel>
  );
}

function PatternCard({
  card,
  dark,
  compact,
  mode,
}: {
  card: PatternCardModel;
  dark: boolean;
  compact: boolean;
  mode: ViewMode;
}) {
  return (
    <article
      className={cn(
        "snap-start overflow-hidden rounded-[1.1rem] border p-3 shadow-[0_14px_30px_rgba(29,48,83,0.06)]",
        compact ? "min-w-[154px]" : "min-w-[178px]",
        panelTone(card.tone, dark),
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className={cn("text-[9px] font-bold", dark ? "text-slate-400" : "text-slate-500")}>{card.source}</p>
          <h4 className="mt-0.5 text-[13px] font-black leading-4 tracking-[0]">{card.title}</h4>
        </div>
        <span className={cn("h-2 w-2 shrink-0 rounded-full", dotTone(card.tone, dark))} />
      </div>
      <div className={cn("mt-3", compact ? "h-[58px]" : "h-[70px]")}>
        <PatternVisual kind={card.visual} dark={dark} mode={mode} />
      </div>
      <p className={cn("mt-2 h-[45px] overflow-hidden text-[10px] font-semibold leading-[15px]", dark ? "text-slate-300/88" : "text-slate-600")}>
        {card.rationale}
      </p>
    </article>
  );
}

function PatternVisual({ kind, dark, mode }: { kind: PatternCardKey; dark: boolean; mode: ViewMode }) {
  if (kind === "allocation") return <AllocationDonut dark={dark} riskMode={mode.riskMode} />;
  if (kind === "risk") return <RiskScoreRail dark={dark} riskMode={mode.riskMode} />;
  if (kind === "heatmap") return <MiniHeatmap dark={dark} riskMode={mode.riskMode} />;
  if (kind === "signals") return <SignalStackVisual dark={dark} riskMode={mode.riskMode} />;
  if (kind === "digest") return <NewsDigestVisual dark={dark} skillMode={mode.skillMode} />;
  if (kind === "rebalance") return <RebalanceGauge dark={dark} riskMode={mode.riskMode} />;
  if (kind === "action") return <ActionLadderVisual dark={dark} skillMode={mode.skillMode} />;
  return <ScenarioFanVisual dark={dark} density={mode.density} />;
}

function ModePanel({
  children,
  dark,
  compact,
  tone,
  className,
}: {
  children: ReactNode;
  dark: boolean;
  compact: boolean;
  tone: PatternCardModel["tone"];
  className?: string;
}) {
  return (
    <div
      className={cn(
        "relative overflow-hidden rounded-[1.25rem] border shadow-[0_16px_34px_rgba(29,48,83,0.07)]",
        compact ? "min-h-[142px] p-2.5" : "min-h-[174px] p-3.5",
        panelTone(tone, dark),
        className,
      )}
    >
      <div className="relative">{children}</div>
    </div>
  );
}

function PanelTitle({
  icon: Icon,
  eyebrow,
  title,
  dark,
  compact,
}: {
  icon: LucideIcon;
  eyebrow: string;
  title: string;
  dark: boolean;
  compact: boolean;
}) {
  return (
    <div className={cn("flex", compact ? "flex-col items-start gap-1.5" : "items-center gap-2.5")}>
      <span className={cn("flex shrink-0 items-center justify-center", compact ? "h-7 w-7 rounded-[0.75rem]" : "h-8 w-8 rounded-[0.85rem]", dark ? "bg-white/10 text-slate-100" : "bg-white/80 text-slate-800")}>
        <Icon className={compact ? "h-3.5 w-3.5" : "h-4 w-4"} />
      </span>
      <div className="min-w-0">
        <p className={cn("font-bold", compact ? "text-[9px]" : "text-[10px]", dark ? "text-slate-400" : "text-slate-500")}>{eyebrow}</p>
        <h3 className={cn("font-black tracking-[0]", compact ? "text-[13px] leading-4" : "truncate text-sm")}>{title}</h3>
      </div>
    </div>
  );
}

function GuardRailChart({ dark, compact }: { dark: boolean; compact: boolean }) {
  const rows = [
    { label: "현금", value: 82, color: "bg-emerald-400" },
    { label: "방어", value: 68, color: "bg-sky-400" },
    { label: "변동", value: 36, color: "bg-slate-400" },
  ];

  return (
    <div className="flex h-full flex-col justify-center gap-2">
      {rows.map((row) => (
        <div key={row.label} className="grid grid-cols-[34px_1fr] items-center gap-2">
          <span className={cn("text-[10px] font-bold", dark ? "text-slate-400" : "text-slate-500")}>{row.label}</span>
          <div className={cn("h-2 overflow-hidden rounded-full", dark ? "bg-slate-900/80" : "bg-white/78")}>
            <div className={cn("h-full rounded-full", row.color)} style={{ width: `${row.value}%` }} />
          </div>
        </div>
      ))}
      {!compact ? (
        <div className={cn("mt-1 flex items-center justify-between rounded-full px-2 py-1 text-[10px] font-bold", dark ? "bg-slate-900/70 text-emerald-200" : "bg-white/72 text-emerald-700")}>
          <span>손실 방어선</span>
          <span>우선</span>
        </div>
      ) : null}
    </div>
  );
}

function BalanceTriangle({ dark, compact }: { dark: boolean; compact: boolean }) {
  return (
    <div className="relative flex h-full items-center justify-center">
      <svg viewBox="0 0 180 88" className="h-full w-full" role="img" aria-label="균형형 분산 다이어그램">
        <path d="M90 12 L30 76 L150 76 Z" fill="none" stroke={dark ? "rgba(226,232,240,.34)" : "rgba(30,41,59,.18)"} strokeWidth="2" />
        <path d="M90 12 L72 55 L150 76" fill="none" stroke={dark ? "#7dd3fc" : "#2563eb"} strokeWidth="3" strokeLinecap="round" />
        <circle cx="90" cy="12" r="7" fill={dark ? "#facc15" : "#f59e0b"} />
        <circle cx="30" cy="76" r="7" fill={dark ? "#34d399" : "#10b981"} />
        <circle cx="150" cy="76" r="7" fill={dark ? "#60a5fa" : "#2563eb"} />
        <circle cx="72" cy="55" r="5" fill={dark ? "#f8fafc" : "#0f172a"} />
      </svg>
      {!compact ? (
        <div className={cn("absolute bottom-1 left-1/2 flex -translate-x-1/2 gap-1.5 text-[9px] font-bold", dark ? "text-slate-300" : "text-slate-600")}>
          <span>수익</span>
          <span>위험</span>
          <span>분산</span>
        </div>
      ) : null}
    </div>
  );
}

function MomentumSparkline({ dark, compact }: { dark: boolean; compact: boolean }) {
  return (
    <div className="relative h-full">
      <svg viewBox="0 0 220 96" className="h-full w-full" role="img" aria-label="공격형 모멘텀 차트">
        <defs>
          <linearGradient id="momentumGradient" x1="0" x2="1">
            <stop offset="0%" stopColor="#ef4444" />
            <stop offset="62%" stopColor="#f59e0b" />
            <stop offset="100%" stopColor="#22c55e" />
          </linearGradient>
        </defs>
        <path d="M8 74 C34 62, 44 70, 66 54 S104 40, 126 52 S160 46, 184 18 S206 28, 214 14" fill="none" stroke="url(#momentumGradient)" strokeWidth="5" strokeLinecap="round" />
        <path d="M8 76 C34 64, 44 72, 66 56 S104 42, 126 54 S160 48, 184 20 S206 30, 214 16 L214 94 L8 94 Z" fill={dark ? "rgba(248,113,113,.12)" : "rgba(239,68,68,.09)"} />
        {[66, 126, 184].map((cx, index) => (
          <circle key={cx} cx={cx} cy={[54, 52, 18][index]} r={index === 2 ? 6 : 4} fill={index === 2 ? "#ef4444" : dark ? "#f8fafc" : "#0f172a"} />
        ))}
      </svg>
      {!compact ? (
        <div className={cn("absolute right-1 top-1 rounded-full px-2 py-1 text-[10px] font-black", dark ? "bg-red-400/15 text-red-200" : "bg-red-50 text-red-600")}>
          빠른 반응
        </div>
      ) : null}
    </div>
  );
}

function BeginnerSteps({ dark }: { dark: boolean }) {
  const steps = ["이해", "주의", "다음"];

  return (
    <div className="flex h-full items-center justify-between gap-2">
      {steps.map((step, index) => (
        <div key={step} className="flex flex-1 flex-col items-center">
          <span className={cn("flex h-9 w-9 items-center justify-center rounded-full text-xs font-black", dark ? "bg-sky-300 text-slate-950" : "bg-blue-600 text-white")}>
            {index + 1}
          </span>
          <span className={cn("mt-1 text-[10px] font-bold", dark ? "text-slate-300" : "text-slate-600")}>{step}</span>
        </div>
      ))}
    </div>
  );
}

function EvidenceBars({ dark }: { dark: boolean }) {
  const bars = [
    { label: "가격", value: 68 },
    { label: "재무", value: 76 },
    { label: "뉴스", value: 54 },
  ];

  return (
    <div className="flex h-full items-end gap-2">
      {bars.map((bar) => (
        <div key={bar.label} className="flex flex-1 flex-col items-center justify-end gap-1">
          <div className={cn("flex h-[56px] w-full items-end overflow-hidden rounded-t-[0.8rem] rounded-b-sm", dark ? "bg-slate-900/78" : "bg-white/72")}>
            <div className={cn("w-full rounded-t-[0.8rem]", dark ? "bg-sky-300" : "bg-blue-500")} style={{ height: `${bar.value}%` }} />
          </div>
          <span className={cn("text-[10px] font-bold", dark ? "text-slate-400" : "text-slate-500")}>{bar.label}</span>
        </div>
      ))}
    </div>
  );
}

function FactorRadar({ dark }: { dark: boolean }) {
  return (
    <div className="flex h-full items-center justify-center">
      <svg viewBox="0 0 120 92" className="h-full w-full max-w-[150px]" role="img" aria-label="전문가 팩터 레이더">
        <polygon points="60,8 108,35 92,82 28,82 12,35" fill="none" stroke={dark ? "rgba(226,232,240,.24)" : "rgba(15,23,42,.14)"} strokeWidth="2" />
        <polygon points="60,24 91,39 82,70 36,72 25,41" fill="none" stroke={dark ? "rgba(226,232,240,.18)" : "rgba(15,23,42,.1)"} strokeWidth="1" />
        <polygon points="60,14 96,40 82,74 32,70 24,34" fill={dark ? "rgba(56,189,248,.18)" : "rgba(37,99,235,.12)"} stroke={dark ? "#7dd3fc" : "#2563eb"} strokeWidth="3" />
        <circle cx="60" cy="14" r="3" fill="#f59e0b" />
        <circle cx="96" cy="40" r="3" fill="#f59e0b" />
        <circle cx="82" cy="74" r="3" fill="#f59e0b" />
        <circle cx="32" cy="70" r="3" fill="#f59e0b" />
        <circle cx="24" cy="34" r="3" fill="#f59e0b" />
      </svg>
    </div>
  );
}

function InformationMatrix({ mode, dark }: { mode: InformationDensity; dark: boolean }) {
  const blocks =
    mode === "LOW"
      ? [
          { label: "핵심", className: "col-span-2 row-span-2" },
          { label: "행동", className: "" },
        ]
      : mode === "MEDIUM"
        ? [
            { label: "핵심", className: "row-span-2" },
            { label: "근거", className: "" },
            { label: "위험", className: "" },
            { label: "행동", className: "col-span-2" },
          ]
        : [
            { label: "가격", className: "" },
            { label: "재무", className: "" },
            { label: "위험", className: "" },
            { label: "뉴스", className: "" },
            { label: "팩터", className: "" },
            { label: "행동", className: "" },
          ];

  return (
    <div className="grid h-full grid-cols-3 grid-rows-2 gap-1.5">
      {blocks.map((block) => (
        <div
          key={block.label}
          className={cn(
            "flex items-center justify-center rounded-[0.75rem] text-[10px] font-black",
            dark ? "bg-slate-900/78 text-slate-200" : "bg-white/74 text-slate-700",
            block.className,
          )}
        >
          {block.label}
        </div>
      ))}
    </div>
  );
}

function AllocationDonut({ dark, riskMode }: { dark: boolean; riskMode: InvestmentRiskMode }) {
  const values =
    riskMode === "SAFE"
      ? { first: 52, second: 32, label: "안정" }
      : riskMode === "AGGRESSIVE"
        ? { first: 66, second: 22, label: "기회" }
        : { first: 45, second: 35, label: "균형" };
  const gradient =
    riskMode === "SAFE"
      ? `conic-gradient(#10b981 0 ${values.first}%, #38bdf8 ${values.first}% ${values.first + values.second}%, #facc15 ${values.first + values.second}% 100%)`
      : riskMode === "AGGRESSIVE"
        ? `conic-gradient(#ef4444 0 ${values.first}%, #f59e0b ${values.first}% ${values.first + values.second}%, #38bdf8 ${values.first + values.second}% 100%)`
        : `conic-gradient(#2563eb 0 ${values.first}%, #10b981 ${values.first}% ${values.first + values.second}%, #f59e0b ${values.first + values.second}% 100%)`;

  return (
    <div className="flex h-full items-center justify-center">
      <div className="relative h-[58px] w-[58px] rounded-full p-2 shadow-[inset_0_1px_1px_rgba(255,255,255,0.2)]" style={{ background: gradient }}>
        <div className={cn("flex h-full w-full items-center justify-center rounded-full text-[10px] font-black", dark ? "bg-slate-950 text-slate-100" : "bg-white text-slate-900")}>
          {values.label}
        </div>
      </div>
    </div>
  );
}

function RiskScoreRail({ dark, riskMode }: { dark: boolean; riskMode: InvestmentRiskMode }) {
  const score = riskMode === "SAFE" ? 28 : riskMode === "BALANCED" ? 56 : 82;
  return (
    <div className="flex h-full flex-col justify-center">
      <div className={cn("relative h-4 rounded-full", dark ? "bg-slate-900" : "bg-white/80")}>
        <div className="absolute inset-y-0 left-0 rounded-full bg-gradient-to-r from-emerald-400 via-amber-400 to-red-500" style={{ width: `${score}%` }} />
        <div className={cn("absolute top-1/2 h-7 w-7 -translate-y-1/2 rounded-full border-4", dark ? "border-slate-950 bg-white" : "border-white bg-slate-950")} style={{ left: `calc(${score}% - 14px)` }} />
      </div>
      <div className={cn("mt-2 flex justify-between text-[9px] font-black", dark ? "text-slate-400" : "text-slate-500")}>
        <span>낮음</span>
        <span>{score}</span>
        <span>높음</span>
      </div>
    </div>
  );
}

function MiniHeatmap({ dark, riskMode }: { dark: boolean; riskMode: InvestmentRiskMode }) {
  const cells =
    riskMode === "SAFE"
      ? ["bg-emerald-400", "bg-emerald-300", "bg-sky-300", "bg-slate-400", "bg-amber-300", "bg-emerald-500"]
      : riskMode === "AGGRESSIVE"
        ? ["bg-red-500", "bg-amber-400", "bg-red-400", "bg-sky-400", "bg-orange-500", "bg-emerald-400"]
        : ["bg-sky-500", "bg-emerald-400", "bg-amber-400", "bg-slate-400", "bg-blue-400", "bg-emerald-500"];
  return (
    <div className="grid h-full grid-cols-3 grid-rows-2 gap-1.5">
      {cells.map((cell, index) => (
        <div
          key={`${cell}-${index}`}
          className={cn(
            "rounded-[0.65rem]",
            cell,
            index === 0 || index === 5 ? "opacity-100" : "opacity-80",
            dark ? "shadow-[0_0_22px_rgba(56,189,248,0.07)]" : "shadow-[0_8px_18px_rgba(15,23,42,0.06)]",
          )}
        />
      ))}
    </div>
  );
}

function SignalStackVisual({ dark, riskMode }: { dark: boolean; riskMode: InvestmentRiskMode }) {
  const rows =
    riskMode === "SAFE"
      ? [
          ["안정", 84, "bg-emerald-400"],
          ["배당", 72, "bg-sky-400"],
          ["변동", 34, "bg-slate-400"],
        ]
      : riskMode === "AGGRESSIVE"
        ? [
            ["가격", 88, "bg-red-500"],
            ["거래", 78, "bg-amber-400"],
            ["뉴스", 72, "bg-sky-400"],
          ]
        : [
            ["재무", 76, "bg-blue-500"],
            ["가격", 66, "bg-emerald-400"],
            ["위험", 52, "bg-amber-400"],
          ];

  return (
    <div className="flex h-full flex-col justify-center gap-1.5">
      {rows.map(([label, value, color]) => (
        <div key={label} className="grid grid-cols-[28px_1fr] items-center gap-2">
          <span className={cn("text-[9px] font-black", dark ? "text-slate-400" : "text-slate-500")}>{label}</span>
          <div className={cn("h-2 overflow-hidden rounded-full", dark ? "bg-slate-900" : "bg-white/80")}>
            <div className={cn("h-full rounded-full", color as string)} style={{ width: `${value}%` }} />
          </div>
        </div>
      ))}
    </div>
  );
}

function NewsDigestVisual({ dark, skillMode }: { dark: boolean; skillMode: SkillMode }) {
  const rows = skillMode === "BEGINNER" ? 2 : skillMode === "INTERMEDIATE" ? 3 : 4;
  return (
    <div className="flex h-full flex-col justify-center gap-1.5">
      {Array.from({ length: rows }).map((_, index) => (
        <div key={index} className={cn("rounded-full", dark ? "bg-slate-900" : "bg-white/80")} style={{ height: index === 0 ? 12 : 8, width: `${92 - index * 13}%` }} />
      ))}
      <div className="mt-1 flex gap-1.5">
        <span className="h-2 w-8 rounded-full bg-emerald-400" />
        <span className="h-2 w-5 rounded-full bg-amber-400" />
        <span className="h-2 w-6 rounded-full bg-red-400" />
      </div>
    </div>
  );
}

function RebalanceGauge({ dark, riskMode }: { dark: boolean; riskMode: InvestmentRiskMode }) {
  const offset = riskMode === "SAFE" ? 36 : riskMode === "BALANCED" ? 52 : 70;
  return (
    <div className="flex h-full items-center justify-center">
      <svg viewBox="0 0 116 70" className="h-full w-full" role="img" aria-label="리밸런스 게이지">
        <path d="M18 58 A40 40 0 0 1 98 58" fill="none" stroke={dark ? "rgba(226,232,240,.18)" : "rgba(15,23,42,.12)"} strokeWidth="12" strokeLinecap="round" />
        <path d="M18 58 A40 40 0 0 1 98 58" fill="none" stroke={riskMode === "SAFE" ? "#10b981" : riskMode === "AGGRESSIVE" ? "#ef4444" : "#2563eb"} strokeWidth="12" strokeLinecap="round" strokeDasharray={`${offset} 130`} />
        <circle cx={riskMode === "SAFE" ? 45 : riskMode === "BALANCED" ? 58 : 72} cy={riskMode === "SAFE" ? 27 : riskMode === "BALANCED" ? 21 : 27} r="5" fill={dark ? "#f8fafc" : "#0f172a"} />
        <text x="58" y="63" textAnchor="middle" className={dark ? "fill-slate-200" : "fill-slate-800"} fontSize="10" fontWeight="800">target</text>
      </svg>
    </div>
  );
}

function ActionLadderVisual({ dark, skillMode }: { dark: boolean; skillMode: SkillMode }) {
  const steps =
    skillMode === "BEGINNER"
      ? ["이해", "주의", "다음"]
      : skillMode === "INTERMEDIATE"
        ? ["비교", "비중", "실행"]
        : ["필터", "반론", "액션"];

  return (
    <div className="flex h-full items-center justify-between gap-1.5">
      {steps.map((step, index) => (
        <div key={step} className="relative flex flex-1 flex-col items-center">
          {index > 0 ? <span className={cn("absolute right-1/2 top-4 h-px w-full", dark ? "bg-slate-700" : "bg-slate-200")} /> : null}
          <span className={cn("z-10 flex h-8 w-8 items-center justify-center rounded-full text-[10px] font-black", dark ? "bg-sky-300 text-slate-950" : "bg-blue-600 text-white")}>
            {index + 1}
          </span>
          <span className={cn("mt-1 text-[9px] font-black", dark ? "text-slate-300" : "text-slate-600")}>{step}</span>
        </div>
      ))}
    </div>
  );
}

function ScenarioFanVisual({ dark, density }: { dark: boolean; density: InformationDensity }) {
  const paths =
    density === "LOW"
      ? ["M12 58 C42 42, 72 43, 104 28"]
      : density === "MEDIUM"
        ? ["M12 58 C42 42, 72 43, 104 28", "M12 58 C42 56, 72 56, 104 48"]
        : ["M12 58 C42 42, 72 43, 104 28", "M12 58 C42 56, 72 56, 104 48", "M12 58 C42 68, 72 66, 104 62"];

  return (
    <svg viewBox="0 0 116 70" className="h-full w-full" role="img" aria-label="시나리오 팬 차트">
      {paths.map((path, index) => (
        <path
          key={path}
          d={path}
          fill="none"
          stroke={index === 0 ? "#10b981" : index === 1 ? (dark ? "#94a3b8" : "#64748b") : "#ef4444"}
          strokeWidth="4"
          strokeLinecap="round"
          opacity={index === 1 ? 0.72 : 1}
        />
      ))}
      <circle cx="12" cy="58" r="4" fill={dark ? "#f8fafc" : "#0f172a"} />
    </svg>
  );
}

function buildPatternCards(mode: ViewMode): PatternCardModel[] {
  const risk = patternByRisk[mode.riskMode];
  const skill = patternBySkill[mode.skillMode];
  const density = patternByDensity[mode.density];
  const cards: Record<PatternCardKey, PatternCardModel> = {
    allocation: {
      key: "allocation",
      title: risk.allocation,
      source: "M1 Pie",
      rationale: risk.allocationReason,
      tone: risk.tone,
      visual: "allocation",
    },
    risk: {
      key: "risk",
      title: risk.riskScore,
      source: "Risk rail",
      rationale: risk.riskReason,
      tone: risk.tone,
      visual: "risk",
    },
    heatmap: {
      key: "heatmap",
      title: risk.heatmap,
      source: "Heatmap",
      rationale: risk.marketReason,
      tone: risk.tone,
      visual: "heatmap",
    },
    signals: {
      key: "signals",
      title: risk.signals,
      source: "Screener",
      rationale: risk.signalReason,
      tone: mode.riskMode === "BALANCED" ? "blue" : risk.tone,
      visual: "signals",
    },
    digest: {
      key: "digest",
      title: skill.digest,
      source: "AI digest",
      rationale: skill.reason,
      tone: skill.tone,
      visual: "digest",
    },
    rebalance: {
      key: "rebalance",
      title: risk.rebalance,
      source: "Rebalance",
      rationale: risk.rebalanceReason,
      tone: risk.tone,
      visual: "rebalance",
    },
    action: {
      key: "action",
      title: skill.action,
      source: "Action flow",
      rationale: skill.actionReason,
      tone: skill.tone,
      visual: "action",
    },
    scenario: {
      key: "scenario",
      title: density.scenario,
      source: "Scenario",
      rationale: density.reason,
      tone: density.tone,
      visual: "scenario",
    },
  };

  return patternOrderForMode(mode)
    .map((key) => cards[key])
    .slice(0, densityPatternLimit(mode.density));
}

function densityPatternLimit(density: InformationDensity) {
  if (density === "LOW") return 4;
  if (density === "MEDIUM") return 6;
  return 8;
}

function patternOrderForMode(mode: ViewMode): PatternCardKey[] {
  if (mode.skillMode === "BEGINNER") {
    if (mode.riskMode === "SAFE") return ["digest", "action", "risk", "allocation", "rebalance", "signals", "scenario", "heatmap"];
    if (mode.riskMode === "AGGRESSIVE") return ["digest", "risk", "action", "signals", "heatmap", "scenario", "allocation", "rebalance"];
    return ["digest", "allocation", "risk", "action", "signals", "rebalance", "scenario", "heatmap"];
  }

  if (mode.skillMode === "EXPERT") {
    if (mode.riskMode === "SAFE") return ["risk", "rebalance", "allocation", "signals", "scenario", "heatmap", "digest", "action"];
    if (mode.riskMode === "AGGRESSIVE") return ["signals", "heatmap", "scenario", "risk", "digest", "action", "allocation", "rebalance"];
    return ["signals", "scenario", "heatmap", "risk", "allocation", "rebalance", "digest", "action"];
  }

  if (mode.riskMode === "SAFE") return ["risk", "allocation", "rebalance", "digest", "signals", "scenario", "heatmap", "action"];
  if (mode.riskMode === "AGGRESSIVE") return ["signals", "heatmap", "risk", "scenario", "action", "allocation", "digest", "rebalance"];
  return ["allocation", "signals", "risk", "heatmap", "rebalance", "scenario", "digest", "action"];
}

function modeCombinationCopy(mode: ViewMode) {
  const purpose = modeCombinationPurpose[`${mode.riskMode}.${mode.skillMode}`];
  return {
    title: `${riskModeLabels[mode.riskMode]} · ${skillModeLabels[mode.skillMode]} · ${densityLabels[mode.density]}`,
    description: `${purpose} 그래서 ${densityPatternLimit(mode.density)}개 패턴만 이 조합에 맞게 우선 배치합니다.`,
  };
}

function signatureCopy(mode: ViewMode) {
  if (mode.riskMode === "SAFE" && mode.skillMode === "BEGINNER") return "손실 방어와 쉬운 행동 순서를 먼저 보여줍니다.";
  if (mode.riskMode === "SAFE" && mode.skillMode === "EXPERT") return "방어 팩터, 리밸런스, 변동성 근거를 압축해서 분석합니다.";
  if (mode.riskMode === "AGGRESSIVE" && mode.skillMode === "EXPERT") return "모멘텀과 과열 신호를 촘촘하게 펼쳐 빠른 판단을 돕습니다.";
  if (mode.riskMode === "AGGRESSIVE") return "기회 신호를 앞세우되 위험 경고를 같이 붙입니다.";
  if (mode.skillMode === "BEGINNER") return "결론, 근거, 위험을 쉬운 순서로 정리합니다.";
  if (mode.skillMode === "EXPERT") return "세부 지표와 반대 근거를 함께 비교합니다.";
  return "수익 기회와 방어력을 함께 비교해 균형 판단을 돕습니다.";
}

function captionClass(dark: boolean, compact: boolean) {
  return cn(
    "mt-2 overflow-hidden font-semibold",
    compact ? "max-h-[30px] text-[9.5px] leading-[15px]" : "min-h-[34px] text-[11px] leading-[17px]",
    dark ? "text-slate-300/86" : "text-slate-600",
  );
}

function dotTone(tone: PatternCardModel["tone"], dark: boolean) {
  const tones = {
    blue: dark ? "bg-sky-300" : "bg-blue-600",
    green: "bg-emerald-400",
    amber: "bg-amber-400",
    red: "bg-red-400",
    slate: dark ? "bg-slate-300" : "bg-slate-500",
  };
  return tones[tone];
}

function panelTone(tone: PatternCardModel["tone"], dark: boolean) {
  if (dark) {
    const classes = {
      blue: "border-sky-300/18 bg-[linear-gradient(145deg,rgba(8,17,31,.86)_0%,rgba(14,35,54,.74)_100%)]",
      green: "border-emerald-300/18 bg-[linear-gradient(145deg,rgba(8,17,31,.86)_0%,rgba(12,43,35,.76)_100%)]",
      amber: "border-amber-300/18 bg-[linear-gradient(145deg,rgba(8,17,31,.86)_0%,rgba(46,35,16,.74)_100%)]",
      red: "border-red-300/18 bg-[linear-gradient(145deg,rgba(8,17,31,.86)_0%,rgba(55,20,25,.74)_100%)]",
      slate: "border-slate-600/70 bg-[linear-gradient(145deg,rgba(8,17,31,.86)_0%,rgba(27,38,53,.72)_100%)]",
    };
    return classes[tone];
  }

  const classes = {
    blue: "border-blue-100/90 bg-[linear-gradient(145deg,rgba(255,255,255,.82)_0%,rgba(236,243,255,.72)_100%)]",
    green: "border-emerald-100/90 bg-[linear-gradient(145deg,rgba(255,255,255,.82)_0%,rgba(232,249,241,.72)_100%)]",
    amber: "border-amber-100/90 bg-[linear-gradient(145deg,rgba(255,255,255,.84)_0%,rgba(255,246,224,.74)_100%)]",
    red: "border-red-100/90 bg-[linear-gradient(145deg,rgba(255,255,255,.84)_0%,rgba(255,237,237,.72)_100%)]",
    slate: "border-slate-200/80 bg-[linear-gradient(145deg,rgba(255,255,255,.84)_0%,rgba(241,245,249,.72)_100%)]",
  };
  return classes[tone];
}

function modeTone(riskMode: InvestmentRiskMode): PatternCardModel["tone"] {
  if (riskMode === "SAFE") return "green";
  if (riskMode === "AGGRESSIVE") return "red";
  return "blue";
}

const riskCopy: Record<
  InvestmentRiskMode,
  {
    title: string;
    shortTitle: string;
    caption: string;
    tone: PatternCardModel["tone"];
  }
> = {
  SAFE: {
    title: "방어 레일",
    shortTitle: "방어",
    caption: "손실 방어와 현금 여력을 먼저 보이게 합니다.",
    tone: "green",
  },
  BALANCED: {
    title: "균형 분산",
    shortTitle: "균형",
    caption: "수익, 위험, 분산을 같은 무게로 비교합니다.",
    tone: "blue",
  },
  AGGRESSIVE: {
    title: "모멘텀 파동",
    shortTitle: "모멘텀",
    caption: "단기 반응과 거래 신호를 크게 드러냅니다.",
    tone: "red",
  },
};

const skillCopy: Record<
  SkillMode,
  {
    title: string;
    shortTitle: string;
    caption: string;
    tone: PatternCardModel["tone"];
  }
> = {
  BEGINNER: {
    title: "3단계 가이드",
    shortTitle: "가이드",
    caption: "쉬운 말, 주의점, 다음 행동 순서로 보여줍니다.",
    tone: "blue",
  },
  INTERMEDIATE: {
    title: "근거 비교",
    shortTitle: "근거",
    caption: "핵심 지표와 추천 근거를 함께 확인합니다.",
    tone: "amber",
  },
  EXPERT: {
    title: "팩터 레이더",
    shortTitle: "레이더",
    caption: "재무, 가격, 위험 신호를 압축해 분석합니다.",
    tone: "slate",
  },
};

const densityCopy: Record<
  InformationDensity,
  {
    title: string;
    shortTitle: string;
    caption: string;
    tone: PatternCardModel["tone"];
  }
> = {
  LOW: {
    title: "핵심만",
    shortTitle: "핵심",
    caption: "결론과 행동만 남겨 화면을 가볍게 둡니다.",
    tone: "green",
  },
  MEDIUM: {
    title: "근거 포함",
    shortTitle: "근거",
    caption: "결론, 근거, 위험을 한 화면에서 같이 봅니다.",
    tone: "blue",
  },
  HIGH: {
    title: "세부 분석",
    shortTitle: "세부",
    caption: "팩터, 뉴스, 위험까지 촘촘하게 펼칩니다.",
    tone: "amber",
  },
};

const patternByRisk: Record<
  InvestmentRiskMode,
  {
    allocation: string;
    riskScore: string;
    heatmap: string;
    signals: string;
    rebalance: string;
    allocationReason: string;
    riskReason: string;
    marketReason: string;
    signalReason: string;
    rebalanceReason: string;
    tone: PatternCardModel["tone"];
  }
> = {
  SAFE: {
    allocation: "안정 배분",
    riskScore: "낮은 위험점수",
    heatmap: "방어 온도",
    signals: "안정 신호",
    rebalance: "목표 유지",
    allocationReason: "현금, ETF, 낮은 변동성 비중을 먼저 시각화합니다.",
    riskReason: "위험 수치를 앞으로 꺼내 방어 판단을 빠르게 합니다.",
    marketReason: "급락과 변동 구간을 먼저 감지하도록 시장 면적을 줄입니다.",
    signalReason: "안정성, 배당, 변동성 신호를 가격보다 앞에 둡니다.",
    rebalanceReason: "목표 비중에서 벗어난 정도를 바로 확인합니다.",
    tone: "green",
  },
  BALANCED: {
    allocation: "코어/기회",
    riskScore: "중간 위험점수",
    heatmap: "분산 온도",
    signals: "균형 신호",
    rebalance: "쏠림 조정",
    allocationReason: "수익 기회와 방어력을 함께 비교합니다.",
    riskReason: "중간 위험 구간을 기준으로 과소, 과대 노출을 나눕니다.",
    marketReason: "한 섹터 쏠림보다 전체 분포를 먼저 보여줍니다.",
    signalReason: "재무, 가격, 위험을 같은 순서로 고정해 판단합니다.",
    rebalanceReason: "코어와 기회 자산의 비중 차이를 점검합니다.",
    tone: "blue",
  },
  AGGRESSIVE: {
    allocation: "기회 노출",
    riskScore: "높은 위험점수",
    heatmap: "모멘텀 열기",
    signals: "공격 신호",
    rebalance: "과열 체크",
    allocationReason: "강한 가격 반응과 거래량 신호를 크게 보여줍니다.",
    riskReason: "위험 점수도 숨기지 않고 같이 띄워 손실 폭을 인식시킵니다.",
    marketReason: "과열 구간과 강한 테마를 면적으로 빠르게 구분합니다.",
    signalReason: "가격, 거래량, 뉴스 반응을 최우선 신호로 둡니다.",
    rebalanceReason: "성과가 좋은 자산의 과도한 커짐을 점검합니다.",
    tone: "red",
  },
};

const patternBySkill: Record<
  SkillMode,
  {
    digest: string;
    action: string;
    reason: string;
    actionReason: string;
    tone: PatternCardModel["tone"];
  }
> = {
  BEGINNER: {
    digest: "쉬운 요약",
    action: "다음 행동",
    reason: "전문 용어보다 결론, 이유, 주의점을 먼저 정리합니다.",
    actionReason: "보기, 관심 등록, 소액 검토처럼 부담이 낮은 행동을 제시합니다.",
    tone: "blue",
  },
  INTERMEDIATE: {
    digest: "근거 요약",
    action: "비교 흐름",
    reason: "추천 근거와 핵심 지표를 같이 확인할 수 있게 합니다.",
    actionReason: "비교, 비중 판단, 실행 검토 순서로 의사결정을 정리합니다.",
    tone: "amber",
  },
  EXPERT: {
    digest: "팩터 요약",
    action: "분석 액션",
    reason: "수치, 반대 근거, 시나리오를 압축해서 보여줍니다.",
    actionReason: "팩터 확인, 반론 검토, 실행 조건 설정으로 이어집니다.",
    tone: "slate",
  },
};

const patternByDensity: Record<
  InformationDensity,
  {
    scenario: string;
    reason: string;
    tone: PatternCardModel["tone"];
  }
> = {
  LOW: {
    scenario: "단일 결론",
    reason: "정보 조금 모드는 결론과 행동만 남기고 세부 지표를 접습니다.",
    tone: "green",
  },
  MEDIUM: {
    scenario: "근거 포함",
    reason: "정보 중간 모드는 결론, 핵심 근거, 위험을 균형 있게 보여줍니다.",
    tone: "blue",
  },
  HIGH: {
    scenario: "시나리오 팬",
    reason: "정보 많음 모드는 긍정, 기본, 부정 경우까지 판단 재료를 늘립니다.",
    tone: "amber",
  },
};

const modeCombinationPurpose: Record<`${InvestmentRiskMode}.${SkillMode}`, string> = {
  "SAFE.BEGINNER": "손실 방어를 쉬운 말과 다음 행동 중심으로 보여줍니다.",
  "SAFE.INTERMEDIATE": "방어 배분, 위험 점수, 리밸런스 근거를 비교합니다.",
  "SAFE.EXPERT": "변동성, 목표 이탈, 방어 팩터를 압축해서 분석합니다.",
  "BALANCED.BEGINNER": "수익과 위험의 균형을 쉬운 배분 그림으로 이해하게 합니다.",
  "BALANCED.INTERMEDIATE": "재무, 가격, 위험을 나란히 비교해 균형 판단을 돕습니다.",
  "BALANCED.EXPERT": "분산, 상관, 시나리오를 함께 보며 쏠림을 진단합니다.",
  "AGGRESSIVE.BEGINNER": "기회 신호를 보여주되 손실 가능성을 먼저 경고합니다.",
  "AGGRESSIVE.INTERMEDIATE": "모멘텀, 거래량, 뉴스 반응과 위험 점수를 함께 비교합니다.",
  "AGGRESSIVE.EXPERT": "신호, 열기, 시나리오를 앞세워 빠른 판단 재료를 제공합니다.",
};
