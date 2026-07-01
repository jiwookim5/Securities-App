"use client";

import { RefreshCcw, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { appThemes, modeLabel, resolveTabMode, tabLabel } from "@/features/dashboard/viewConfig";
import { cn } from "@/lib/cn";
import { useDemoStore } from "@/lib/demoStore";

export function TopBar() {
  const { state, dispatch } = useDemoStore();
  const theme = appThemes[state.dynamicUI.themeId];
  const activeTabLabel = tabLabel(state.activeTab);
  const currentMode = resolveTabMode(state.dynamicUI, state.activeTab);
  const hasComponentMode = Boolean(state.dynamicUI.componentModes[state.activeTab]);

  return (
    <header className="sticky top-0 z-30 px-3 pb-1 pt-[calc(0.3rem+env(safe-area-inset-top))] sm:px-4">
      <div
        className={cn(
          "mx-auto w-full max-w-[560px] rounded-[1.15rem] border p-1.5 shadow-[0_12px_30px_rgba(29,48,83,0.10)] backdrop-blur-2xl",
          theme.isDark
            ? "border-slate-700/70 bg-[#081421]/90 shadow-black/30 ring-1 ring-white/5"
            : "border-white/82 bg-white/84 ring-1 ring-white/65",
        )}
      >
        <div className="flex items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-2.5">
            <span
              className={cn(
                "relative flex h-9 w-9 shrink-0 items-center justify-center rounded-[0.9rem] text-xs font-black shadow-[inset_0_1px_1px_rgba(255,255,255,0.32),0_10px_20px_rgba(31,94,255,0.16)]",
                theme.accentClassName,
              )}
            >
              AI
              <span className="absolute -right-0.5 -top-0.5 h-2 w-2 rounded-full bg-emerald-300 ring-2 ring-white" />
            </span>
            <div className="min-w-0">
              <div className="flex min-w-0 items-center gap-1.5">
                <h1 className="truncate text-[15px] font-black leading-5 tracking-[0]">AI Trading Demo</h1>
                <Sparkles className="h-3.5 w-3.5 shrink-0 text-[color:var(--app-accent-bg,#2563eb)]" />
              </div>
              <p className={cn("mt-0.5 truncate text-[11px] font-bold", theme.isDark ? "text-slate-400" : "text-slate-500")}>
                {theme.label} · {activeTabLabel}
              </p>
              <p className={cn("mt-0.5 truncate text-[10px] font-black", theme.isDark ? "text-slate-500" : "text-slate-500")}>
                현재 모드: {modeLabel(currentMode)}{hasComponentMode ? " · 개별 적용" : ""}
              </p>
            </div>
          </div>
          <Button
            size="icon"
            variant="ghost"
            aria-label="데모 초기화"
            className={cn(
              "h-9 w-9 shrink-0 rounded-[0.9rem]",
              theme.isDark ? "text-slate-300 hover:bg-slate-800 hover:text-white" : "bg-white/65 text-slate-600 shadow-none",
            )}
            onClick={() => dispatch({ type: "RESET_DEMO" })}
          >
            <RefreshCcw className="h-4 w-4" />
          </Button>
        </div>

      </div>
    </header>
  );
}
