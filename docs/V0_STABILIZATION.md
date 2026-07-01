# v0 Stabilization Gate

## Current Stabilization Addendum

The current stabilization baseline has moved from v0-only routing to the first safe dynamic UI slices.

Implemented:

- FastAPI + LangGraph + Gemini Flash runtime
- fixed-tab, mobile-style dashboard
- dynamic UI actions: `SET_ACTIVE_TAB`, `APPLY_VIEW_MODE`, `SET_APP_THEME`, `SET_APP_FONT_SCALE`
- LangGraph workers: `navigation_worker`, `view_mode_worker`, `theme_worker`, `font_worker`
- deterministic fallback/repair around Gemini routing
- action-like multi-intent clarification with `actions: []`
- app theme and font token edits
- AI chat widget/sheet
- Playwright feedback target: `10 profiles * 30 turns = 300/300`

Not implemented:

- arbitrary UI/code generation
- freeform tab order changes
- detailed popup-internal UI editing
- direct AI trade execution

See `UI_PERSONALIZATION_V1.md` for the current dynamic UI contract.

## Purpose

v1로 넘어가기 전에 현재 데모가 어떤 기능을 지원하고, 어떤 행동을 금지하며, 어떤 테스트를 통과해야 하는지 고정한다.

v0의 목표는 실제 투자 서비스가 아니라, AI 채팅이 안전한 UI action을 통해 주식 데모 화면을 조작하는 경험을 안정적으로 보여주는 것이다.

## v0 Feature Contract

지원하는 기능:

- 프로필 기반 추천 종목 8개 표시
- 종목 상세 팝업 열기
- 가상 매수/매도 주문창 열기
- 사용자가 직접 `가상 체결` 버튼 클릭 시 포트폴리오 반영
- 포트폴리오 탭 열기
- 관심 탭 보기 및 관심 종목 추가/해제
- 종목 비교 팝업 열기
- 시장 랭킹 팝업 열기
- 리스크 팝업 열기
- 추천 종목 재계산 및 추천 제외
- 보기 모드, 테마, 글자 크기, 활성 탭 변경
- Gemini Flash + LangGraph router/worker 기반 AI action 생성
- Gemini 실패 또는 애매한 분류 시 deterministic router로 보정
- 액션성 다중의도는 실행하지 않고 재질문

지원하지 않는 기능:

- 실제 주문/실제 체결
- AI 자동 체결
- 실시간 시세
- 실제 계좌 연동
- 인증/회원가입
- DB 영구 저장
- AI의 임의 CSS 생성
- AI의 임의 React 컴포넌트 생성
- 여러 UI action을 한 번에 자동 실행
- 사용자가 확인하지 않은 고위험 상태 변경

## Runtime Contract

```mermaid
flowchart LR
  U["User"] --> C["Next.js Chat Widget"]
  C --> N["/api/ai/chat"]
  N --> F["FastAPI /chat"]
  F --> G["LangGraph router"]
  G --> W["Single worker or clarify worker"]
  W --> A["AIChatResponse"]
  A --> R["React reducer"]
  R --> UI["Whitelisted UI surfaces"]
```

백엔드 응답 계약:

```ts
type AIChatResponse = {
  message: string;
  actions: UIAction[];
  latestContext: AISessionContext;
  source: "langgraph" | "mock";
  trace: string[];
};
```

프론트 적용 계약:

- `actions`는 reducer가 순서대로 적용한다.
- `CONFIRM_VIRTUAL_TRADE`는 AI action에 포함될 수 없다.
- 다중의도 재질문은 `actions: []`로 응답한다.
- 모달은 한 번에 하나만 열린다.

## AI Safety Contract

AI가 할 수 있는 일:

- 사용자의 자연어를 의도로 분류
- 허용된 `UIAction` 생성
- 종목/수량/화면 모드 같은 slot 추출
- 종목 상세, 주문창, 랭킹, 포트폴리오, 관심 종목, 비교, 리스크 팝업 열기
- 추천 목록 재계산 요청
- 사용자가 한 번에 여러 액션을 요청하면 재질문

