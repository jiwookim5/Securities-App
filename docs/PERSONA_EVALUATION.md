# Persona Evaluation

## Definition

A persona is a representative test user profile. In this demo it is not real user data; it is a fixture used to verify that routing, UI actions, and frontend reflection stay stable across different investment-risk and skill-level combinations.

## Current Profile Axes

- investment risk: `SAFE | BALANCED | AGGRESSIVE`
- skill level: `BEGINNER | INTERMEDIATE | EXPERT`
- information density preference: `LOW | MEDIUM | HIGH`
- accessibility preference: normal or large/high-contrast leaning

The app's base UI mode is derived from investment risk and skill level. Density can be overridden globally or per tab.

## Current Evaluation Gate

The active Playwright gate is:

```txt
10 profiles * 30 feature turns = 300 turns
```

Each turn checks two layers:

- AI model layer: `source`, trace, action type, payload, clarification/fallback behavior
- Frontend layer: localStorage state and visible DOM reflection

## Covered Persona Mix

The 10-profile browser fixture covers:

- safe beginner
- safe intermediate
- safe expert
- balanced beginner
- balanced intermediate
- balanced expert
- aggressive beginner
- aggressive intermediate
- aggressive expert
- high-contrast safe beginner

## Covered Features

- stock detail modal
- buy/sell trade ticket
- comparison modal
- risk modal
- market ranking modal
- asset summary tab
- portfolio tab
- recommendation tab
- watchlist tab
- market tab
- watchlist add/remove
- recommendation refresh/exclusion
- global beginner/expert mode
- global safe/aggressive mode
- component-scoped density
- component-scoped skill mode
- dark, green, and ivory themes
- large and normal font size
- recommendation buy shortcut
- action-like multi-intent clarification
- unsupported fallback

## Success Criteria

- `npm.cmd run test:playwright:ui-feedback` passes `300/300`.
- No turn passes by JSON inspection alone; UI state or DOM must reflect the action.
- Multi-intent action requests must return `actions: []`.
- Unsupported requests must not mutate UI state.
