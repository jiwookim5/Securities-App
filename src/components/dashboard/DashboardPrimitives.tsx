import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { cn } from "@/lib/cn";

type Tone = "blue" | "green" | "amber" | "red" | "slate" | "cyan";

export function DashboardCard({
  title,
  kicker,
  description,
  badge,
  dark,
  className,
  children,
}: {
  title: string;
  kicker?: string;
  description?: string;
  badge?: ReactNode;
  dark: boolean;
  className?: string;
  children: ReactNode;
}) {
  return (
    <Card variant="panel" className={cn("overflow-hidden", className)}>
      <div
        className={cn(
          "flex items-start justify-between gap-3 border-b px-4 pb-3 pt-3.5",
          dark ? "border-slate-800 bg-[#07111f]/58" : "border-slate-100 bg-white/42",
        )}
      >
        <div className="min-w-0">
          {kicker ? <p className={cn("text-[10px] font-black", mutedText(dark))}>{kicker}</p> : null}
          <h2 className="mt-0.5 truncate text-[17px] font-black tracking-[0]">{title}</h2>
          {description ? (
            <p className={cn("mt-1 line-clamp-2 text-xs font-semibold leading-5", mutedText(dark))}>
              {description}
            </p>
          ) : null}
        </div>
        {badge ? <div className="shrink-0">{badge}</div> : null}
      </div>
      <div className={cn("space-y-3.5 p-3.5", dark ? "bg-[#0d1828]/48" : "bg-white/38")}>{children}</div>
    </Card>
  );
}

export function SurfacePanel({
  children,
  dark,
  className,
  emphasis = false,
}: {
  children: ReactNode;
  dark: boolean;
  className?: string;
  emphasis?: boolean;
}) {
  return (
    <div
      className={cn(
        "rounded-[1.15rem] border p-3.5",
        emphasis && "shadow-[0_16px_34px_rgba(29,48,83,0.07)]",
        dark ? "border-slate-700/80 bg-[#08111f]/72" : "border-slate-200/70 bg-white/68",
        className,
      )}
    >
      {children}
    </div>
  );
}

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
  dark,
}: {
  icon: LucideIcon;
  title: string;
  description: string;
  action?: ReactNode;
  dark: boolean;
}) {
  return (
    <div
      className={cn(
        "relative overflow-hidden rounded-[1.2rem] border px-4 py-7 text-center",
        dark ? "border-slate-700 bg-slate-950/42" : "border-slate-200/80 bg-white/76",
      )}
    >
      <span
        aria-hidden="true"
        className={cn(
          "absolute inset-x-8 top-0 h-px",
          dark ? "bg-cyan-300/24" : "bg-blue-200/90",
        )}
      />
      <span
        className={cn(
          "mx-auto flex h-11 w-11 items-center justify-center rounded-[1rem]",
          dark ? "bg-slate-800 text-slate-300 shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]" : "bg-slate-100 text-slate-500 shadow-[inset_0_1px_0_rgba(255,255,255,0.9)]",
        )}
      >
        <Icon className="h-5 w-5" />
      </span>
      <p className="mt-3 font-black tracking-[0]">{title}</p>
      <p className={cn("mx-auto mt-1 max-w-[32ch] text-sm font-medium leading-6", mutedText(dark))}>
        {description}
      </p>
      {action ? (
        <div className="mt-4">
          <p className={cn("mb-2 text-[10px] font-black", dark ? "text-slate-500" : "text-slate-400")}>다음 행동</p>
          {action}
        </div>
      ) : null}
    </div>
  );
}