AI가 하면 안 되는 일:

- 주문 체결 실행
- 실제 투자 판단을 보장하는 표현
- 숨겨진 상태 변경
- 사용자에게 보이지 않는 위험 action 실행
- 임의 코드, 임의 HTML, 임의 CSS 생성
- API key 또는 환경 설정 노출

## Multi-Intent Policy

대화를 제외한 action성 요청이 한 문장에 여러 개 들어오면, 시스템은 실행하지 않고 재질문한다.

예:

```txt
삼성전자 상세 보여주고 5주 매수창도 열어줘
```

응답:

```txt
요청이 여러 작업으로 보여요. 한 번에 하나만 처리할게요.
이 중 하나만 골라 다시 말해주세요: 종목 상세 보기, 가상 주문창 열기.
```

결과:

```ts
actions: []
```

## Fallback Policy

| 상황 | 처리 |
| --- | --- |
| 의도는 명확하지만 필수 정보가 없음 | 재질문 |
| 최근 컨텍스트로 안전하게 보완 가능 | 최근 종목/추천 기반 처리 |
| 안전한 기본값이 있음 | 기본값 사용 |
| Gemini 분류와 deterministic router가 충돌 | deterministic router로 보정 |
| action성 다중의도 | 재질문, action 없음 |
| 지원 범위 밖 요청 | 지원 기능 안내 |

## v0 Acceptance Checks

자동 검증:

```powershell
npm.cmd run lint
npm.cmd run typecheck
npm.cmd run build
$env:PYTHONPATH='apps\ai'
.\.venv\Scripts\python.exe -m pytest apps\ai\tests -q
.\.venv\Scripts\python.exe apps\ai\scripts\run_evals.py --router-mode heuristic
.\.venv\Scripts\python.exe apps\ai\scripts\run_evals.py --router-mode gemini --one-per-profile
```

브라우저 검증:

- `http://localhost:3000` 접속
- 채팅 입력 가능
- 단일의도 입력 시 해당 팝업/프리셋 정상 적용
- 다중의도 입력 시 action 없이 재질문
- 가상 체결은 사용자가 버튼을 눌렀을 때만 반영
- 콘솔 에러 없음

## v1 Entry Criteria

다음 조건을 만족하면 v1 구현으로 넘어간다.

- v0 기능 계약이 문서화되어 있다.
- AI 안전 정책이 문서화되어 있다.
- 20개 페르소나 평가가 100% 통과한다.
- Gemini live smoke 평가가 통과한다.
- Next.js lint/typecheck/build가 통과한다.
- FastAPI `/health`가 `ok: true`를 반환한다.
- 다중의도는 action 없이 재질문한다.
- API key는 `.env`에만 있고 로그/문서에 노출되지 않는다.

## v1 Recommended First Scope

v1 첫 기능은 고정 탭 기반 동적 UI다.

목표:

- 투자 성향 3단계와 숙련도 3단계로 9가지 기본 화면 모드를 만든다.
- 정보량은 `LOW | MEDIUM | HIGH` 3단계로 관리한다.
- 보기 모드는 전체 또는 5개 탭 컴포넌트별로 변경할 수 있다.
- 테마와 글자 크기는 전체 앱에만 적용한다.
- AI 채팅은 위젯을 누르면 열리고, 닫으면 다시 위젯으로 돌아간다.

제약:

- AI는 Tailwind class를 직접 만들지 않는다.
- AI는 미리 정의된 tab, mode, theme, font token만 선택한다.
- 실제 UI 적용은 프론트 reducer의 whitelist map이 담당한다.
- action성 다중 의도는 실행하지 않고 재질문한다.

검증:

- `npm.cmd run test:playwright:ui-feedback`로 10개 프로필과 30개 기능 턴을 검증한다.
- 각 턴은 AI 반환값과 실제 프론트 반영을 모두 확인한다.
