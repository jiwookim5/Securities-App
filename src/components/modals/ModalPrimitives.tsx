"use client";

import type { LucideIcon } from "lucide-react";
import { Info, Search } from "lucide-react";
import type { ReactNode } from "react";
import { appThemes } from "@/features/dashboard/viewConfig";
import { cn } from "@/lib/cn";
import { useDemoStore } from "@/lib/demoStore";

type Tone = "slate" | "blue" | "green" | "amber" | "red";

function toneClasses(tone: Tone, dark: boolean) {
  const map: Record<Tone, string> = {
    slate: dark ? "bg-slate-900/76 text-slate-200 ring-slate-700" : "bg-slate-50 text-slate-700 ring-slate-200",
    blue: dark ? "bg-blue-950/42 text-blue-100 ring-blue-800/70" : "bg-blue-50 text-blue-800 ring-blue-100",
    green: dark ? "bg-emerald-950/42 text-emerald-100 ring-emerald-800/70" : "bg-emerald-50 text-emerald-800 ring-emerald-100",
    amber: dark ? "bg-amber-950/38 text-amber-100 ring-amber-800/70" : "bg-amber-50 text-amber-800 ring-amber-100",
    red: dark ? "bg-red-950/38 text-red-100 ring-red-800/70" : "bg-red-50 text-red-800 ring-red-100",
  };
  return map[tone];
}

export function useModalStyle() {
  const { state } = useDemoStore();
  const theme = appThemes[state.dynamicUI.themeId];
  return {
    theme,
    dark: Boolean(theme.isDark),
  };
}

export function ModalSection({
  title,
  description,
  action,
  children,
  className,
}: {
  title?: string;
  description?: string;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  const { dark } = useModalStyle();
  return (
    <section className={cn("space-y-3", className)}>
      {title || description || action ? (
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            {title ? <h3 className="text-sm font-black tracking-[0]">{title}</h3> : null}
            {description ? (
              <p className={cn("mt-1 max-w-[58ch] text-xs font-semibold leading-5", dark ? "text-slate-400" : "text-slate-500")}>
                {description}
              </p>
            ) : null}
          </div>
          {action}
        </div>
      ) : null}
      {children}
    </section>
  );
}

export function ModalMetricGrid({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn("grid grid-cols-2 gap-2 sm:grid-cols-3", className)}>{children}</div>;
}

export function ModalMetric({
  label,
  value,
  description,
  tone = "slate",
}: {
  label: string;
  value: string;
  description?: string;
  tone?: Tone;
}) {
  const { dark } = useModalStyle();
  return (
    <div className={cn("rounded-[1rem] p-3 ring-1", toneClasses(tone, dark))}>
      <p className="text-[11px] font-bold opacity-75">{label}</p>
      <p className="mt-1 truncate text-lg font-black tracking-[0] numeric">{value}</p>
      {description ? <p className="mt-1 text-[11px] font-semibold leading-4 opacity-70">{description}</p> : null}
    </div>
  );
}

export function ModalNotice({
  title,
  children,
  tone = "blue",
  icon: Icon = Info,
}: {
  title?: string;
  children: ReactNode;
  tone?: Tone;
  icon?: LucideIcon;
}) {
  const { dark } = useModalStyle();
  return (
    <div className={cn("grid grid-cols-[2rem_1fr] gap-3 rounded-[1rem] p-3 ring-1", toneClasses(tone, dark))}>
      <span className="flex h-8 w-8 items-center justify-center rounded-[0.75rem] bg-white/58 text-current shadow-sm">
        <Icon className="h-4 w-4" />
      </span>
      <div>
        {title ? <p className="text-sm font-black tracking-[0]">{title}</p> : null}
        <div className="mt-1 text-xs font-semibold leading-5 opacity-80">{children}</div>
      </div>
    </div>
  );
}

export function ModalListButton({
  children,
  onClick,
  className,
}: {
  children: ReactNode;
  onClick?: () => void;
  className?: string;
}) {
  const { dark } = useModalStyle();
  const Component = onClick ? "button" : "div";
  return (
    <Component
      type={onClick ? "button" : undefined}
      className={cn(
        "w-full rounded-[1rem] border p-3 text-left transition-[transform,background-color,border-color] duration-200 ease-[cubic-bezier(0.32,0.72,0,1)]",
        dark ? "border-slate-700 bg-slate-900/62 hover:bg-slate-900" : "border-slate-200 bg-white/84 hover:bg-slate-50",
        onClick && "active:scale-[0.99]",
        className,
      )}
      onClick={onClick}
    >
      {children}
    </Component>
  );
}

export function ModalActionBar({ children }: { children: ReactNode }) {
  const { dark } = useModalStyle();
  return (
    <div className={cn("sticky bottom-0 -mx-3.5 -mb-3.5 mt-4 flex justify-end gap-2 border-t p-3.5 sm:-mx-5 sm:-mb-5 sm:p-5", dark ? "border-slate-800 bg-[#0d1828]/96" : "border-slate-100 bg-white/96")}>
      {children}
    </div>
  );
}

export function ModalEmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: ReactNode;
}) {
  const { dark, theme } = useModalStyle();
  return (
    <div className={cn("rounded-[1.1rem] border border-dashed p-5 text-center", dark ? "border-slate-700 bg-slate-900/45" : "border-slate-200 bg-slate-50/80")}>
      <span className={cn("mx-auto flex h-11 w-11 items-center justify-center rounded-[1rem]", theme.mutedClassName)}>
        <Search className="h-5 w-5" />
      </span>
      <p className="mt-3 text-sm font-black tracking-[0]">{title}</p>
      <p className={cn("mx-auto mt-1 max-w-[36ch] text-xs font-semibold leading-5", dark ? "text-slate-400" : "text-slate-500")}>
        {description}
      </p>
      {action ? <div className="mt-3">{action}</div> : null}
    </div>
  );
}
