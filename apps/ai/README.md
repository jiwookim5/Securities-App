# AI Runtime

FastAPI + LangGraph backend for the trading demo.

## Run

```powershell
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r apps\ai\requirements.txt
Copy-Item apps\ai\.env.example apps\ai\.env
.\.venv\Scripts\python.exe -m uvicorn app.main:app --app-dir apps\ai --host 127.0.0.1 --port 8000 --reload
```

`GEMINI_API_KEY` is optional. Without it, the graph still runs with the deterministic router. With it, the router can use Gemini Flash for intent/entity extraction while workers still produce whitelisted `UIAction` objects.

## Shape

```mermaid
flowchart LR
  FE["Next.js chat panel"] --> API["/api/ai/chat proxy"]
  API --> FAST["FastAPI /chat"]
  FAST --> R["LangGraph router"]
  R --> L["layout worker"]
  R --> S["stock/detail worker"]
  R --> T["trade worker"]
  R --> M["market worker"]
  R --> P["portfolio/watchlist worker"]
  L --> F["finalize context"]
  S --> F
  T --> F
  M --> F
  P --> F
  F --> FE
```

## Evaluations

The profile scenario suite keeps demo routing deterministic and measurable.

```powershell
$env:PYTHONPATH='apps\ai'
.\.venv\Scripts\python.exe apps\ai\scripts\run_evals.py --router-mode heuristic
.\.venv\Scripts\python.exe apps\ai\scripts\run_evals.py --router-mode gemini --limit 5
```

- `heuristic` mode is the CI-grade deterministic suite.
- `gemini` mode loads `apps/ai/.env` and runs the live Gemini router, then repairs with deterministic routing when the demo contract is clearer.
- Profile fixtures live in `apps/ai/evals/profile_cases.py`.
- The current stabilization target is `625/625` deterministic cases and `20/20` Gemini one-per-profile smoke cases.
- Multi-intent action requests must return `actions: []` and ask the user to choose one action.

## Deployment

The AI runtime is intended to run on Google Cloud Run.

Files:

- `Dockerfile`
- `.gcloudignore`
- `cloudrun.env.yaml.example`

The root deploy script deploys both Cloud Run and Vercel:

```powershell
npm.cmd run deploy:prod
```

See `docs/DEPLOYMENT.md` for the full flow.
