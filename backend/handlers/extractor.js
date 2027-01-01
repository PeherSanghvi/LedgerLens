// S3 ObjectCreated extractor Lambda.
// - Always verifies the real uploaded object (size + type) and removes
//   invalid uploads.
// - Browser mode (default): only marks the receipt as reading; it never
//   calls Textract and never overwrites browser OCR results.
// - Textract mode: reserves a page against the 90/month cap atomically,
//   runs AnalyzeExpense and feeds the shared parser.
// Duplicate S3 events are safe: done/confirmed receipts are skipped.
import { defaultDeps } from '../services/deps.js';
import { parseReceiptS3Key } from '../services/storage.js';
import { parseReceiptText } from '../utils/parser.js';
import { ALLOWED_CONTENT_TYPES, MAX_FILE_BYTES } from '../validators/receiptValidator.js';

export function createHandler(deps = defaultDeps()) {
  return async (event) => {
    const results = [];
    for (const record of event.Records || []) {
      const key = record.s3?.object?.key;
      const parsedKey = key ? parseReceiptS3Key(key) : null;
      if (!parsedKey) { results.push({ key, skipped: 'unrecognised-key' }); continue; }
      const { userId, receiptId } = parsedKey;
      const receipt = await deps.repo.getReceipt(userId, receiptId);
      if (!receipt) { results.push({ receiptId, skipped: 'no-record' }); continue; }
      if (receipt.status === 'done' || receipt.status === 'confirmed') {
        results.push({ receiptId, skipped: 'already-processed' });
        continue;
      }

      let head;
      try {
        head = await deps.storage.headObject(receipt.s3Key);
      } catch {
        await deps.repo.updateReceipt(userId, receiptId, {
          status: 'failed', updatedAt: new Date().toISOString(),
        });
        results.push({ receiptId, failed: 'object-missing' });
        continue;
      }
      const invalid = !ALLOWED_CONTENT_TYPES[head.contentType]
        || !head.contentLength || head.contentLength > MAX_FILE_BYTES;
      if (invalid) {
        try { await deps.storage.deleteObject(receipt.s3Key); } catch { /* best effort */ }
        await deps.repo.updateReceipt(userId, receiptId, {
          status: 'failed', updatedAt: new Date().toISOString(),
        });
        results.push({ receiptId, failed: 'invalid-upload-removed' });
        continue;
      }

      if (deps.ocrMode !== 'textract') {
        await deps.repo.updateReceipt(userId, receiptId, {
          status: 'reading', fileSize: head.contentLength,
          updatedAt: new Date().toISOString(),
        });
        results.push({ receiptId, status: 'reading', mode: 'browser' });
        continue;
      }

      const month = new Date().toISOString().slice(0, 7);
      const reserved = await deps.repo.reserveTextractPage(month, deps.textractMonthlyLimit ?? 90);
      if (!reserved) {
        await deps.repo.updateReceipt(userId, receiptId, {
          status: 'failed', updatedAt: new Date().toISOString(),
        });
        results.push({ receiptId, failed: 'textract-limit-reached-use-browser-ocr' });
        continue;
      }
      try {
        const { text, confidence } = await deps.textract.analyzeExpense(receipt.s3Key);
        const parsed = parseReceiptText(text);
        await deps.repo.updateReceipt(userId, receiptId, {
          vendor: parsed.vendor, invoiceDate: parsed.invoiceDate,
          gstin: parsed.gstin, totalPaise: parsed.totalPaise,
          category: parsed.suggestedCategory,
          ocrConfidence: confidence, fieldConfidence: parsed.fieldConfidence,
          ocrMode: 'textract', status: 'done',
          updatedAt: new Date().toISOString(),
        });
        results.push({ receiptId, status: 'done', mode: 'textract' });
      } catch {
        await deps.repo.updateReceipt(userId, receiptId, {
          status: 'failed', updatedAt: new Date().toISOString(),
        });
        results.push({ receiptId, failed: 'textract-error-use-browser-ocr' });
      }
    }
    return { results };
  };
}
export const handler = createHandler();
