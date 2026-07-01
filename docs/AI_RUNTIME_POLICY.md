# AI Runtime Policy

## Current Runtime Addendum

This section reflects the current v0/v1-stabilization implementation.

### Allowed Runtime Actions

The AI may return only whitelisted actions. The current action set includes:

- `SET_ACTIVE_TAB`
- `APPLY_VIEW_MODE`
- `SET_APP_THEME`
- `SET_APP_FONT_SCALE`
- `OPEN_STOCK_DETAIL`
- `OPEN_TRADE_TICKET`
- `OPEN_COMPARISON_PANEL`
- `OPEN_RISK_PANEL`
- `SHOW_MARKET_RANKING`
- `SHOW_PORTFOLIO`
- `SHOW_WATCHLIST`
- `ADD_TO_WATCHLIST`
- `REMOVE_FROM_WATCHLIST`
- `UPDATE_RECOMMENDATIONS`
- `SHOW_TOAST`

The reducer still contains a few legacy action handlers for local compatibility, but the AI runtime should not emit them for current UX flows. Arbitrary React, HTML, Tailwind classes, CSS, executable JavaScript, and trade-confirmation actions are forbidden.

### Dynamic UI Workers

LangGraph now routes safe screen edits to dedicated workers:

- `navigation_worker`: activates one known app tab.
- `view_mode_worker`: applies risk mode, skill mode, or density globally or to one app tab.
- `theme_worker`: applies one global theme token.
- `font_worker`: applies the global font-size token.
- `clarify_worker`: asks a clarifying question and returns `actions: []`.
- `fallback_worker`: answers without UI action for unsupported requests.

### Dynamic UI Boundary

The implemented screen model is fixed-tab and mobile-style:

- 자산 현황
- 포트폴리오
- 추천
- 관심
- 시장

The AI can change the active tab, global/component view mode, global theme, and global font size. It cannot reorder the tab bar, create new sections, edit arbitrary popup internals, or emit raw style classes.

### Clarification Rules

Action-like multi-intent messages must clarify and return no UI actions. Ambiguous surface edits also clarify.
Clear personalization and UI scope-resolution requests use the deterministic guard directly to avoid Gemini latency on already-whitelisted UI edits.

Examples:

- `종목 상세 보여주고 5주 매수창도 열어줘` -> clarify, `actions: []`
- `포트폴리오 보여주고 글자도 크게 해줘` -> clarify, `actions: []`
- `포트폴리오는 전문가처럼 보여줘` -> component-scoped view mode
- `배경을 어둡게 해줘` -> global theme
- `글자를 크게 해줘` -> global font size

### Current Stabilization Target

- Playwright UI feedback: `10 profiles * 30 turns = 300/300`
- frontend lint/typecheck/build: pass
- backend pytest: pass
- deployment smoke: Cloud Run health + Vercel public alias HTTP 200

## Core Principle

AI는 화면을 직접 만들지 않는다. AI는 허용된 UI action을 선택하고, React 앱은 그 action을 검증 가능한 방식으로 적용한다.

## Action Boundary

허용 action:

- `SET_ACTIVE_TAB`
- `APPLY_VIEW_MODE`
- `SET_APP_THEME`
- `SET_APP_FONT_SCALE`
- `OPEN_STOCK_DETAIL`
- `OPEN_TRADE_TICKET`
- `OPEN_COMPARISON_PANEL`
- `OPEN_RISK_PANEL`
- `SHOW_MARKET_RANKING`
- `SHOW_PORTFOLIO`
- `SHOW_WATCHLIST`
- `ADD_TO_WATCHLIST`
- `REMOVE_FROM_WATCHLIST`
- `UPDATE_RECOMMENDATIONS`
- `SHOW_TOAST`

금지 action:

- `CONFIRM_VIRTUAL_TRADE`
- 실제 주문 API 호출
- 계좌/현금/보유 수량의 직접 수정
- 임의 스타일 적용
- 임의 컴포넌트 생성
- 인증/환경 변수/시스템 설정 변경

## Router Strategy

LangGraph router는 다음 순서로 동작한다.

1. deterministic guard가 action성 다중의도를 먼저 감지한다.
2. 다중의도면 `clarify_worker`로 이동한다.
3. 단일의도면 Gemini Flash structured output이 route와 action fields를 추출한다.
4. Gemini 결과가 데모 계약과 충돌하면 deterministic router로 보정한다.
5. worker가 whitelist된 `UIAction[]`을 만든다.
6. finalize node가 `latestContext`를 만든다.

## Clarification Policy

재질문이 필요한 경우:

- action성 다중의도
- 매수/매도 의도는 있으나 종목이 없음
- 리스크 확인 의도는 있으나 종목/최근 컨텍스트가 없음
- 비교 의도는 있으나 비교 가능한 종목이 부족함
- 관심 종목 조작 의도는 있으나 조작 대상이 애매함

다중의도 재질문은 반드시 `actions: []`이다.

## Fallback Message

지원 범위 밖 요청의 기본 응답:

```txt
지금 데모에서는 종목 상세, 가상 주문창, 추천 다시, 시장 랭킹, 관심 종목, 화면 전환을 도와줄 수 있어요.
```

## Gemini Failure Policy

Gemini 호출 실패, schema 검증 실패, route 충돌이 발생해도 데모는 멈추지 않는다.
Gemini가 같은 route 안에서 잘못된 demo entity를 반환해도 deterministic fallback이 알고 있는 symbol, ranking type, trade side, quantity, watchlist action을 우선한다.

처리:

- deterministic router의 결과를 사용한다.
- trace에 `gemini_error` 또는 `gemini_repaired`를 남긴다.
- 사용자에게 내부 오류를 길게 노출하지 않는다.

## Trace Policy

응답은 trace를 포함한다.

예:

```txt
router:gemini:trade keyword:trade_worker
worker:trade:005930:BUY
finalize
```

trace는 개발/QA 확인용이며, API key나 민감정보를 포함하면 안 된다.

## Trading Safety

AI는 주문창만 열 수 있다.

허용:

- `OPEN_TRADE_TICKET`
- 종목, 매수/매도 방향, 수량 제안

금지:

- `CONFIRM_VIRTUAL_TRADE`
- 체결 버튼 자동 클릭
- 현금/보유 수량 직접 수정

최종 체결은 사용자가 `가상 체결` 버튼을 직접 클릭해야 한다.
