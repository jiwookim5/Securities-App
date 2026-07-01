param(
  [string]$GcpProjectId = $env:GCP_PROJECT_ID,
  [string]$GcpRegion = $env:GCP_REGION,
  [string]$CloudRunService = $(if ($env:CLOUD_RUN_SERVICE) { $env:CLOUD_RUN_SERVICE } else { "ai-trading-fastapi" }),
  [string]$CloudRunServiceAccount = $env:CLOUD_RUN_SERVICE_ACCOUNT,
  [string]$GeminiSecretName = $(if ($env:GEMINI_SECRET_NAME) { $env:GEMINI_SECRET_NAME } else { "ai-trading-gemini-api-key" }),
  [string]$SharedSecretName = $(if ($env:AI_SHARED_SECRET_NAME) { $env:AI_SHARED_SECRET_NAME } else { "ai-trading-shared-secret" }),
  [switch]$SkipGcp,
  [switch]$SkipVercel
)

$ErrorActionPreference = "Stop"

$Root = Split-Path -Parent $PSScriptRoot
$AiDir = Join-Path $Root "apps\ai"
$AiEnvFile = Join-Path $AiDir ".env"

function Require-CommandPath {
  param([string]$Name)
  $command = Get-Command $Name -ErrorAction SilentlyContinue
  if (-not $command) {
    throw "Required command not found: $Name"
  }
  return $command.Source
}

function Read-DotEnvFile {
  param([string]$Path)
  $values = @{}
  if (-not (Test-Path -LiteralPath $Path)) {
    return $values
  }

  foreach ($line in Get-Content -LiteralPath $Path) {
    $trimmed = $line.Trim()
    if (-not $trimmed -or $trimmed.StartsWith("#") -or -not $trimmed.Contains("=")) {
      continue
    }

    $separator = $trimmed.IndexOf("=")
    $key = $trimmed.Substring(0, $separator).Trim()
    $value = $trimmed.Substring($separator + 1).Trim().Trim('"').Trim("'")
    $values[$key] = $value
  }

  return $values
}

function New-SharedSecret {
  $rng = [System.Security.Cryptography.RandomNumberGenerator]::Create()
  $bytes = New-Object byte[] 32
  $rng.GetBytes($bytes)
  $rng.Dispose()
  return [Convert]::ToBase64String($bytes)
}

function Assert-LastExitCode {
  param([string]$Message)
  if ($LASTEXITCODE -ne 0) {
    throw $Message
  }
}

function Set-GcpSecretVersion {
  param(
    [string]$Gcloud,
    [string]$ProjectId,
    [string]$Name,
    [string]$Value
  )

  $previousErrorActionPreference = $ErrorActionPreference
  $ErrorActionPreference = "Continue"
  try {
    & $Gcloud secrets describe $Name --project $ProjectId --format="value(name)" 2>$null | Out-Null
    $describeExitCode = $LASTEXITCODE
  }
  finally {
    $ErrorActionPreference = $previousErrorActionPreference
  }

  if ($describeExitCode -ne 0) {
    & $Gcloud secrets create $Name --project $ProjectId --replication-policy="automatic" | Out-Null
    Assert-LastExitCode "Failed to create Secret Manager secret: $Name"
  }

  $tempSecretFile = [System.IO.Path]::GetTempFileName()
  try {
    Set-Content -LiteralPath $tempSecretFile -Value $Value -NoNewline
    & $Gcloud secrets versions add $Name --project $ProjectId --data-file=$tempSecretFile | Out-Null
    Assert-LastExitCode "Failed to add Secret Manager version: $Name"
  }
  finally {
    Remove-Item -LiteralPath $tempSecretFile -Force -ErrorAction SilentlyContinue
  }
}