export function MetricTile({
  icon: Icon,
  label,
  value,
  subValue,
  tone,
  dark,
  className,
}: {
  icon: LucideIcon;
  label: string;
  value: string;
  subValue?: string;
  tone: Tone;
  dark: boolean;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "min-h-[96px] rounded-[1.1rem] border p-3 shadow-[0_10px_24px_rgba(29,48,83,0.05)]",
        dark ? "border-slate-700/80 bg-[#08111f]/70" : "border-slate-200/70 bg-white/70",
        className,
      )}
    >
      <span className={cn("flex h-9 w-9 items-center justify-center rounded-[0.9rem]", toneSurface(tone, dark))}>
        <Icon className="h-4 w-4" />
      </span>
      <p className={cn("mt-2.5 text-xs font-bold", mutedText(dark))}>{label}</p>
      <strong className="numeric mt-0.5 block break-keep text-[15px] font-black leading-5 tracking-[0]">
        {value}
      </strong>
      {subValue ? <p className={cn("mt-1 text-[11px] font-semibold", mutedText(dark))}>{subValue}</p> : null}
    </div>
  );
}

export function ScoreBar({
  label,
  value,
  dark,
  tone = "blue",
}: {
  label: string;
  value: number;
  dark: boolean;
  tone?: Tone;
}) {
  const width = Math.max(4, Math.min(100, value));

  return (
    <div className={cn("rounded-[0.9rem] px-3 py-2.5", dark ? "bg-slate-900/62" : "bg-slate-50/90")}>
      <div className="flex justify-between gap-2 text-xs font-bold">
        <span className={mutedText(dark)}>{label}</span>
        <span>{Math.round(value)}</span>
      </div>
      <div className={cn("mt-2 h-1.5 overflow-hidden rounded-full", dark ? "bg-slate-700" : "bg-slate-200")}>
        <div className={cn("h-full rounded-full", barTone(tone, dark))} style={{ width: `${width}%` }} />
      </div>
    </div>
  );
}

export function MiniSparkline({
  tone,
  dark,
  className,
  points,
  volumePoints,
}: {
  tone: "positive" | "negative" | "neutral";
  dark: boolean;
  className?: string;
  points?: number[];
  volumePoints?: number[];
}) {
  const values = points?.filter((point) => Number.isFinite(point)) ?? [];
  const volumes = volumePoints?.filter((point) => Number.isFinite(point)) ?? [];
  const hasData = values.length >= 2;
  const dataTone = hasData
    ? values.at(-1)! >= values[0]
      ? "positive"
      : "negative"
    : tone;
  const stroke = dataTone === "positive" ? "#10b981" : dataTone === "negative" ? "#ef4444" : "var(--app-accent-bg, #2563eb)";
  const guide = dark ? "rgba(226,232,240,.15)" : "rgba(15,23,42,.10)";
  const path = hasData ? sparklinePath(values) : fallbackSparklinePath(tone);
  const areaPath = hasData ? `${path} L252 68 L8 68 Z` : undefined;
  const end = hasData ? sparklinePoint(values, values.length - 1) : { x: 252, y: tone === "negative" ? 58 : tone === "positive" ? 16 : 34 };
  const start = hasData ? sparklinePoint(values, 0) : { x: 8, y: 42 };
  const bars = hasData ? volumeBars(volumes.length ? volumes : values) : [];

  return (
    <svg viewBox="0 0 260 72" className={cn("h-[64px] w-full", className)} role="img" aria-label="종목별 30일 흐름 그래프">
      <line x1="8" x2="252" y1="44" y2="44" stroke={guide} strokeDasharray="4 6" strokeWidth="1.4" />
      {bars.map((bar) => (
        <rect
          key={`${bar.x}-${bar.height}`}
          x={bar.x}
          y={68 - bar.height}
          width={bar.width}
          height={bar.height}
          rx="2"
          fill={dark ? "rgba(148,163,184,0.20)" : "rgba(100,116,139,0.18)"}
        />
      ))}
      {areaPath ? <path d={areaPath} fill={dataTone === "positive" ? "rgba(16,185,129,0.13)" : "rgba(239,68,68,0.12)"} /> : null}
      <path d={path} fill="none" stroke={guide} strokeWidth="8" strokeLinecap="round" strokeLinejoin="round" opacity="0.72" />
      <path d={path} fill="none" stroke={stroke} strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx={start.x} cy={start.y} r="3.2" fill={dark ? "#0f172a" : "#ffffff"} stroke={stroke} strokeWidth="2" />
      <circle cx={end.x} cy={end.y} r="5" fill={stroke} />
    </svg>
  );
}

