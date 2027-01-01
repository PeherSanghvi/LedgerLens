# LedgerLens - run the frontend locally (demo mode by default)
# Usage:  .\scripts\run-local.ps1
# Then open http://localhost:5173 and click "Enter Demo".
$ErrorActionPreference = "Stop"
$Root = Split-Path -Parent $PSScriptRoot

Push-Location "$Root\frontend"
if (-not (Test-Path "node_modules")) {
    Write-Host "node_modules not found - running npm install first..." -ForegroundColor Yellow
    npm install
}
if (-not (Test-Path ".env")) { Copy-Item ".env.example" ".env" }
Write-Host "Starting LedgerLens at http://localhost:5173  (Ctrl+C to stop)" -ForegroundColor Cyan
npm run dev
Pop-Location
