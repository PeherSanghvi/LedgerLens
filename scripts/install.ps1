# LedgerLens - install dependencies (Windows PowerShell)
# Usage:  .\scripts\install.ps1
$ErrorActionPreference = "Stop"
$Root = Split-Path -Parent $PSScriptRoot

Write-Host "Checking Node.js..." -ForegroundColor Cyan
node --version
npm --version

Write-Host "`nInstalling frontend dependencies..." -ForegroundColor Cyan
Push-Location "$Root\frontend"
npm install
if (-not (Test-Path ".env")) {
    Copy-Item ".env.example" ".env"
    Write-Host "Created frontend\.env from .env.example (demo mode ON)." -ForegroundColor Green
}
Pop-Location

Write-Host "`nInstalling backend dependencies..." -ForegroundColor Cyan
Push-Location "$Root\backend"
npm install
Pop-Location

Write-Host "`nDone. Start the app with:  .\scripts\run-local.ps1" -ForegroundColor Green