function fallbackSparklinePath(tone: "positive" | "negative" | "neutral") {
  if (tone === "negative") return "M8 20 C42 28, 58 24, 84 38 S134 56, 162 48 S204 42, 252 58";
  if (tone === "positive") return "M8 58 C42 48, 58 52, 84 40 S134 24, 162 34 S204 30, 252 16";
  return "M8 42 C44 36, 72 48, 104 40 S168 36, 252 34";
}

function sparklinePath(values: number[]) {
  return values
    .map((_, index) => {
      const point = sparklinePoint(values, index);
      return `${index === 0 ? "M" : "L"}${point.x.toFixed(1)} ${point.y.toFixed(1)}`;
    })
    .join(" ");
}

function sparklinePoint(values: number[], index: number) {
  const min = Math.min(...values);
  const max = Math.max(...values);
  const spread = Math.max(max - min, 1);
  const x = 8 + (244 * index) / Math.max(values.length - 1, 1);
  const y = 10 + (1 - (values[index] - min) / spread) * 48;
  return { x, y };
}

function volumeBars(values: number[]) {
  if (values.length < 2) return [];
  const sampleEvery = Math.max(1, Math.floor(values.length / 14));
  const max = Math.max(...values, 1);
  return values
    .map((value, index) => ({ value, index }))
    .filter((item) => item.index % sampleEvery === 0 || item.index === values.length - 1)
    .map((item) => ({
      x: 8 + (244 * item.index) / Math.max(values.length - 1, 1) - 2,
      width: 3.2,
      height: Math.max(3, (item.value / max) * 18),
    }));
}

export function GraphCaption({
  dark,
  items,
  className,
}: {
  dark: boolean;
  items: { label: string; value: string }[];
  className?: string;
}) {
  return (
    <div
      className={cn(
        "grid gap-2 rounded-[1rem] p-2 sm:grid-cols-3",
        dark ? "bg-slate-950/38" : "bg-slate-50/86",
        className,
      )}
    >
      {items.map((item) => (
        <div key={item.label} className="min-w-0 px-1">
          <p className={cn("text-[10px] font-black", dark ? "text-slate-500" : "text-slate-400")}>
            {item.label}
          </p>
          <p className="truncate text-xs font-black tracking-[0]">{item.value}</p>
        </div>
      ))}
    </div>
  );
}

export function toneSurface(tone: Tone, dark: boolean) {
  if (dark) {
    const classes = {
      blue: "bg-[color:var(--app-accent-soft,rgba(56,189,248,0.15))] text-[color:var(--app-accent-bg,#38bdf8)]",
      green: "bg-emerald-400/15 text-emerald-200",
      amber: "bg-amber-400/15 text-amber-200",
      red: "bg-red-400/15 text-red-200",
      slate: "bg-slate-700 text-slate-200",
      cyan: "bg-cyan-300/15 text-cyan-200",
    };
    return classes[tone];
  }
  const classes = {
    blue: "bg-[color:var(--app-accent-soft,#eff6ff)] text-[color:var(--app-accent-strong,#1d4ed8)]",
    green: "bg-emerald-50 text-emerald-700",
    amber: "bg-amber-50 text-amber-700",
    red: "bg-red-50 text-red-700",
    slate: "bg-slate-100 text-slate-700",
    cyan: "bg-cyan-50 text-cyan-700",
  };
  return classes[tone];
}

export function mutedText(dark: boolean) {
  return dark ? "text-slate-400" : "text-slate-500";
}

function barTone(tone: Tone, dark: boolean) {
  const tones = {
    blue: "bg-[color:var(--app-accent-bg,#2563eb)]",
    green: "bg-emerald-500",
    amber: "bg-amber-500",
    red: "bg-red-500",
    slate: dark ? "bg-slate-300" : "bg-slate-500",
    cyan: "bg-cyan-400",
  };
  return tones[tone];
}
