# Windows Setup (PowerShell-first — no Linux, WSL or Docker)

## 1. Install prerequisites
- **Node.js 20 LTS or newer** — https://nodejs.org (tick "Add to PATH").
  Verify in PowerShell: `node --version` and `npm --version`.
- **Git** (optional, for cloning) — https://git-scm.com/download/win
- Only for AWS deployment later: **AWS CLI** and **AWS SAM CLI**
  (see DEPLOYMENT.md). Not needed to run the app locally.

> If PowerShell blocks scripts, run once:
> `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned`

## 2. Install and run (demo mode — works immediately)
```powershell
cd LedgerLens
.\scripts\install.ps1
.\scripts\run-local.ps1
```
Open http://localhost:5173 → enter your name/email → **Enter Demo**.
Demo mode uses clearly-labelled sample data in your browser's local
storage; OCR on your uploaded receipts runs for real (Tesseract.js).

Manual equivalent:
```powershell
cd frontend
npm install
Copy-Item .env.example .env
npm run dev
```

## 3. Run tests
```powershell
.\scripts\test.ps1
```
Runs backend tests, frontend tests and the production build.
No AWS account or Docker required.

## 4. Try OCR with the included synthetic receipt
Upload `test-fixtures\synthetic-urban-cafe-receipt.png` on the Upload page.
Expected extraction: THE URBAN CAFE · 24 Dec 2026 · 27ABCDE1234F1Z5 · ₹735.00.

## 5. Switch to AWS mode
Deploy the infrastructure (DEPLOYMENT.md), then edit `frontend\.env`:
```ini
VITE_DEMO_MODE=false
VITE_API_BASE_URL=<ApiUrl output>
VITE_COGNITO_DOMAIN=<CognitoDomain output>
VITE_COGNITO_CLIENT_ID=<CognitoClientId output>
```
Restart `.\scripts\run-local.ps1`. Sign-in now goes through Cognito Hosted UI.
