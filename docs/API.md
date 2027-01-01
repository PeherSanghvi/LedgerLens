# LedgerLens API Documentation

Base URL: API Gateway HTTP API endpoint from the SAM stack outputs (`ApiUrl`).
All endpoints require `Authorization: Bearer <Cognito access token>`; the
API Gateway JWT authorizer validates it and the Lambda derives `userId` from
the token's `sub` claim. A `userId` sent by the client is ignored.

Money is always integer **paise** (`totalPaise`). Dates are `YYYY-MM-DD`,
months are `YYYY-MM`. Errors return
`{ "error": { "code": "...", "message": "...", "details": [...] } }`.

## Endpoints (the exact 8 from the brief)

### 1. `POST /receipts/upload-url`
Request: `{ "fileName": "bill.png", "contentType": "image/png", "fileSize": 204800 }`
Validates type (JPG/PNG/PDF) and size (≤ 5 MB), creates a `queued` receipt
record and returns `201 { receiptId, uploadUrl, expiresIn: 300, status }`.
The frontend PUTs the file directly to `uploadUrl` (private S3, pre-signed).

### 2. `POST /receipts/{receiptId}/ocr-text`
Browser-OCR mode. Request: `{ "text": "<OCR text>", "confidence": 94, "words": [...] }`
Verifies ownership, runs the shared field parser, saves extracted fields and
sets status `done`. Idempotent: a `confirmed` receipt is never overwritten.

### 3. `GET /receipts?month=YYYY-MM`
The caller's receipts (month optional; filters by `invoiceDate`, receipts
without a date yet are included so they can be reviewed). DynamoDB
pagination is handled internally. Returns `{ receipts: [...] }`.

### 4. `GET /receipts/{receiptId}`
Receipt details plus a short-lived pre-signed `fileUrl` for preview.
`404` if the receipt does not exist **or belongs to another user**.

### 5. `PUT /receipts/{receiptId}`
Review corrections. Any of `{ vendor, invoiceDate, gstin, totalPaise, category }`
plus `confirm: true` to confirm. Backend re-validates everything:
GSTIN must match `^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$`
(empty GSTIN is allowed — see policy in README), category must be one of
Food/Travel/Software/Office/Other, total must be a non-negative integer,
and confirming requires vendor + invoice date + total.

### 6. `DELETE /receipts/{receiptId}`
Deletes the DynamoDB record and the S3 object. Returns
`{ deleted: true, receiptId, fileDeleted }` (`fileDeleted: false` if the S3
delete failed but the record was removed).

### 7. `GET /reports/monthly?month=YYYY-MM`
`{ month, totalPaise, receiptCount, byCategory: [{category, count, totalPaise, percentage}], highestCategory, previousMonthTotalPaise, changePercent, trend: [6 months] }`
Confirmed receipts only, grouped by invoice-date month.

### 8. `GET /reports/export?month=YYYY-MM`
CSV download (`LedgerLens-Expenses-YYYY-MM.csv`), UTF-8 BOM for Excel,
columns: Receipt ID, Vendor, Invoice Date, GSTIN, Category, Total Amount,
OCR Confidence, Status. Formula-injection protected.

## Internal: S3 extractor Lambda
Triggered by `s3:ObjectCreated:*` on `receipts/`. Verifies the real object
size/type (invalid uploads are deleted and marked `failed`), then:
browser mode → marks `reading` (never calls Textract, never overwrites
browser results); textract mode → atomically reserves a page against the
90/month cap, runs AnalyzeExpense through the shared parser. Duplicate
events on `done`/`confirmed` receipts are skipped.

## Status values
`queued → reading → done → confirmed`, or `failed`.
