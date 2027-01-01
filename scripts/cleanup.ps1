# LedgerLens - delete the AWS stack to stop any charges (Windows PowerShell)
# Usage:  .\scripts\cleanup.ps1 [-StackName ledgerlens] [-Region ap-south-1]
# NOTE: the S3 bucket must be empty before CloudFormation can delete it.
param(
    [string]$StackName = "ledgerlens",
    [string]$Region = "ap-south-1"
)
$ErrorActionPreference = "Stop"

Write-Host "This deletes the '$StackName' stack in $Region (Cognito, API, Lambda," -ForegroundColor Yellow
Write-Host "DynamoDB tables and the receipts bucket). Receipt data will be lost." -ForegroundColor Yellow
$confirm = Read-Host "Type DELETE to continue"
if ($confirm -ne "DELETE") { Write-Host "Cancelled."; exit 0 }

# Empty the receipts bucket first (name from stack outputs)
$bucket = aws cloudformation describe-stacks --stack-name $StackName --region $Region `
    --query "Stacks[0].Outputs[?OutputKey=='ReceiptsBucket'].OutputValue" --output text
if ($bucket) {
    Write-Host "Emptying s3://$bucket ..." -ForegroundColor Cyan
    aws s3 rm "s3://$bucket" --recursive --region $Region
}

sam delete --stack-name $StackName --region $Region --no-prompts
Write-Host "Stack deleted. Verify in the AWS Console that no resources remain," -ForegroundColor Green
Write-Host "and check Billing to confirm charges have stopped." -ForegroundColor Green
