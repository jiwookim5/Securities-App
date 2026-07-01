# AI Trading Demo

AI 채팅으로 주식 데모 대시보드를 조작하는 v0 프로토타입이다.

현재 목표는 실제 투자 서비스가 아니라, 다음 경험을 안정적으로 보여주는 것이다.

```txt
프로필 기반 추천
-> AI 채팅
-> LangGraph router/worker
-> whitelisted UIAction
-> 탭/팝업/보기 모드/추천/관심 종목 조작
-> 사용자가 직접 가상 체결
```

## Stack

- Next.js App Router
- TypeScript
- Tailwind CSS
- FastAPI
- LangGraph
- Gemini Flash
- React reducer + localStorage
- Mock stock data

## Local Setup

Install frontend dependencies:

```powershell
npm.cmd install
```

Create Python environment:

```powershell
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r apps\ai\requirements.txt
```

Create AI environment file:

```powershell
Copy-Item apps\ai\.env.example apps\ai\.env
```

Fill `apps/ai/.env`:

```txt
GEMINI_API_KEY=...
GEMINI_MODEL=gemini-2.5-flash
AI_ALLOWED_ORIGINS=http://localhost:3000,http://127.0.0.1:3000
```

Do not commit `.env`.

## Run

Start Next.js:

```powershell
npm.cmd run dev -- --port 3000
```

Start FastAPI:

```powershell
.\.venv\Scripts\python.exe -m uvicorn app.main:app --app-dir apps\ai --host 127.0.0.1 --port 8000 --reload
```

Open:

```txt
http://localhost:3000
```

Health check:

```powershell
Invoke-RestMethod http://127.0.0.1:8000/health
```

## Verification

Frontend:

```powershell
npm.cmd run lint
npm.cmd run typecheck
npm.cmd run build
npm.cmd run test:playwright:ui-feedback
```

AI runtime:

```powershell
$env:PYTHONPATH='apps\ai'
.\.venv\Scripts\python.exe -m pytest apps\ai\tests -q
.\.venv\Scripts\python.exe apps\ai\scripts\run_evals.py --router-mode heuristic
.\.venv\Scripts\python.exe apps\ai\scripts\run_evals.py --router-mode gemini --one-per-profile
```

## v0 Contract

Supported:

- stock detail modal
- virtual trade ticket modal
- recommendation refresh/exclusion
- market ranking modal
- tab navigation: asset summary, portfolio, recommendations, watchlist, market
- watchlist view/add/remove
- comparison modal
- risk modal
- dynamic UI view mode switching
- app theme switching
- font-size switching
- multi-intent clarification

Not supported:

- real trading
- AI auto execution of virtual trades
- arbitrary CSS generation
- arbitrary React generation
- multiple action execution from one user message
- DB persistence
- real-time market data

## Key Docs

- [deployment](docs/DEPLOYMENT.md)
- [v0 stabilization gate](docs/V0_STABILIZATION.md)
- [AI runtime policy](docs/AI_RUNTIME_POLICY.md)
- [persona evaluation](docs/PERSONA_EVALUATION.md)
- [QA checklist](docs/QA_CHECKLIST.md)
- [dynamic UI design](docs/LANGGRAPH_DYNAMIC_UI_DESIGN.md)
- [UI personalization v1 slice](docs/UI_PERSONALIZATION_V1.md)
- [component slot manifest](docs/COMPONENT_SLOT_MANIFEST.md)
- [state/action design](docs/STATE_ACTION_DESIGN.md)
- [mock data design](docs/MOCK_DATA_DESIGN.md)

## v1 Direction

The current v1-ready dynamic UI slice is profile-based view-mode personalization.

It allows:

- 9 base modes from investment risk `SAFE | BALANCED | AGGRESSIVE` and skill level `BEGINNER | INTERMEDIATE | EXPERT`
- information density `LOW | MEDIUM | HIGH`
- global or component-scoped mode changes for the five tabs
- global theme changes: calm blue, soft green, warm ivory, focus dark
- global font-size changes: normal or large
- AI chat as an open/close widget

AI still must not generate arbitrary Tailwind classes or React code. It should choose from whitelisted layout slots and style tokens only.
