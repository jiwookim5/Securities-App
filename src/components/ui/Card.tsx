import type { HTMLAttributes, ReactNode } from "react";
import { cn } from "@/lib/cn";

export function Card({
  className,
  children,
  variant = "default",
  ...props
}: HTMLAttributes<HTMLDivElement> & { children: ReactNode; variant?: "default" | "hero" | "panel" | "flat" }) {
  return (
    <section
      className={cn(
        "border border-[color:var(--card-border,rgba(203,213,225,0.58))] bg-[var(--card-bg,rgba(255,255,255,0.88))] ring-1 ring-white/55 transition-[transform,box-shadow,border-color,background-color] duration-200 ease-[cubic-bezier(0.32,0.72,0,1)]",
        variant === "default" &&
          "rounded-[1.45rem] shadow-[var(--card-shadow,0_20px_58px_rgba(35,53,84,0.11))]",
        variant === "hero" &&
          "rounded-[1.7rem] shadow-[0_30px_82px_rgba(35,53,84,0.15)]",
        variant === "panel" &&
          "rounded-[1.15rem] shadow-[0_14px_34px_rgba(35,53,84,0.08)]",
        variant === "flat" &&
          "rounded-[1.2rem] shadow-none",
        className,
      )}
      {...props}
    >
      {children}
    </section>
  );
}

export function CardHeader({
  title,
  description,
  action,
}: {
  title: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex items-start justify-between gap-4 border-b border-[color:var(--card-divider,rgba(226,232,240,0.72))] px-4 pb-3.5 pt-4">
      <div className="min-w-0">
        <h2 className="truncate text-base font-bold tracking-[0] text-current">{title}</h2>
        {description ? <p className="mt-1.5 line-clamp-2 text-xs leading-5 text-current opacity-62">{description}</p> : null}
      </div>
      {action ? <div className="shrink-0">{action}</div> : null}
    </div>
  );
}
