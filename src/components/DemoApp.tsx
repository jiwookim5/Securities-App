"use client";

import { DashboardShell } from "@/components/layout/DashboardShell";
import { RightChatPanel } from "@/components/layout/RightChatPanel";
import { TopBar } from "@/components/layout/TopBar";
import { ModalHost } from "@/components/modals/ModalHost";
import { ChangeFeedbackBar } from "@/components/ui/ChangeFeedbackBar";
import { ToastHost } from "@/components/ui/ToastHost";
import { TutorialOverlay } from "@/components/ui/TutorialOverlay";
import { appThemes } from "@/features/dashboard/viewConfig";
import { DemoProvider, useDemoStore } from "@/lib/demoStore";
import { cn } from "@/lib/cn";
import type { CSSProperties } from "react";

export function DemoApp() {
  return (
    <DemoProvider>
      <AppFrame />
    </DemoProvider>
  );
}

function AppFrame() {
  const { state } = useDemoStore();
  const theme = appThemes[state.dynamicUI.themeId];
  const buttonVars = buttonThemeVars(state.dynamicUI.themeId, Boolean(theme.isDark));

  return (
    <div
      className={cn(
        "relative isolate min-h-dvh overflow-x-hidden antialiased selection:bg-sky-300/30",
        theme.className,
        state.dynamicUI.fontScale === "LARGE" ? "text-base" : "text-[15px]",
      )}
      style={buttonVars}
    >
      <a href="#dashboard-main-content" className="skip-link">
        본문으로 이동
      </a>
      <div
        aria-hidden="true"
        className={cn(
          "pointer-events-none fixed inset-0 z-0",
          theme.backdropClassName,
        )}
      />
      <div
        aria-hidden="true"
        className={cn("micro-noise pointer-events-none fixed inset-0 z-0 opacity-[0.55]", theme.isDark && "opacity-[0.18] invert")}
      />
      <div className="relative z-10">
        <TopBar />
        <DashboardShell />
        <RightChatPanel />
        <ModalHost />
        <ChangeFeedbackBar />
        <ToastHost />
        <TutorialOverlay />
      </div>
    </div>
  );
}

function buttonThemeVars(themeId: keyof typeof appThemes, dark: boolean): CSSProperties {
  const accents: Record<keyof typeof appThemes, { bg: string; hover: string; text: string; shadow: string; shadowHover: string }> = {
    CALM_BLUE: {
      bg: "#245bff",
      hover: "#1748d6",
      text: "#ffffff",
      shadow: "0 10px 22px rgba(36, 91, 255, 0.22)",
      shadowHover: "0 12px 28px rgba(36, 91, 255, 0.28)",
    },
    SOFT_GREEN: {
      bg: "#08785d",
      hover: "#066349",
      text: "#ffffff",
      shadow: "0 10px 22px rgba(8, 120, 93, 0.20)",
      shadowHover: "0 12px 28px rgba(8, 120, 93, 0.26)",
    },
    WARM_IVORY: {
      bg: "#7a5730",
      hover: "#644424",
      text: "#ffffff",
      shadow: "0 10px 22px rgba(122, 87, 48, 0.18)",
      shadowHover: "0 12px 28px rgba(122, 87, 48, 0.24)",
    },
    FOCUS_DARK: {
      bg: "#67e8f9",
      hover: "#22d3ee",
      text: "#06111d",
      shadow: "0 10px 22px rgba(103, 232, 249, 0.18)",
      shadowHover: "0 12px 28px rgba(103, 232, 249, 0.24)",
    },
  };
  const accent = accents[themeId];

  return {
    "--button-primary-bg": accent.bg,
    "--button-primary-hover": accent.hover,
    "--button-primary-text": accent.text,
    "--button-primary-shadow": accent.shadow,
    "--button-primary-shadow-hover": accent.shadowHover,
    "--button-secondary-bg": dark ? "rgba(15, 23, 42, 0.76)" : "rgba(255, 255, 255, 0.84)",
    "--button-secondary-hover": dark ? "rgba(30, 41, 59, 0.92)" : "#ffffff",
    "--button-secondary-border": dark ? "rgba(51, 65, 85, 0.92)" : "rgba(226, 232, 240, 0.82)",
    "--button-secondary-border-hover": dark ? "rgba(71, 85, 105, 0.96)" : "#cbd5e1",
    "--button-secondary-text": dark ? "#e2e8f0" : "#1e293b",
    "--button-ghost-text": dark ? "#cbd5e1" : "#475569",
    "--button-ghost-text-hover": dark ? "#ffffff" : "#0f172a",
    "--button-ghost-hover": dark ? "rgba(30, 41, 59, 0.76)" : "rgba(241, 245, 249, 0.82)",
    "--app-accent-bg": accent.bg,
    "--app-accent-hover": accent.hover,
    "--app-accent-text": accent.text,
    "--app-accent-soft": dark ? "rgba(103, 232, 249, 0.15)" : colorMix(accent.bg, "0.10"),
    "--app-accent-strong": dark ? accent.bg : accent.hover,
  } as CSSProperties;
}

function colorMix(color: string, alpha: string) {
  return `color-mix(in oklab, ${color} ${Number.parseFloat(alpha) * 100}%, white)`;
}
