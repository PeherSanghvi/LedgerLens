# LedgerLens — Receipt & Invoice Scanner

Upload bills, extract key details with OCR, validate GSTIN and track your
expenses by category — all in one place.

LedgerLens is a full-stack serverless POC: a Vue 3 frontend (Option 2
lavender design) with real in-browser OCR, and an AWS backend (Cognito,
API Gateway, Lambda, DynamoDB, S3, optional Textract) defined as SAM
infrastructure. It runs **immediately on Windows in demo mode** (no AWS
account needed) and switches to real AWS services by configuration.

![Dashboard](screenshots/02-dashboard.png)

## Quick start (Windows PowerShell)

```powershell
.\scripts\install.ps1     # installs frontend + backend dependencies
.\scripts\run-local.ps1   # starts http://localhost:5173
```

Open http://localhost:5173, enter your name/email and click **Enter Demo**.
Demo mode is clearly labelled: sample receipts live in your browser's local
storage, while OCR on receipts you upload runs for real (Tesseract.js,
bundled locally — works offline). Try
`test-fixtures\synthetic-urban-cafe-receipt.png`:
expected extraction — THE URBAN CAFE · 24 Dec 2026 · 27ABCDE1234F1Z5 · ₹735.00.

Run all tests + production build: `.\scripts\test.ps1`

## Features

- **Upload** JPG/PNG/PDF up to 5 MB — drag & drop, file picker, camera capture,
  progress + Queued → Reading → Done stages, retry/cancel.
- **OCR extraction** of vendor, invoice date, GSTIN and total via a shared
  parser (browser Tesseract.js + PDF.js page 1 by default; optional Amazon
  Textract AnalyzeExpense capped at 90 pages/month). Values and confidence
  are never fabricated — missing fields are highlighted for manual entry.
- **Review & Correct** with receipt preview (zoom/rotate), per-field
  confidence chips, category picker and deterministic rule-based checks.
- **GSTIN validation** with the exact brief regex
  `^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$` on frontend and
  backend. Format check only (not government verification). Missing GSTIN
  shows a warning and may be confirmed empty; malformed GSTIN is rejected.
- **Dashboard & Reports** from confirmed receipts grouped by invoice-date
  month: total spent, category cards, 6-month trend, category doughnut,
  recent receipts, search/filter, edit/delete with recalculation.
- **CSV export** (`LedgerLens-Expenses-YYYY-MM.csv`) — Excel-ready BOM,
  proper escaping, spreadsheet formula-injection protection.
- **Auth** via Amazon Cognito Hosted UI (OAuth code + PKCE) in AWS mode;
  passwords never touch this app. No Login-with-Amazon unless an IdP is
  configured. Every receipt is isolated per user (`userId` from JWT `sub`).

## Architecture

Vue 3 + Vite + Tailwind + Chart.js frontend · Node.js 20 Lambda
(parameterised, Node 22 compatible) · API Gateway HTTP API + JWT
authorizer · DynamoDB (`userId`/`receiptId`, integer paise) · private S3
with pre-signed URLs + ObjectCreated extractor · SAM infrastructure with
cost guardrails (128 MB Lambda, provisioned DynamoDB 1–2 RCU/WCU, 30-day
S3 lifecycle, zero-spend budget alert). Diagram: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

## Project structure

```text
frontend/        Vue app (views, components, services, utils, tests)
backend/         Lambda handlers, services, validators, utils, tests
infrastructure/  template.yaml (SAM)
scripts/         PowerShell: install, run-local, test, deploy, cleanup
test-fixtures/   Synthetic OCR fixtures + sample receipt PNG
screenshots/     Real app screenshots (login → dashboard → review → reports)
docs/            API, architecture, database, setup, deployment, reports
```

## Testing (verified 1 Jan 2027)

| Suite | Result |
|---|---|
| Backend unit/API (`node:test`) | **40 passed, 0 failed** |
| Frontend unit (Vitest, incl. parser parity) | **14 passed, 0 failed** |
| Browser E2E, production build, real OCR | **16 passed, 0 failed** |
| Production build · `cfn-lint` · secret scan | **PASS / clean** |

Details: [docs/TESTING_REPORT.md](docs/TESTING_REPORT.md) ·
[docs/STAGE_REPORTS.md](docs/STAGE_REPORTS.md) ·
[docs/FINAL_REPORT.md](docs/FINAL_REPORT.md)

## AWS deployment

Infrastructure is ready but **not yet deployed** (needs the owner's AWS
account/approval; no billing has been verified). When ready:

```powershell
.\scripts\deploy.ps1 -BucketName "ledgerlens-receipts-<unique>" `
    -CognitoDomainPrefix "ledgerlens-<unique>" -BudgetEmail "you@example.com"
```

Then paste the outputs into `frontend\.env`, set `VITE_DEMO_MODE=false`,
and restart. Full guide: [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) ·
[docs/FREE_TIER_CHECKLIST.md](docs/FREE_TIER_CHECKLIST.md).

> **Node.js runtime:** `nodejs20.x` by default per the assignment
> (deprecated Apr 2026). If AWS blocks new Node 20 deployments, redeploy
> with `-LambdaRuntime nodejs22.x` — all code is Node 22 compatible.

## Documentation

[Windows Setup](docs/WINDOWS_SETUP.md) · [API](docs/API.md) ·
[Database](docs/DATABASE.md) · [Deployment](docs/DEPLOYMENT.md) ·
[Troubleshooting](docs/TROUBLESHOOTING.md)
