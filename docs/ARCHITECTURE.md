# LedgerLens Architecture

```mermaid
flowchart LR
    subgraph Browser["Browser (Vue 3 + Vite + Tailwind)"]
        UI["Dashboard / Upload /<br/>Review / Reports"]
        OCR["Tesseract.js OCR<br/>+ PDF.js page 1<br/>(lazy-loaded, bundled)"]
    end
    subgraph AWS["AWS (SAM / CloudFormation)"]
        COG["Cognito User Pool<br/>Hosted UI (code + PKCE)"]
        API["API Gateway HTTP API<br/>JWT Authorizer"]
        L["Lambda x9 (128 MB)<br/>Node.js 20 / 22-ready"]
        DDB[("DynamoDB receipts<br/>PK userId, SK receiptId<br/>2 RCU / 2 WCU")]
        USE[("DynamoDB usage<br/>Textract page counter<br/>1 RCU / 1 WCU")]
        S3[("S3 private bucket<br/>pre-signed URLs<br/>30-day lifecycle")]
        TEX["Textract AnalyzeExpense<br/>(optional, capped 90/mo)"]
        BUD["Zero-spend Budget<br/>(email alert)"]
    end
    UI -->|"sign in"| COG
    UI -->|"Bearer JWT"| API --> L
    L --> DDB
    L --> USE
    UI -->|"direct PUT (pre-signed)"| S3
    S3 -->|"ObjectCreated event"| L
    L -.->|"OCR_MODE=textract only"| TEX
    OCR -->|"POST ocr-text"| API
```

## Modes

| | Demo mode (default local) | AWS mode |
|---|---|---|
| Switch | `VITE_DEMO_MODE=true` | `VITE_DEMO_MODE=false` + SAM outputs in `.env` |
| Auth | Local name/email, no password, clearly labelled | Cognito Hosted UI, OAuth code + PKCE |
| Data | localStorage, synthetic seed receipts (labelled) | DynamoDB + private S3 |
| OCR | Real Tesseract.js in browser | Real Tesseract.js (default) or Textract |
| Rules | Same validation, parser, report & CSV code | Same code on Lambda |

Demo mode exists so the app runs on Windows before any AWS deployment.
Production/AWS mode contains no hardcoded expense data.

## Key decisions

- **Shared parser** (`backend/utils/parser.js`, mirrored in the frontend with
  a parity test) serves both OCR modes and never fabricates values or
  confidence; missing fields stay `null` for manual review.
- **Money as integer paise** end-to-end; formatting only at display.
- **Confirmed-only reporting**, month = invoice-date month (not upload date),
  identical rules for dashboard, reports and CSV.
- **GSTIN**: exact brief regex on frontend + backend. Format check only —
  not government verification. Missing GSTIN = warning + allowed;
  malformed = rejected.
- **Node.js 20** per assignment, parameterised in one SAM parameter
  (`LambdaRuntime`, default `nodejs20.x`); code is Node 22 compatible.
  nodejs20.x was deprecated in Apr 2026 — if AWS blocks new Node 20
  deployments, redeploy with `LambdaRuntime=nodejs22.x`.
- **Security**: private S3 + 5-minute pre-signed URLs, JWT authorizer,
  `userId` only from token `sub`, least-privilege IAM per function,
  CORS restricted to configured origins, 5 MB enforced at client,
  pre-sign and extractor verification, CSV formula-injection protection,
  no secrets in frontend or repo.
- **Cost guardrails**: Lambda 128 MB, DynamoDB provisioned 1–2 RCU/WCU,
  7-day log retention, 30-day S3 lifecycle, browser OCR default,
  Textract hard-capped at 90 pages/month, zero-spend budget alert
  (alerts only — AWS Budgets is not a hard spending cap).
