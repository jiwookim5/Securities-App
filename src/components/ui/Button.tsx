import type { ButtonHTMLAttributes, ReactNode } from "react";
import { cn } from "@/lib/cn";

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "secondary" | "ghost" | "danger";
  size?: "sm" | "md" | "icon";
  children: ReactNode;
};

export function Button({
  className,
  variant = "secondary",
  size = "md",
  children,
  ...props
}: ButtonProps) {
  return (
    <button
      className={cn(
        "inline-flex items-center justify-center gap-2 rounded-xl border text-sm font-semibold shadow-sm transition-[transform,background-color,border-color,color,box-shadow] duration-200 ease-[cubic-bezier(0.32,0.72,0,1)] active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--app-accent-bg,#2563eb)] disabled:cursor-not-allowed disabled:opacity-50 disabled:active:scale-100",
        variant === "primary" &&
          "border-[color:var(--button-primary-bg,#2563eb)] bg-[color:var(--button-primary-bg,#2563eb)] text-[color:var(--button-primary-text,#ffffff)] shadow-[var(--button-primary-shadow,0_10px_22px_rgba(31,94,255,0.22))] hover:bg-[color:var(--button-primary-hover,#1d4ed8)] hover:shadow-[var(--button-primary-shadow-hover,0_12px_28px_rgba(31,94,255,0.28))]",
        variant === "secondary" &&
          "border-[color:var(--button-secondary-border,rgba(226,232,240,0.8))] bg-[color:var(--button-secondary-bg,rgba(255,255,255,0.82))] text-[color:var(--button-secondary-text,#1e293b)] hover:border-[color:var(--button-secondary-border-hover,#cbd5e1)] hover:bg-[color:var(--button-secondary-hover,#ffffff)]",
        variant === "ghost" &&
          "border-transparent bg-transparent text-[color:var(--button-ghost-text,#475569)] shadow-none hover:bg-[color:var(--button-ghost-hover,rgba(241,245,249,0.8))] hover:text-[color:var(--button-ghost-text-hover,#0f172a)]",
        variant === "danger" && "border-red-600 bg-red-600 text-white shadow-[0_10px_22px_rgba(220,38,38,0.18)] hover:bg-red-700",
        size === "sm" && "min-h-9 px-3",
        size === "md" && "h-10 px-4",
        size === "icon" && "h-10 w-10",
        className,
      )}
      {...props}
    >
      {children}
    </button>
  );
}
