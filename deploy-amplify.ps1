<#
  Build web-admin-frontend (static Next.js export) and deploy to AWS Amplify.
  Usage: .\deploy-amplify.ps1 -ApiUrl "https://<ecs-endpoint>/api/v1"
#>
param(
  [Parameter(Mandatory = $true)][string]$ApiUrl,
  [string]$AppId = "d55ugw9vy9m3d",
  [string]$Branch = "main",
  [string]$Region = "ap-northeast-1"
)

$ErrorActionPreference = "Stop"
$env:AWS_PAGER = ""
$Root = Split-Path -Parent $MyInvocation.MyCommand.Path

Push-Location $Root
try {
  Write-Host "==> Building web-admin-frontend with NEXT_PUBLIC_API_URL=$ApiUrl" -ForegroundColor Cyan
  $env:NEXT_PUBLIC_API_URL = $ApiUrl
  # Set here so that a localhost address in .env.local does not end up in the build.
  $env:NEXT_PUBLIC_WS_URL = ([uri]$ApiUrl).GetLeftPart("Authority")
  $env:STATIC_EXPORT = "true"
  if (Test-Path "out") { Remove-Item -Recurse -Force "out" }
  npm run build
  if ($LASTEXITCODE -ne 0) { throw "npm run build failed" }

  $zip = Join-Path $env:TEMP "sportlk-admin-$(Get-Date -Format 'yyyyMMddHHmmss').zip"
  if (Test-Path $zip) { Remove-Item -Force $zip }
  Write-Host "==> Zipping out/ -> $zip" -ForegroundColor Cyan
  Compress-Archive -Path "$Root\out\*" -DestinationPath $zip -Force

  Write-Host "==> Creating Amplify deployment for app $AppId ($Branch)" -ForegroundColor Cyan
  $dep = aws amplify create-deployment --app-id $AppId --branch-name $Branch --region $Region --output json | ConvertFrom-Json
  if ($LASTEXITCODE -ne 0) { throw "create-deployment failed" }

  Write-Host "==> Uploading zip to Amplify..." -ForegroundColor Cyan
  Invoke-WebRequest -Method Put -Uri $dep.zipUploadUrl -InFile $zip -ContentType "application/zip" -UseBasicParsing | Out-Null

  Write-Host "==> Starting deployment job $($dep.jobId)..." -ForegroundColor Cyan
  aws amplify start-deployment --app-id $AppId --branch-name $Branch --job-id $dep.jobId --region $Region | Out-Null
  if ($LASTEXITCODE -ne 0) { throw "start-deployment failed" }

  Remove-Item $zip -ErrorAction SilentlyContinue
  Write-Host "==> Deployed! URL: https://$Branch.$AppId.amplifyapp.com" -ForegroundColor Green
} finally {
  Remove-Item Env:STATIC_EXPORT, Env:NEXT_PUBLIC_API_URL, Env:NEXT_PUBLIC_WS_URL -ErrorAction SilentlyContinue
  Pop-Location
}
