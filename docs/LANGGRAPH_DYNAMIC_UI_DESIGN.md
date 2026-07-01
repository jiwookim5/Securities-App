# LangGraph + Dynamic UI Design

## Principle

The AI never generates React, HTML, CSS, Tailwind classes, or executable UI code. It returns a small set of whitelisted `UIAction[]`, and the Next.js reducer applies those actions to known state fields.

## Runtime Shape

```mermaid
flowchart TD
  U["User message"] --> N["Next.js chat widget"]
  N --> P["/api/ai/chat"]
  P --> F["FastAPI /chat"]
  F --> R["LangGraph router"]
  R --> M{"Single action intent?"}
  M -- "No" --> C["clarify_worker"]
  M -- "Unsupported" --> FB["fallback_worker"]
  M -- "Navigation" --> NW["navigation_worker"]
  M -- "View mode" --> VW["view_mode_worker"]
  M -- "Theme" --> TW["theme_worker"]
  M -- "Font" --> FW["font_worker"]
  M -- "Domain action" --> DW["domain worker"]
  C --> Z["finalize"]
  FB --> Z
  NW --> Z
  VW --> Z
  TW --> Z
  FW --> Z
  DW --> Z
  Z --> A["AIChatResponse"]
  A --> RED["Frontend reducer"]
  RED --> UI["Visible UI reflection"]
```

## Fixed App Tabs

The current screen is a mobile-style, single-column dashboard with fixed tabs:

- `ASSET_SUMMARY`: 자산 현황
- `PORTFOLIO`: 포트폴리오
- `RECOMMENDATIONS`: 추천
- `WATCHLIST`: 관심
- `MARKET`: 시장

Tab order is not AI-editable. The user can decide what to view first by activating a tab.

## View Mode Model

The base UI mode is determined by:

- investment risk: `SAFE | BALANCED | AGGRESSIVE`
- skill level: `BEGINNER | INTERMEDIATE | EXPERT`
- information density: `LOW | MEDIUM | HIGH`

Investment risk and skill level define the 9 profile-based base modes. Density can be adjusted globally or per tab.

## Dynamic UI Actions

```ts
{ type: "SET_ACTIVE_TAB"; payload: { tab: AppTabId } }
{ type: "APPLY_VIEW_MODE"; payload: { scope: "GLOBAL" | AppTabId; mode: Partial<ViewMode> } }
{ type: "SET_APP_THEME"; payload: { themeId: AppThemeId } }
{ type: "SET_APP_FONT_SCALE"; payload: { fontScale: "NORMAL" | "LARGE" } }
```

Theme is global only:

- `CALM_BLUE`
- `SOFT_GREEN`
- `WARM_IVORY`
- `FOCUS_DARK`

Font size is global only:

- `NORMAL`
- `LARGE`

## Workers

- `navigation_worker`: emits one `SET_ACTIVE_TAB`.
- `view_mode_worker`: emits one `APPLY_VIEW_MODE`.
- `theme_worker`: emits one `SET_APP_THEME`.
- `font_worker`: emits one `SET_APP_FONT_SCALE`.
- Domain workers handle stock detail, trade ticket, comparison, risk, market ranking, watchlist mutation, portfolio tab, and recommendation refresh.
- `clarify_worker` returns a question and no action for action-like multi-intent turns.
- `fallback_worker` returns capability guidance and no action.

## Multi-Intent Rule

For action-like requests, only one action can be executed per user turn.

Example:

```txt
포트폴리오 보여주고 글자도 크게 해줘
```

Result:

```ts
actions: []
```

The response asks the user to choose one operation.

## Verification Contract

The primary browser gate is:

```txt
10 profiles * 30 feature turns = 300 turns
```

Each turn validates:

- AI response source is `langgraph`.
- AI trace reaches `finalize`.
- AI action type and payload match the scenario.
- Frontend local state reflects the returned action.
- Visible DOM reflects the state when a UI surface should change.

This is the required feedback loop: the test checks both the AI model side and whether the frontend applied the AI-returned value as intended.
