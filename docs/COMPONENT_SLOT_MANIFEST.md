# Component Manifest

## Purpose

This document lists the current UI surfaces that AI actions may target. The AI still does not create components or CSS. It selects known actions and known surface IDs.

## Main Tabs

The dashboard is a fixed-tab, single-column UI.

| Tab ID | Label | Current component | Editable by AI |
| --- | --- | --- | --- |
| `ASSET_SUMMARY` | 자산 현황 | `MyStatusPanel` | view mode only |
| `PORTFOLIO` | 포트폴리오 | `PortfolioTab` | view mode only |
| `RECOMMENDATIONS` | 추천 | `RecommendationList` | view mode only |
| `WATCHLIST` | 관심 | `WatchlistTab` | view mode only |
| `MARKET` | 시장 | `MarketSignalBoard` | view mode only |

Tab order is fixed and cannot be changed by AI.

## Global UI Controls

| Control | Values | Scope |
| --- | --- | --- |
| Risk mode | `SAFE`, `BALANCED`, `AGGRESSIVE` | global or tab |
| Skill mode | `BEGINNER`, `INTERMEDIATE`, `EXPERT` | global or tab |
| Information density | `LOW`, `MEDIUM`, `HIGH` | global or tab |
| Theme | `CALM_BLUE`, `SOFT_GREEN`, `WARM_IVORY`, `FOCUS_DARK` | global only |
| Font scale | `NORMAL`, `LARGE` | global only |

## Main Screen Content

### 자산 현황

Required content:

- 총 평가금액
- 현금
- 보유 평가금액
- 총 수익률

### 포트폴리오

Required content:

- holding list
- trade history
- virtual-trading notice

### 추천

Required content:

- 5 recommendations
- fit score and concise reason
- buy/detail/exclude actions
- excluded-symbol chips when applicable

### 관심

Required content:

- watchlist rows
- remove action
- empty state

### 시장

Required content:

- 급등
- 급락
- 거래량
- ETF
- 채권/금리

## Modal Surfaces

These remain domain actions, not dynamic UI editing targets:

- `StockDetailModal`
- `TradeTicketModal`
- `ComparisonModal`
- `RiskPanel`
- `MarketRankingModal`
- legacy `PortfolioModal`
- legacy `WatchlistModal`

The current dynamic UI scope does not support popup-internal slot editing.

## AI Action Mapping

- `SET_ACTIVE_TAB`: moves to one main tab.
- `APPLY_VIEW_MODE`: changes global or tab-specific view mode.
- `SET_APP_THEME`: changes global theme.
- `SET_APP_FONT_SCALE`: changes global font size.
- Domain actions open modals or mutate safe demo state.

## Excluded

- AI-generated `UIBlock`
- arbitrary component generation
- arbitrary style generation
- tab order editing
- popup-internal composition editing
