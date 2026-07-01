# UI Scope Policy

## Allowed Scopes

AI-driven UI edits are intentionally narrow.

1. Global app scope
   - `APPLY_VIEW_MODE` with scope `GLOBAL`
   - `SET_APP_THEME`
   - `SET_APP_FONT_SCALE`

2. Tab component scope
   - `APPLY_VIEW_MODE` with one of:
     - `ASSET_SUMMARY`
     - `PORTFOLIO`
     - `RECOMMENDATIONS`
     - `WATCHLIST`
     - `MARKET`

3. Navigation scope
   - `SET_ACTIVE_TAB` for one known tab

## Not Allowed

- Arbitrary React, HTML, CSS, or Tailwind generation
- Freeform section creation
- AI-controlled tab order changes
- Detailed popup-internal layout edits
- Direct virtual trade execution
- Multiple action-like operations in one turn

## Examples

- `전체를 초보자 화면으로 바꿔줘` -> global view mode
- `시장은 정보를 조금만 보여줘` -> market tab density
- `포트폴리오는 전문가처럼 보여줘` -> portfolio tab skill mode
- `배경을 어둡게 해줘` -> global theme
- `글자를 크게 해줘` -> global font size
- `포트폴리오 보여줘` -> active tab
- `포트폴리오 보여주고 글자도 크게 해줘` -> clarify with `actions: []`
- `뉴스를 위로 올려줘` -> unsupported or clarify, because popup-internal editing is outside the current scope

## User-Facing Guidance

When the user asks to change the screen in a vague way, the assistant should offer the supported choices:

- 보기 모드 변경
- 정보량 조절
- 글자 크기 조절
- 배경 테마 변경
- 특정 탭으로 이동

This keeps dynamic UI useful without making the product feel like a design tool.
