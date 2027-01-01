# Troubleshooting

**PowerShell says scripts are disabled**
`Set-ExecutionPolicy -Scope CurrentUser RemoteSigned`, then retry.

**`npm` / `node` not recognised**
Reinstall Node.js LTS from nodejs.org with "Add to PATH", open a new
PowerShell window, verify `node --version`.

**Port 5173 already in use**
Stop the other dev server (Ctrl+C) or run
`npm run dev -- --port 5174` inside `frontend`. If you change the port in
AWS mode, update Cognito callback/logout URLs and CORS origins to match.

**OCR is slow the first time**
Tesseract.js loads its worker + English data (~18 MB, bundled locally) on
first use, then reuses it. Later receipts take a few seconds.

**OCR extracted wrong/missing fields**
That is expected for blurry or unusual receipts — the parser never invents
values. Correct fields on Review & Correct; low-confidence and missing
fields are highlighted. PDFs are read from page 1 only in browser mode.

**GSTIN keeps showing invalid**
It must be exactly 15 characters matching
`^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$` (e.g. `27ABCDE1234F1Z5`).
Lowercase/spaces are auto-normalised. If the receipt truly has no GSTIN,
leave it empty — confirming without one is allowed.

**Demo data looks wrong / want a fresh start**
Settings → Reset Demo Data, or clear the browser's local storage for
localhost. Demo receipts never leave your browser.

**AWS mode: "Session expired" loop**
Check `frontend\.env` values match the SAM outputs exactly, the redirect URI
matches the Cognito client callback URL, and your system clock is correct.

**AWS mode: upload fails with CORS error**
Your frontend origin must be in the stack's `AllowedOrigins` parameter
(exact scheme + host + port, no trailing slash). Redeploy with the right value.

**Deploy fails: bucket/domain name taken**
S3 bucket names and Cognito domain prefixes are globally unique — add a
random suffix and retry.

**Deploy fails: Node.js 20 runtime not available**
Redeploy with `-LambdaRuntime nodejs22.x` (see DEPLOYMENT.md).

**Textract mode: receipts marked failed**
Monthly 90-page cap reached, or Textract not eligible in your account/region.
Switch back to `OCR_MODE=browser` — the app remains fully functional.
