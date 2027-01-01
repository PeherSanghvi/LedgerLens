# LedgerLens - deploy AWS infrastructure with SAM (Windows PowerShell)
#
# Prerequisites (see docs\WINDOWS_SETUP.md):
#   - AWS CLI configured:  aws configure
#   - AWS SAM CLI installed:  sam --version
#
# Usage example:
#   .\scripts\deploy.ps1 -BucketName "ledgerlens-receipts-peher-1234" `
#       -CognitoDomainPrefix "ledgerlens-peher" -BudgetEmail "you@example.com"
#
# Node.js runtime: nodejs20.x by default (assignment). If AWS blocks new
# Node 20 deployments, re-run with -LambdaRuntime nodejs22.x (no code change).
param(
    [Parameter(Mandatory = $true)][string]$BucketName,
    [Parameter(Mandatory = $true)][string]$CognitoDomainPrefix,
    [string]$StackName = "ledgerlens",
    [string]$Region = "ap-south-1",
    [ValidateSet("nodejs20.x", "nodejs22.x")][string]$LambdaRuntime = "nodejs20.x",
    [ValidateSet("browser", "textract")][string]$OcrMode = "browser",
    [string]$AllowedOrigins = "http://localhost:5173",
    [string]$CallbackUrls = "http://localhost:5173/auth/callback",
    [string]$LogoutUrls = "http://localhost:5173/login",
    [string]$BudgetEmail = ""
)
$ErrorActionPreference = "Stop"
$Root = Split-Path -Parent $PSScriptRoot

Write-Host "Validating template..." -ForegroundColor Cyan
Push-Location "$Root\infrastructure"
sam validate --template-file template.yaml --region $Region
if ($LASTEXITCODE -ne 0) { Pop-Location; throw "sam validate failed." }

Write-Host "`nBuilding (packages backend Lambda code)..." -ForegroundColor Cyan
sam build --template-file template.yaml
if ($LASTEXITCODE -ne 0) { Pop-Location; throw "sam build failed." }

Write-Host "`nDeploying stack '$StackName' to $Region (runtime $LambdaRuntime, OCR $OcrMode)..." -ForegroundColor Cyan
sam deploy `
    --stack-name $StackName `
    --region $Region `
    --capabilities CAPABILITY_IAM `
    --resolve-s3 `
    --no-confirm-changeset `
    --parameter-overrides `
        "LambdaRuntime=$LambdaRuntime" `
        "OcrMode=$OcrMode" `
        "ReceiptsBucketName=$BucketName" `
        "CognitoDomainPrefix=$CognitoDomainPrefix" `
        "AllowedOrigins=$AllowedOrigins" `
        "CallbackUrls=$CallbackUrls" `
        "LogoutUrls=$LogoutUrls" `
        "BudgetEmail=$BudgetEmail"
if ($LASTEXITCODE -ne 0) { Pop-Location; throw "sam deploy failed." }

Write-Host "`nStack outputs (copy into frontend\.env):" -ForegroundColor Green
aws cloudformation describe-stacks --stack-name $StackName --region $Region `
    --query "Stacks[0].Outputs" --output table
Pop-Location

Write-Host @"

Next steps:
  1. Edit frontend\.env : set VITE_DEMO_MODE=false and paste
     VITE_API_BASE_URL, VITE_COGNITO_DOMAIN, VITE_COGNITO_CLIENT_ID from above.
  2. Restart the frontend:  .\scripts\run-local.ps1
  3. Sign up through Cognito Hosted UI and test the full flow.
  4. Check AWS Billing + the zero-spend budget alert in the console.
"@ -ForegroundColor Cyan
