# Database Schema (DynamoDB)

## Receipts table — `ledgerlens-receipts`
Provisioned 2 RCU / 2 WCU, server-side encryption on.

| Key | Attribute | Type |
|---|---|---|
| Partition key | `userId` | String (Cognito `sub`) |
| Sort key | `receiptId` | String, e.g. `R-1A2B3C4D` |

All access is by partition (`userId`), which is what makes cross-user
isolation structural: another user's receipt simply is not in your partition.

| Attribute | Type | Notes |
|---|---|---|
| `fileName`, `fileType`, `fileSize` | S / S / N | Declared at upload-url time, verified by extractor |
| `s3Key` | S | `receipts/{userId}/{receiptId}/{fileName}` |
| `vendor` | S \| null | Extracted, then user-corrected |
| `invoiceDate` | S \| null | `YYYY-MM-DD`; reporting month derives from this |
| `gstin` | S \| null | Normalised uppercase; null = none on receipt |
| `totalPaise` | N \| null | Integer paise (₹735.00 → `73500`) |
| `category` | S | Food / Travel / Software / Office / Other |
| `ocrConfidence` | N \| null | Real OCR engine confidence 0–100, never invented |
| `fieldConfidence` | M \| null | Per-field confidence when word data exists |
| `ocrMode` | S | `browser` or `textract` |
| `status` | S | `queued` / `reading` / `done` / `confirmed` / `failed` |
| `createdAt`, `updatedAt`, `confirmedAt` | S | ISO-8601 timestamps |

## Usage table — `ledgerlens-usage`
Provisioned 1 RCU / 1 WCU. Partition key `month` (`YYYY-MM`), attribute
`pagesUsed`. The extractor reserves a Textract page with a conditional
atomic increment (`pagesUsed < 90`), so concurrent uploads cannot overshoot
the monthly cap.
