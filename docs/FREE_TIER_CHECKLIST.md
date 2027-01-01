# AWS Free Tier & Cost Checklist

> Verify eligibility for **your** account in the AWS Billing console before
> deploying — Free Tier terms differ for new vs existing accounts and change
> over time. This project was **not** deployed during development, so no
> billing verification has been performed yet.

## Built-in guardrails
- [x] Browser OCR by default (`OCR_MODE=browser`) — zero OCR cost.
- [x] Textract optional, hard-capped at 90 pages/month (atomic counter).
- [x] Lambda memory 128 MB; log retention 7 days.
- [x] DynamoDB provisioned: receipts 2/2 RCU/WCU, usage 1/1 (within the
      25 RCU/WCU always-free allowance if eligible).
- [x] S3 private, 5 MB max uploads, 30-day lifecycle auto-delete.
- [x] No EC2, RDS, NAT Gateway, Bedrock or paid APIs.
- [x] Frontend runs locally via Vite (or free static hosting).
- [x] Zero-spend AWS Budget with email alerts (when `BudgetEmail` is set).
      **Budgets only alert — they are not a hard spending cap.**

## Before deploying
- [ ] Confirm your account's Free Tier status and remaining credits.
- [ ] Set `-BudgetEmail` so the zero-spend alert reaches you.
- [ ] Note Cognito MAU pricing beyond the free allowance.
- [ ] Decide region (template default scripts use `ap-south-1`).

## After deploying
- [ ] Open Billing → Bills and Cost Explorer; confirm expected services only.
- [ ] Confirm the budget exists under Billing → Budgets.
- [ ] Upload one receipt end-to-end; re-check usage after 24 hours.
- [ ] When done with the POC, run `.\scripts\cleanup.ps1`.
