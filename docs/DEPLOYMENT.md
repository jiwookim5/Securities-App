# Deployment: Vercel + Google Cloud Run

## Target Architecture

- Next.js frontend: Vercel
- FastAPI/LangGraph AI runtime: Google Cloud Run
- Gemini key: Google Secret Manager
- Vercel to Cloud Run auth: `AI_SHARED_SECRET` header
- DB: not used in the current demo

Browser requests go to the Next.js app. The browser does not call Cloud Run directly.

```txt
Browser
-> Vercel Next.js app
-> /api/ai/chat server route
-> Cloud Run FastAPI /chat
-> LangGraph + Gemini Flash
```

## Required Local Auth

The deploy script can do the deployment work, but it cannot bypass account login.

```powershell
gcloud.cmd auth login
gcloud.cmd config set project YOUR_GCP_PROJECT_ID
gcloud.cmd config set run/region asia-northeast3

vercel.cmd login
vercel.cmd link
```

Use `asia-northeast3` for Seoul unless there is a reason to choose another Cloud Run region.

On Windows PowerShell, prefer `vercel.cmd` and `gcloud.cmd`. Calling `vercel` or `gcloud` directly can hit the PowerShell script execution policy because PowerShell resolves the `.ps1` shim first.

## Secrets

Keep `apps/ai/.env` local and uncommitted.

```txt
GEMINI_API_KEY=...
GEMINI_MODEL=gemini-2.5-flash
AI_ROUTER_MODE=gemini
AI_SHARED_SECRET=
```

If `AI_SHARED_SECRET` is empty, `scripts/deploy-all.ps1` generates one for the deployment and stores it in both:

- Google Secret Manager
- Vercel production environment variables

The script does not print secret values.

## Deploy

```powershell
npm.cmd run deploy:prod
```

Equivalent direct command:

```powershell
powershell -ExecutionPolicy Bypass -File scripts/deploy-all.ps1
```

Optional parameters:

```powershell
powershell -ExecutionPolicy Bypass -File scripts/deploy-all.ps1 `
  -GcpProjectId YOUR_GCP_PROJECT_ID `
  -GcpRegion asia-northeast3 `
  -CloudRunService ai-trading-fastapi
```

## What The Script Does

1. Reads `GEMINI_API_KEY` and optional `AI_SHARED_SECRET` from `apps/ai/.env`.
2. Enables Cloud Run, Cloud Build, Secret Manager, and Artifact Registry APIs.
3. Creates or updates Secret Manager versions.
4. Deploys `apps/ai` to Cloud Run from source.
5. Sets Vercel production env vars:
   - `AI_API_URL`
   - `AI_SHARED_SECRET`
   - `AI_API_TIMEOUT_MS`
6. Deploys the Next.js app to Vercel production.
7. Updates Cloud Run CORS origins with the Vercel production URL.

## Manual Verification

Cloud Run:

```powershell
Invoke-RestMethod https://YOUR_CLOUD_RUN_URL/health
```

Vercel:

```powershell
vercel.cmd ls
```

Open the Vercel URL and test chat commands:

- `삼성전자 보여줘`
- `포트폴리오 보여줘`
- `배경을 어둡게 해줘`
- `추천 탭은 정보를 자세히 보여줘`

For the full browser gate:

```powershell
$env:PLAYWRIGHT_BASE_URL='https://YOUR_PUBLIC_VERCEL_ALIAS'
npm.cmd run test:playwright:ui-feedback
```

## Notes

- `/health` is public.
- `/chat` requires `X-AI-Shared-Secret` only when `AI_SHARED_SECRET` is configured.
- Cloud Run is deployed with `--allow-unauthenticated` so Vercel can reach it over HTTPS.
- The shared secret blocks casual direct calls to `/chat`.
- Vercel env changes require a new deployment, which the script performs.

## Official References

- Vercel Next.js deployment: https://vercel.com/docs/concepts/next.js/overview
- Vercel environment variables: https://vercel.com/docs/environment-variables
- Cloud Run source deploy: https://cloud.google.com/run/docs/deploying-source-code
- Cloud Run FastAPI quickstart: https://docs.cloud.google.com/run/docs/quickstarts/build-and-deploy/deploy-python-fastapi-service
- Cloud Run environment variables: https://cloud.google.com/run/docs/configuring/services/overview-environment-variables
