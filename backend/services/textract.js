// Optional Amazon Textract AnalyzeExpense integration (OCR_MODE=textract).
// Never called in automated tests and never in the default browser mode.
import { TextractClient, AnalyzeExpenseCommand } from '@aws-sdk/client-textract';

export function createTextractService({
  bucket = process.env.RECEIPTS_BUCKET,
  client = null,
} = {}) {
  const textract = client || new TextractClient({});
  return {
    // Returns { text, summary } where text feeds the shared field parser.
    async analyzeExpense(s3Key) {
      const res = await textract.send(new AnalyzeExpenseCommand({
        Document: { S3Object: { Bucket: bucket, Name: s3Key } },
      }));
      return normalizeAnalyzeExpense(res);
    },
  };
}

export function normalizeAnalyzeExpense(res) {
  const doc = res?.ExpenseDocuments?.[0] || {};
  const summary = {};
  const lines = [];
  for (const field of doc.SummaryFields || []) {
    const type = field.Type?.Text;
    const value = field.ValueDetection?.Text;
    if (type && value) {
      summary[type] = { value, confidence: field.ValueDetection?.Confidence ?? null };
      lines.push(`${type}: ${value}`);
    }
  }
  // Line items as plain text help the shared parser find totals/vendors.
  for (const group of doc.LineItemGroups || []) {
    for (const item of group.LineItems || []) {
      const parts = (item.LineItemExpenseFields || [])
        .map((f) => f.ValueDetection?.Text)
        .filter(Boolean);
      if (parts.length) lines.push(parts.join(' '));
    }
  }
  // Friendly labelled lines the parser understands best.
  if (summary.VENDOR_NAME) lines.unshift(summary.VENDOR_NAME.value);
  if (summary.INVOICE_RECEIPT_DATE) lines.push(`Date: ${summary.INVOICE_RECEIPT_DATE.value}`);
  if (summary.TAX_PAYER_ID) lines.push(`GSTIN: ${summary.TAX_PAYER_ID.value}`);
  if (summary.TOTAL) lines.push(`Grand Total: ${summary.TOTAL.value}`);
  const confidences = Object.values(summary)
    .map((s) => s.confidence)
    .filter((c) => Number.isFinite(c));
  return {
    text: lines.join('\n'),
    summary,
    confidence: confidences.length
      ? Math.round(confidences.reduce((a, b) => a + b, 0) / confidences.length)
      : null,
  };
}