function Write-CloudRunEnvFile {
  param(
    [string]$GeminiModel,
    [string]$AllowedOrigins
  )

  $tempEnvFile = [System.IO.Path]::GetTempFileName()
  @(
    "GEMINI_MODEL: `"$GeminiModel`""
    "AI_ROUTER_MODE: `"gemini`""
    "AI_ALLOWED_ORIGINS: `"$AllowedOrigins`""
  ) | Set-Content -LiteralPath $tempEnvFile
  return $tempEnvFile
}

function Set-VercelEnvironmentValue {
  param(
    [string]$Vercel,
    [string]$Name,
    [string]$Value,
    [string]$Target
  )

  $previousErrorActionPreference = $ErrorActionPreference
  $ErrorActionPreference = "Continue"
  $tempValueFile = [System.IO.Path]::GetTempFileName()
  try {
    & $Vercel env rm $Name $Target --yes 2>$null | Out-Null
    [System.IO.File]::WriteAllText($tempValueFile, $Value, [System.Text.UTF8Encoding]::new($false))
    & cmd.exe /d /s /c "type `"$tempValueFile`" | `"$Vercel`" env add $Name $Target"
    $addExitCode = $LASTEXITCODE
  }
  finally {
    Remove-Item -LiteralPath $tempValueFile -Force -ErrorAction SilentlyContinue
    $ErrorActionPreference = $previousErrorActionPreference
  }

  if ($addExitCode -ne 0) {
    throw "Failed to set Vercel environment variable: $Name ($Target)"
  }
}

$localEnv = Read-DotEnvFile $AiEnvFile

$geminiKey = $env:GEMINI_API_KEY
if (-not $geminiKey -and $localEnv.ContainsKey("GEMINI_API_KEY")) {
  $geminiKey = $localEnv["GEMINI_API_KEY"]
}

$geminiModel = $env:GEMINI_MODEL
if (-not $geminiModel -and $localEnv.ContainsKey("GEMINI_MODEL")) {
  $geminiModel = $localEnv["GEMINI_MODEL"]
}
if (-not $geminiModel) {
  $geminiModel = "gemini-2.5-flash"
}

$sharedSecret = $env:AI_SHARED_SECRET
if (-not $sharedSecret -and $localEnv.ContainsKey("AI_SHARED_SECRET")) {
  $sharedSecret = $localEnv["AI_SHARED_SECRET"]
}
if (-not $sharedSecret) {
  $sharedSecret = New-SharedSecret
  Write-Host "Generated AI_SHARED_SECRET for this deployment. It will be stored in GCP Secret Manager and Vercel env."
}

$cloudRunUrl = $null
$vercelUrl = $null

if (-not $SkipGcp) {
  $gcloud = Require-CommandPath "gcloud.cmd"

  if (-not $geminiKey) {
    throw "GEMINI_API_KEY is required. Put it in apps/ai/.env or set the GEMINI_API_KEY environment variable."
  }

  $activeAccount = (& $gcloud auth list --filter="status:ACTIVE" --format="value(account)" 2>$null | Select-Object -First 1)
  if (-not $activeAccount) {
    throw "No active gcloud account. Run: gcloud auth login"
  }

  if (-not $GcpProjectId) {
    $GcpProjectId = (& $gcloud config get-value project 2>$null).Trim()
  }
  if (-not $GcpProjectId -or $GcpProjectId -eq "(unset)") {
    throw "No GCP project selected. Run: gcloud config set project YOUR_PROJECT_ID or pass -GcpProjectId."
  }

  if (-not $GcpRegion) {
    $GcpRegion = (& $gcloud config get-value run/region 2>$null).Trim()
  }
  if (-not $GcpRegion -or $GcpRegion -eq "(unset)") {
    $GcpRegion = "asia-northeast3"
  }

  Write-Host "Enabling required GCP APIs..."
  & $gcloud services enable run.googleapis.com cloudbuild.googleapis.com secretmanager.googleapis.com artifactregistry.googleapis.com --project $GcpProjectId --quiet | Out-Null
  Assert-LastExitCode "Failed to enable required GCP APIs."

  Write-Host "Updating Secret Manager values..."
  Set-GcpSecretVersion -Gcloud $gcloud -ProjectId $GcpProjectId -Name $GeminiSecretName -Value $geminiKey
  Set-GcpSecretVersion -Gcloud $gcloud -ProjectId $GcpProjectId -Name $SharedSecretName -Value $sharedSecret

  $serviceAccountForSecrets = $CloudRunServiceAccount
  if (-not $serviceAccountForSecrets) {
    $projectNumber = (& $gcloud projects describe $GcpProjectId --format="value(projectNumber)").Trim()
    $serviceAccountForSecrets = "$projectNumber-compute@developer.gserviceaccount.com"
  }

  Write-Host "Granting Cloud Run service account access to secrets..."
  & $gcloud projects add-iam-policy-binding $GcpProjectId --member="serviceAccount:$serviceAccountForSecrets" --role="roles/secretmanager.secretAccessor" --quiet | Out-Null
  Assert-LastExitCode "Failed to grant Secret Manager access to the Cloud Run service account."

  $initialOrigins = "http://localhost:3000,http://127.0.0.1:3000"
  $envFile = Write-CloudRunEnvFile -GeminiModel $geminiModel -AllowedOrigins $initialOrigins

  try {
    Write-Host "Deploying FastAPI to Cloud Run..."
    $deployArgs = @(
      "run", "deploy", $CloudRunService,
      "--source=$AiDir",
      "--region=$GcpRegion",
      "--project=$GcpProjectId",
      "--allow-unauthenticated",
      "--port=8080",
      "--quiet",
      "--env-vars-file=$envFile",
      "--set-secrets=GEMINI_API_KEY=$GeminiSecretName`:latest,AI_SHARED_SECRET=$SharedSecretName`:latest"
    )
    if ($CloudRunServiceAccount) {
      $deployArgs += "--service-account=$CloudRunServiceAccount"
    }

    & $gcloud @deployArgs
    Assert-LastExitCode "Cloud Run deployment failed."
  }
  finally {
    Remove-Item -LiteralPath $envFile -Force -ErrorAction SilentlyContinue
  }

  $cloudRunUrl = (& $gcloud run services describe $CloudRunService --region $GcpRegion --project $GcpProjectId --format="value(status.url)").Trim()
  if (-not $cloudRunUrl) {
    throw "Cloud Run deployed, but service URL was not returned."
  }
  Write-Host "Cloud Run URL: $cloudRunUrl"
}

