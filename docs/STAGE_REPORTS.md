# Stage Reports — LedgerLens (13 stages)

Format per stage: features · key files · tests (expected vs actual) ·
errors & fixes · status.

## Stage 1 — Setup & Architecture — PASS
Vue 3 + Vite + Tailwind + Router + Chart.js frontend; Node Lambda backend
(AWS SDK v3); repo structure per brief; `.env.example` files; `.gitignore`
excludes secrets. Tests: dependency install (frontend 166 pkgs, backend 36),
dev server starts, production build passes. Fix: `node --test` directory
arg incompatibility → explicit test file list (Node 20/22/24 compatible).

## Stage 2 — UI/UX (Option 2 lavender) — PASS
Login split-screen, Upload, Review & Correct, Dashboard + Receipts /
Reports / Categories / Settings; design tokens from reference
(`#7665BD` primary, lavender sidebar, pastel category cards); Chart.js
trend + doughnut; skeleton/empty states; responsive + mobile sidebar.
Verified by 10 screenshots compared against the reference; fixes applied
for icon/text padding overlaps and seed trend balance. Deviation (per
brief): reference "AI Insights" panel implemented as deterministic
rule-based **Receipt Checks/Suggestions** — no AI service claimed.
Login-with-Amazon button omitted unless IdP configured (env flag, off).

## Stage 3 — AWS Infrastructure — PASS (template) / BLOCKED (live)
`infrastructure/template.yaml`: Cognito pool/client/domain, HTTP API +
JWT authorizer, 9 Lambdas @128 MB, DynamoDB provisioned 2/2 + 1/1,
private S3 (public access blocked, 30-day lifecycle, CORS), S3→extractor
notification, least-privilege IAM, 7-day log retention, conditional
zero-spend Budget. Tests: YAML parse + `cfn-lint` clean (27 resources).
Live deploy/billing verification BLOCKED — no AWS account approval.

## Stage 4 — Authentication — PASS (code+tests) / BLOCKED (live Cognito)
Hosted UI redirect, OAuth code + PKCE, callback handling, session expiry,
protected routes/APIs, `userId` only from JWT `sub`. Tests: 401s and
cross-user 404s in backend suite. Live registration/email verification
pending deployment.

## Stage 5 — Database & 8 APIs — PASS
DynamoDB PK `userId` / SK `receiptId`, integer paise, statuses
queued/reading/done/confirmed/failed; exact 8 endpoints with validation,
pagination, consistent errors. Tests: endpoint suite incl. invalid
month/category/amount, missing receipts, cross-user isolation.

## Stage 6 — S3 Upload Pipeline — PASS (code+tests) / BLOCKED (live S3)
Pre-signed PUT (5-min TTL, content-length bound), progress UI, extractor
verifies real object size/type and deletes invalid uploads, duplicate
events idempotent, bounded polling in Textract mode. Tests: extractor
suite with fake S3.

## Stage 7 — OCR + Shared Parser — PASS
Browser Tesseract.js (worker/core/English data bundled for offline use) +
PDF.js page-1 with clear UI notice; optional Textract AnalyzeExpense with
atomic 90-page/month DynamoDB cap + browser fallback; one shared parser,
never fabricates values/confidence. Tests: 10 synthetic fixtures, parser
parity, cap logic; E2E real OCR extracted all fields from synthetic PNG.

## Stage 8 — Review & GSTIN — PASS
Split preview (zoom/rotate/reset) + editable fields, confidence chips,
amber low-confidence, red invalid-GSTIN with exact brief regex on
frontend + backend, missing-GSTIN warning policy. Tests: GSTIN cases
(valid/14/16/malformed/lowercase/missing), E2E invalid→blocked→corrected.

## Stage 9 — Dashboard, Reports, CSV — PASS
Confirmed-only, invoice-date month, category cards/percentages, trend
(amount/count), doughnut, recent table, search/filter, edit/delete with
recalculation, CSV (BOM, escaping, formula-injection protection, exact
columns/filename). Tests: report/CSV suites + E2E total delta & download.

## Stage 10 — Full Integration — PASS (demo) / BLOCKED (live AWS)
Every page wired to the service contract; no dead links, no hardcoded
production data (demo seed clearly labelled, demo-mode only). E2E 16/16
on production build with real OCR.

## Stage 11 — Security/Performance/Regression — PASS
Private S3, short-lived URLs, JWT, isolation, least-privilege IAM, input
validation, 5 MB triple enforcement, secret scan clean, CORS restricted,
lazy-loaded OCR/PDF chunks, bounded polling. Full regression rerun:
backend 40/40, frontend 14/14, build PASS.

## Stage 12 — Windows Execution — PASS (docs/scripts) / BLOCKED (on-device)
PowerShell `install/run-local/test/deploy/cleanup.ps1`, WINDOWS_SETUP +
DEPLOYMENT docs; no Linux/WSL/Docker required. Not yet run on the owner's
Windows machine.

## Stage 13 — Documentation & Deliverables — PASS
README, API/ARCHITECTURE/DATABASE/WINDOWS_SETUP/DEPLOYMENT/
FREE_TIER_CHECKLIST/TROUBLESHOOTING/TESTING_REPORT/STAGE_REPORTS/
FINAL_REPORT, 10 real screenshots, synthetic fixtures, zip package.
No deployment URL, billing claim or test result invented.
