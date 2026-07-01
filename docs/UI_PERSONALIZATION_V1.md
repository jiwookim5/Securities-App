# Dynamic UI v1 Slice

## Scope

The implemented v1 slice is a constrained dynamic UI system. The AI does not create React, HTML, CSS, Tailwind classes, or arbitrary layout code. It selects whitelisted UI actions, and the frontend reducer applies those actions to known tabs and components.

## Base UI Model

The default screen is determined from two profile axes:

- investment risk mode: `SAFE | BALANCED | AGGRESSIVE`
- skill mode: `BEGINNER | INTERMEDIATE | EXPERT`

These create 9 base UI modes. Each mode also carries an information density:

- `LOW`
- `MEDIUM`
- `HIGH`

The three axes have separate responsibilities:

- Investment risk mode decides what comes first: defense for `SAFE`, balance for `BALANCED`, opportunity for `AGGRESSIVE`.
- Skill mode decides component difficulty: `BEGINNER` is explanation-first, `INTERMEDIATE` is comparison-first, and `EXPERT` is analysis-first.
- Information density decides how far the chosen difficulty is expanded.

Skill mode is not only a copy-length setting. It changes the component grammar:

| Skill mode | UX principle | Component pattern |
| --- | --- | --- |
| `BEGINNER` | Make judgment easy and prevent mistakes. | Large numbers, simple status badges, one easy reason, one warning, one next action. |
| `INTERMEDIATE` | Help comparison and evidence review. | 2-3 core metrics, pros/risks, comparison cards, alternative context. |
| `EXPERT` | Provide dense decision material for fast analysis. | Factor metrics, scenarios, counterarguments, exposure diagnostics, compact data blocks. |

Density is applied inside each skill mode:

- Beginner + high density means more easy explanations, not expert terminology.
- Intermediate + high density means more comparisons and evidence.
- Expert + high density means more factor data, diagnostics, and scenario material.

The five editable app tabs are:

- `ASSET_SUMMARY`
- `PORTFOLIO`
- `RECOMMENDATIONS`
- `WATCHLIST`
- `MARKET`

The rendered tab labels are:

- 자산 현황
- 포트폴리오
- 추천
- 관심
- 시장

## User-Editable Controls

Users can ask the AI to change only these categories:

1. View mode
   - Global scope: apply risk/skill/density to the whole app.
   - Component scope: apply risk/skill/density to one tab.

2. Information density
   - `LOW | MEDIUM | HIGH`
   - Can be global or component-scoped.

3. App theme
   - Global only.
   - `CALM_BLUE | SOFT_GREEN | WARM_IVORY | FOCUS_DARK`

4. Font size
   - Global only.
   - `NORMAL | LARGE`

5. Tab navigation
   - The AI can activate one known tab.
   - Tab order is fixed and not AI-reordered.

## UI Actions

Current dynamic UI actions:

```ts
{ type: "SET_ACTIVE_TAB"; payload: { tab: AppTabId } }
{ type: "APPLY_VIEW_MODE"; payload: { scope: "GLOBAL" | AppTabId; mode: Partial<ViewMode> } }
{ type: "SET_APP_THEME"; payload: { themeId: AppThemeId } }
{ type: "SET_APP_FONT_SCALE"; payload: { fontScale: "NORMAL" | "LARGE" } }
```

Legacy safe actions such as `APPLY_UI_PERSONALIZATION` remain in the type system for compatibility, but the current UX contract uses the four actions above for dynamic UI.

## Frontend State

```ts
type ViewMode = {
  riskMode: "SAFE" | "BALANCED" | "AGGRESSIVE";
  skillMode: "BEGINNER" | "INTERMEDIATE" | "EXPERT";
  density: "LOW" | "MEDIUM" | "HIGH";
};

type DynamicUIState = {
  globalMode: ViewMode;
  componentModes: Partial<Record<AppTabId, Partial<ViewMode>>>;
  themeId: "CALM_BLUE" | "SOFT_GREEN" | "WARM_IVORY" | "FOCUS_DARK";
  fontScale: "NORMAL" | "LARGE";
};
```

`resolveTabMode(dynamicUI, activeTab)` merges the global mode with any active tab override. The top app bar shows both values so the user can understand whether the current screen is global-default or component-overridden.

## LangGraph Workers

Current graph workers added for dynamic UI:

- `navigation_worker`
- `view_mode_worker`
- `theme_worker`
- `font_worker`

The router decides the exact worker and the worker emits one whitelisted action. For action-like multi-intent requests, the graph asks a clarification question and returns no action.

## Examples

- `포트폴리오 보여줘` -> `SET_ACTIVE_TAB`, tab `PORTFOLIO`
- `전체를 초보자 화면으로 바꿔줘` -> `APPLY_VIEW_MODE`, scope `GLOBAL`, skill `BEGINNER`
- `포트폴리오는 전문가처럼 보여줘` -> `APPLY_VIEW_MODE`, scope `PORTFOLIO`, skill `EXPERT`
- `추천 탭은 정보를 자세히 보여줘` -> `APPLY_VIEW_MODE`, scope `RECOMMENDATIONS`, density `HIGH`
- `배경을 어둡게 해줘` -> `SET_APP_THEME`, theme `FOCUS_DARK`
- `글자를 크게 해줘` -> `SET_APP_FONT_SCALE`, fontScale `LARGE`

## Verification

Current acceptance target:

- frontend lint/typecheck/build pass
- backend pytest pass
- `npm.cmd run test:playwright:ui-feedback` passes `300/300`
- each Playwright turn validates both AI route/action/payload and actual frontend reflection