if (-not $SkipVercel) {
  $vercel = Require-CommandPath "vercel.cmd"

  & $vercel whoami | Out-Null
  if ($LASTEXITCODE -ne 0) {
    throw "No active Vercel login. Run: vercel login"
  }

  if (-not (Test-Path -LiteralPath (Join-Path $Root ".vercel\project.json"))) {
    Write-Host "Linking Vercel project..."
    & $vercel link --yes
    Assert-LastExitCode "Vercel project link failed. Run 'vercel link' and choose the target project."
  }

  if (-not $cloudRunUrl) {
    $cloudRunUrl = $env:AI_API_URL
  }
  if (-not $cloudRunUrl) {
    throw "AI_API_URL is required when skipping GCP deployment."
  }

  Write-Host "Setting Vercel production environment variables..."
  Set-VercelEnvironmentValue -Vercel $vercel -Name "AI_API_URL" -Value $cloudRunUrl -Target "production"
  Set-VercelEnvironmentValue -Vercel $vercel -Name "AI_SHARED_SECRET" -Value $sharedSecret -Target "production"
  Set-VercelEnvironmentValue -Vercel $vercel -Name "AI_API_TIMEOUT_MS" -Value "30000" -Target "production"

  Write-Host "Deploying Next.js to Vercel production..."
  $deployOutput = & $vercel deploy --prod --yes
  Assert-LastExitCode "Vercel deployment failed."

  foreach ($line in $deployOutput) {
    if ($line -match "https://[^\s]+") {
      $vercelUrl = $Matches[0]
    }
  }

  if ($vercelUrl) {
    Write-Host "Vercel URL: $vercelUrl"
  }
}

if ($cloudRunUrl -and $vercelUrl -and -not $SkipGcp) {
  $gcloud = Require-CommandPath "gcloud.cmd"
  $allowedOrigins = "http://localhost:3000,http://127.0.0.1:3000,$vercelUrl"
  $envFile = Write-CloudRunEnvFile -GeminiModel $geminiModel -AllowedOrigins $allowedOrigins
  try {
    Write-Host "Updating Cloud Run CORS origins with the Vercel URL..."
    & $gcloud run services update $CloudRunService --region $GcpRegion --project $GcpProjectId --env-vars-file=$envFile | Out-Null
    Assert-LastExitCode "Failed to update Cloud Run environment variables."
  }
  finally {
    Remove-Item -LiteralPath $envFile -Force -ErrorAction SilentlyContinue
  }
}

Write-Host ""
Write-Host "Deployment summary"
Write-Host "Cloud Run: $cloudRunUrl"
Write-Host "Vercel:    $vercelUrl"
