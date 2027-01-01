# Testing Report — LedgerLens

All results below were actually executed during development (1 Jan 2027).
No AWS account was used; AWS-dependent behaviour is tested with in-memory
fakes implementing the same interfaces, and live deployment is BLOCKED
pending the owner's AWS account/approval.

## Summary

| Suite | Command | Result |
|---|---|---|
| Backend unit + API (`node:test`) | `cd backend; npm test` | **40 passed, 0 failed** |
| Frontend unit (Vitest) | `cd frontend; npm test` | **14 passed, 0 failed** |
| Browser E2E (Playwright, production preview, demo mode) | scripted flow | **16 passed, 0 failed** |
| Production build | `cd frontend; npm run build` | **PASS** |
| SAM template lint | `cfn-lint infrastructure/template.yaml` | **PASS (no findings)** |
| Secret scan (keys/passwords/private keys) | grep sweep | **Clean**; only `.env.example` files present |

## Backend coverage (40 tests)
- Parser fixtures (10): restaurant, travel, software, office, general,
  missing GSTIN, malformed GSTIN, subtotal-vs-grand-total, date formats,
  unreadable — vendor/date/GSTIN/total/category all match expected values.
- Confidence honesty: no field confidence invented without word data;
  real word confidence used when supplied.
- GSTIN: valid / 14-char / 16-char / malformed / lowercase+spaces / missing.
- Money: rupees→integer paise incl. Indian comma grouping.
- Upload validation: type, extension mismatch, 5 MB cap.
- All 8 endpoints: happy paths + validation errors + 401 unauthenticated.
- Cross-user isolation: user B gets 404 on read/update/delete/OCR of A's receipt.
- Monthly report: confirmed-only, category totals sum to total, 6-month trend.
- CSV: BOM, exact headers/filename, quoting, formula-injection (`=`, `+`).
- Extractor: browser mode never calls Textract; invalid upload removed +
  failed; duplicate event skipped; Textract mode parses; 90-page cap enforced.

## Frontend coverage (14 tests)
GSTIN rules, money formatting (₹42,850 Indian grouping), dashboard
calculation, CSV safety, and **parser parity**: the frontend parser copy
produces identical output to the backend parser on every fixture.

## E2E flow (16 checks, real browser OCR — not stubbed)
Login (demo) → dashboard total from stored records (₹26,883) → upload
`test-fixtures/synthetic-urban-cafe-receipt.png` → **real Tesseract.js OCR
extracted vendor "THE URBAN CAFE", date 2026-12-24, GSTIN 27ABCDE1234F1Z5,
total 735.00 in ~4 s** → invalid GSTIN (14 chars) rejected with error and
confirm blocked → corrected + confirmed → dashboard total increased by
exactly ₹735 → Receipts/Reports/Categories/Settings render → CSV download
(filename, BOM, headers, row present) → delete → total restored →
reload persistence → logout.

## Not yet verified (honest gaps)
- Live AWS deployment, Cognito email verification, real DynamoDB/S3/Textract,
  and AWS billing/Free Tier status — **BLOCKED** on owner's account/approval.
- Camera capture on a physical device (uses standard `capture` input).
- OCR accuracy on real-world blurry receipts (synthetic fixtures only).
- Windows execution itself (built/tested on Linux; deliverable is
  PowerShell-first and uses only cross-platform npm commands).
