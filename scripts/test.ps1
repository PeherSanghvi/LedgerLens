# LedgerLens - run all automated tests + production build
# Usage:  .\scripts\test.ps1
$ErrorActionPreference = "Stop"
$Root = Split-Path -Parent $PSScriptRoot

Write-Host "=== Backend tests (node:test, no AWS calls) ===" -ForegroundColor Cyan
Push-Location "$Root\backend"
npm test
if ($LASTEXITCODE -ne 0) { Pop-Location; throw "Backend tests failed." }
Pop-Location

Write-Host "`n=== Frontend tests (vitest) ===" -ForegroundColor Cyan
Push-Location "$Root\frontend"
npm test
if ($LASTEXITCODE -ne 0) { Pop-Location; throw "Frontend tests failed." }

Write-Host "`n=== Production build ===" -ForegroundColor Cyan
npm run build
if ($LASTEXITCODE -ne 0) { Pop-Location; throw "Production build failed." }
Pop-Location

Write-Host "`nAll tests and build passed." -ForegroundColor Green
