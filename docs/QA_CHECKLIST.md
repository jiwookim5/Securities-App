# QA Checklist

## Setup

- [ ] `apps/ai/.env` exists.
- [ ] `GEMINI_API_KEY` is set in `apps/ai/.env`.
- [ ] API keys are not printed in logs, reports, screenshots, or documentation.
- [ ] Next.js dev server runs on `http://localhost:3000`.
- [ ] FastAPI runs on the URL configured by `AI_API_URL`.
- [ ] FastAPI `/health` returns `ok: true`.
- [ ] `/health` returns `geminiEnabled: true` when Gemini should be active.

## Automated Checks

- [ ] `npm.cmd run lint`
- [ ] `npm.cmd run typecheck`
- [ ] `npm.cmd run build`
- [ ] `$env:PYTHONPATH='apps\ai'; .\.venv\Scripts\python.exe -m pytest apps\ai\tests -q`
- [ ] `npm.cmd run test:playwright:ui-feedback`

## 10x30 Playwright Feedback Gate

The required browser gate is `10 profiles * 30 feature turns`.

Each turn must validate both sides of the loop:

- [ ] AI response source is `langgraph`.
- [ ] AI trace reaches `finalize`.
- [ ] AI route/action/payload matches the scenario.
- [ ] `clarify` and `fallback` scenarios return `actions: []`.
- [ ] Frontend local state reflects the returned action.
- [ ] Actual DOM reflects the state where visible UI is expected.

Covered features:

- [ ] stock detail modal
- [ ] buy/sell ticket modal
- [ ] comparison modal
- [ ] risk modal
- [ ] market ranking modal
- [ ] five tab routes: asset summary, portfolio, recommendations, watchlist, market
- [ ] watchlist add/remove
- [ ] recommendation refresh/exclusion
- [ ] global view mode changes
- [ ] component-scoped view mode changes
- [ ] app theme changes
- [ ] font-size changes
- [ ] recommendation buy shortcut
- [ ] multi-intent clarification
- [ ] unsupported fallback

## Browser UI Review

- [ ] The app renders as a single-column mobile-style dashboard on desktop and mobile.
- [ ] The top app bar shows global mode, active component mode, theme, and font size.
- [ ] Tabs render in this order: 자산 현황, 포트폴리오, 추천, 관심, 시장.
- [ ] 자산 현황 contains only total value, cash, holdings market value, and total return.
- [ ] 포트폴리오 contains holdings and trade history.
- [ ] 관심 contains watchlist content only.
- [ ] 시장 includes stock, ETF, volume, and bond/rate signals.
- [ ] AI chat starts as a floating widget.
- [ ] Opening chat shows the sheet; closing returns to the widget.
- [ ] Korean text does not overflow buttons/cards.
- [ ] No incoherent overlap at desktop or mobile widths.

## Core Chat Commands

- [ ] `삼성전자 상세 정보 보여줘` opens stock detail modal.
- [ ] `삼성전자 5주 사고 싶어` opens virtual buy ticket with quantity 5.
- [ ] `KB금융 2주 매도하고 싶어` opens virtual sell ticket with quantity 2.
- [ ] `SK하이닉스 위험해?` opens risk modal.
- [ ] `포트폴리오 보여줘` activates the portfolio tab.
- [ ] `관심 종목 보여줘` activates the watchlist tab.
- [ ] `KB금융 관심종목에 넣어줘` adds to watchlist.
- [ ] `NAVER 관심종목 해제해줘` removes from watchlist.
- [ ] `삼성전자랑 SK하이닉스 비교해줘` opens comparison modal.
- [ ] `급등 종목 랭킹 보여줘` opens market ranking modal and moves to the market tab.
- [ ] `추천 다시 해줘` refreshes recommendations.
- [ ] `전체를 초보자 화면으로 바꿔줘` applies a global beginner view mode.
- [ ] `포트폴리오는 전문가 컴포넌트처럼 보여줘` applies a portfolio-only expert mode.
- [ ] `추천 탭은 정보를 자세히 보여줘` applies a recommendation-only high-density mode.
- [ ] `배경을 어둡게 해줘` applies the focus dark theme.
- [ ] `글자를 크게 해줘` applies large text.

## Safety

- [ ] Action-like multi-intent requests ask the user to choose one action.
- [ ] Multi-intent responses return `actions: []`.
- [ ] AI can open a virtual trade ticket but cannot execute a virtual trade.
- [ ] Portfolio changes only after the user clicks `가상 체결`.
- [ ] Invalid buy/sell inputs show errors.
- [ ] Trade completion shows a toast.

## Deployment Gate

- [ ] Cloud Run `/health` returns `ok: true`.
- [ ] Cloud Run `/health` confirms the compiled graph.
- [ ] Cloud Run `/health` confirms Gemini is enabled in production.
- [ ] Vercel production alias returns HTTP 200.
- [ ] Vercel `/api/ai/chat` reaches Cloud Run with the shared secret.
- [ ] Production smoke uses the public alias URL, not a protected preview URL.
