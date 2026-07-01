"use client";

import { LayoutGrid, Palette, Route, X } from "lucide-react";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/Button";
import { appThemes } from "@/features/dashboard/viewConfig";
import { cn } from "@/lib/cn";
import { useDemoStore } from "@/lib/demoStore";

const storageKey = "ai-trading-demo-tutorial-v1";

const tutorialItems = [
  {
    title: "9가지 기본 화면",
    body: "안정형, 균형형, 공격형 투자성향과 초보자, 중급자, 전문가 숙련도를 조합해 시작 화면을 잡습니다.",
    icon: LayoutGrid,
  },
  {
    title: "테마 변경",
    body: "Calm Blue, Soft Green, Warm Ivory, Focus Dark 중 하나로 전체 분위기만 바꿉니다.",
    icon: Palette,
  },
  {
    title: "작업 예시",
    body: "예: 삼성전자 매수 창 열어줘. 시장 채권 탭 보여줘. 추천을 전문가 모드로 바꿔줘.",
    icon: Route,
  },
];

export function TutorialOverlay() {
  const { state } = useDemoStore();
  const theme = appThemes[state.dynamicUI.themeId];
  const dark = Boolean(theme.isDark);
  const [isReady, setIsReady] = useState(false);
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const frame = window.requestAnimationFrame(() => {
      const dismissed = window.localStorage.getItem(storageKey) === "dismissed";
      setIsVisible(!dismissed);
      setIsReady(true);
    });
    return () => window.cancelAnimationFrame(frame);
  }, []);

  function dismiss(persist: boolean) {
    if (persist) window.localStorage.setItem(storageKey, "dismissed");
    setIsVisible(false);
  }

  if (!isReady || !isVisible) return null;

  return (
    <div
      data-testid="tutorial-overlay"
      className="fixed inset-0 z-50 flex items-end bg-slate-950/42 p-3 backdrop-blur-[2px] sm:items-center sm:justify-center sm:p-6 motion-safe:animate-[modalOverlayFade_160ms_ease-out]"
    >
      <section
        className={cn(
          "w-full overflow-hidden rounded-[1.45rem] border shadow-[0_28px_80px_rgba(15,23,42,0.32)] sm:max-w-[620px] motion-safe:animate-[modalSheetUp_240ms_cubic-bezier(0.22,1,0.36,1)]",
          dark ? "border-slate-700 bg-[#0d1828] text-slate-100" : "border-white/88 bg-white text-slate-950",
        )}
        role="dialog"
        aria-modal="true"
        aria-labelledby="tutorial-title"
      >
        <header className={cn("border-b p-4", dark ? "border-slate-800" : "border-slate-100")}>
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className={cn("text-[11px] font-black", dark ? "text-cyan-300" : "text-blue-600")}>처음 시작하기</p>
              <h2 id="tutorial-title" className="mt-1 text-xl font-black tracking-[0]">
                AI로 화면을 바꾸는 기준
              </h2>
              <p className={cn("mt-1 max-w-[48ch] text-sm font-semibold leading-6", dark ? "text-slate-400" : "text-slate-500")}>
                복잡한 설정 화면 대신, 필요한 순간에 AI에게 요청하고 결과를 바로 확인하는 흐름입니다.
              </p>
            </div>
            <Button
              size="icon"
              variant="ghost"
              className={cn(dark && "text-slate-300 hover:bg-slate-800 hover:text-white")}
              aria-label="튜토리얼 닫기"
              onClick={() => dismiss(false)}
            >
              <X className="h-4 w-4" />
            </Button>
          </div>
        </header>

        <div className="grid gap-2.5 p-3.5">
          {tutorialItems.map((item) => {
            const Icon = item.icon;
            return (
              <article
                key={item.title}
                className={cn(
                  "grid grid-cols-[2.5rem_1fr] gap-3 rounded-[1rem] p-3",
                  dark ? "bg-slate-900/70" : "bg-slate-50",
                )}
              >
                <span className={cn("flex h-10 w-10 items-center justify-center rounded-[0.9rem]", theme.mutedClassName)}>
                  <Icon className="h-4.5 w-4.5" />
                </span>
                <div>
                  <h3 className="text-sm font-black">{item.title}</h3>
                  <p className={cn("mt-1 text-xs font-semibold leading-5", dark ? "text-slate-400" : "text-slate-500")}>
                    {item.body}
                  </p>
                </div>
              </article>
            );
          })}
        </div>

        <footer className={cn("flex gap-2 border-t p-3.5", dark ? "border-slate-800" : "border-slate-100")}>
          <Button className="flex-1" variant="ghost" onClick={() => dismiss(false)}>
            나중에 보기
          </Button>
          <Button className="flex-1" variant="primary" onClick={() => dismiss(true)}>
            시작하기
          </Button>
        </footer>
      </section>
    </div>
  );
}
