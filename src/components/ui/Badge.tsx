import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

export function Badge({
  children,
  tone = "slate",
  className,
}: {
  children: ReactNode;
  tone?: "slate" | "blue" | "green" | "red" | "amber";
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex h-6 items-center rounded-full border px-2.5 text-xs font-medium",
        tone === "slate" && "border-slate-200 bg-slate-100 text-slate-700",
        tone === "blue" && "border-[color:var(--app-accent-soft,#dbeafe)] bg-[color:var(--app-accent-soft,#eff6ff)] text-[color:var(--app-accent-strong,#1d4ed8)]",
        tone === "green" && "border-emerald-100 bg-emerald-50 text-emerald-700",
        tone === "red" && "border-red-100 bg-red-50 text-red-700",
        tone === "amber" && "border-amber-100 bg-amber-50 text-amber-700",
        className,
      )}
    >
      {children}
    </span>
  );
}
