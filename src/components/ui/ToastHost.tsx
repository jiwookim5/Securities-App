"use client";

import { AlertTriangle, CheckCircle2, Info, X } from "lucide-react";
import { useEffect } from "react";
import { Button } from "@/components/ui/Button";
import { appThemes } from "@/features/dashboard/viewConfig";
import { cn } from "@/lib/cn";
import { useDemoStore } from "@/lib/demoStore";

export function ToastHost() {
  const { state, dispatch } = useDemoStore();
  const theme = appThemes[state.dynamicUI.themeId];
  const dark = Boolean(theme.isDark);

  useEffect(() => {
    if (!state.toast) return;
    const timer = window.setTimeout(() => dispatch({ type: "CLEAR_TOAST" }), 3200);
    return () => window.clearTimeout(timer);
  }, [dispatch, state.toast]);

  if (!state.toast) return null;

  const variant = state.toast.variant ?? "info";
  const Icon = variant === "success" ? CheckCircle2 : variant === "error" || variant === "warning" ? AlertTriangle : Info;

  return (
    <div className="fixed inset-x-3 bottom-[calc(1rem+env(safe-area-inset-bottom))] z-50 mx-auto max-w-[520px] motion-safe:animate-[feedbackSlide_220ms_cubic-bezier(0.22,1,0.36,1)]">
      <div
        className={cn(
          "rounded-[1.15rem] border p-3.5 shadow-[0_20px_50px_rgba(15,23,42,0.22)] backdrop-blur-xl",
          dark ? "border-slate-700/90 bg-[#0d1828]/96 text-slate-100" : "border-white/90 bg-white/96 text-slate-950",
          variant === "success" && (dark ? "ring-1 ring-emerald-300/20" : "ring-1 ring-emerald-200"),
          variant === "error" && (dark ? "ring-1 ring-red-300/25" : "ring-1 ring-red-200"),
          variant === "warning" && (dark ? "ring-1 ring-amber-300/25" : "ring-1 ring-amber-200"),
        )}
      >
        <div className="flex items-start gap-3">
          <span className={cn("flex h-8 w-8 shrink-0 items-center justify-center rounded-[0.85rem]", theme.mutedClassName)}>
            <Icon className="h-4 w-4" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-black tracking-[0]">{state.toast.title}</p>
            {state.toast.description ? (
              <p className={cn("mt-1 text-xs font-semibold leading-5", dark ? "text-slate-400" : "text-slate-500")}>
                {state.toast.description}
              </p>
            ) : null}
          </div>
          <Button
            size="icon"
            variant="ghost"
            className={cn("h-8 w-8 shrink-0", dark && "text-slate-300 hover:bg-slate-800 hover:text-white")}
            aria-label="알림 닫기"
            onClick={() => dispatch({ type: "CLEAR_TOAST" })}
          >
            <X className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </div>
  );
}
