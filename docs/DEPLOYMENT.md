# AWS Deployment (Windows PowerShell + SAM)

> Status: infrastructure is generated and lint-validated, but **not yet
> deployed** — deployment needs your AWS account and approval, and may
> incur charges outside Free Tier. Nothing here claims a live deployment.

## Prerequisites
1. AWS account with billing alerts understood (see FREE_TIER_CHECKLIST.md).
2. AWS CLI: https://aws.amazon.com/cli/ → `aws configure`
   (access key, secret, region e.g. `ap-south-1`, output `json`).
   Never commit these credentials.
3. AWS SAM CLI: https://docs.aws.amazon.com/serverless-application-model/latest/developerguide/install-sam-cli.html
   → verify `sam --version`. Docker is **not** required.

## Deploy
Pick globally-unique names for the S3 bucket and Cognito domain prefix:
```powershell
.\scripts\deploy.ps1 -BucketName "ledgerlens-receipts-<unique>" `
    -CognitoDomainPrefix "ledgerlens-<unique>" `
    -BudgetEmail "you@example.com"
```
This runs `sam validate`, `sam build` and `sam deploy` with
`infrastructure\template.yaml`, then prints the stack outputs.

### Node.js runtime
Default is `nodejs20.x` (assignment requirement). nodejs20.x was deprecated
in Apr 2026; if AWS rejects new Node 20 function creation, redeploy with:
```powershell
.\scripts\deploy.ps1 ... -LambdaRuntime nodejs22.x
```
All code is Node 22 compatible; this is the only change needed.

### Optional Textract mode
Only after confirming Free Tier eligibility for your account:
```powershell
.\scripts\deploy.ps1 ... -OcrMode textract
```
And set `VITE_OCR_MODE=textract` in `frontend\.env`. The backend caps
Textract at 90 pages/month and falls back with a clear error beyond that.

## Connect the frontend
Copy outputs into `frontend\.env` (see WINDOWS_SETUP.md step 5), restart,
sign up via Cognito Hosted UI (email verification), and run the full flow:
upload → OCR → review → confirm → dashboard → CSV.

## Hosting the frontend (optional)
`cd frontend; npm run build` produces `dist\` for any static host
(e.g. GitHub Pages). If you host it, add that origin to the deploy
parameters `-AllowedOrigins`, `-CallbackUrls` and `-LogoutUrls` and redeploy.

## Cleanup (stop charges)
```powershell
.\scripts\cleanup.ps1
```
Empties the bucket and deletes the stack. Verify in the console + Billing.
