"use client";

import { X } from "lucide-react";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/Button";
import { appThemes } from "@/features/dashboard/viewConfig";
import { cn } from "@/lib/cn";
import { useDemoStore } from "@/lib/demoStore";

export function ModalFrame({
  title,
  description,
  children,
  width = "max-w-3xl",
  testId = "active-modal",
}: {
  title: string;
  description?: string;
  children: ReactNode;
  width?: string;
  testId?: string;
}) {
  const { state, dispatch } = useDemoStore();
  const theme = appThemes[state.dynamicUI.themeId];
  const dark = Boolean(theme.isDark);

  return (
    <div
      data-testid={`${testId}-overlay`}
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/45 p-0 backdrop-blur-[2px] sm:items-center sm:p-6 motion-safe:animate-[modalOverlayFade_160ms_ease-out]"
    >
      <section
        data-testid={testId}
        className={cn(
          `max-h-[92dvh] w-full ${width} overflow-hidden rounded-t-[1.45rem] border shadow-[0_30px_86px_rgba(15,23,42,0.32)] sm:max-h-[88vh] sm:rounded-[1.45rem] motion-safe:animate-[modalSheetUp_240ms_cubic-bezier(0.22,1,0.36,1)]`,
          dark ? "border-slate-700/90 bg-[#0d1828] text-slate-100" : "border-white/90 bg-white text-slate-950",
        )}
        role="dialog"
        aria-modal="true"
      >
        <header
          className={cn(
            "border-b px-4 pb-4 pt-3.5 sm:px-5 sm:py-5",
            dark ? "border-slate-800 bg-[#07111f]/78" : "border-slate-100 bg-[linear-gradient(145deg,#ffffff_0%,#f8fafc_100%)]",
          )}
        >
          <div
            aria-hidden="true"
            className={cn("mx-auto mb-3 h-1 w-11 rounded-full sm:hidden", dark ? "bg-slate-700" : "bg-slate-300")}
          />
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0">
              <h2 className="mt-1 text-lg font-black tracking-[0]">{title}</h2>
              {description ? (
                <p className={cn("mt-1 max-w-[58ch] text-sm font-semibold leading-6", dark ? "text-slate-400" : "text-slate-500")}>
                  {description}
                </p>
              ) : null}
            </div>
            <Button
              size="icon"
              variant="ghost"
              className={cn("h-9 w-9 shrink-0", dark && "text-slate-300 hover:bg-slate-800 hover:text-white")}
              aria-label="팝업 닫기"
              onClick={() => dispatch({ type: "CLOSE_MODAL" })}
            >
              <X className="h-4 w-4" />
            </Button>
          </div>
        </header>
        <div className={cn("max-h-[calc(92dvh-104px)] overflow-auto p-3.5 sm:max-h-[calc(88vh-104px)] sm:p-5", dark && "bg-slate-950/20")}>
          {children}
        </div>
      </section>
    </div>
  );
}
