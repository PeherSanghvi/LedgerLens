// POST /receipts/{receiptId}/ocr-text  (browser OCR mode)
import { defaultDeps } from '../services/deps.js';
import { getUserId } from '../middleware/auth.js';
import { json, errorResponse, parseBody, publicReceipt } from '../utils/http.js';
import { parseReceiptText } from '../utils/parser.js';

export function createHandler(deps = defaultDeps()) {
  return async (event) => {
    const userId = getUserId(event);
    if (!userId) return errorResponse(401, 'UNAUTHORIZED', 'Authentication required.');
    const receiptId = event.pathParameters?.receiptId;
    const body = parseBody(event);
    if (!body) return errorResponse(400, 'BAD_JSON', 'Request body must be valid JSON.');
    if (typeof body.text !== 'string') {
      return errorResponse(400, 'VALIDATION', 'OCR text is required.');
    }
    const receipt = await deps.repo.getReceipt(userId, receiptId);
    if (!receipt) return errorResponse(404, 'NOT_FOUND', 'Receipt not found.');
    // Idempotent: never overwrite a confirmed receipt with a late OCR post.
    if (receipt.status === 'confirmed') return json(200, { receipt: publicReceipt(receipt) });

    const parsed = parseReceiptText(body.text, { words: body.words || null });
    const confidence = Number.isFinite(body.confidence)
      ? Math.max(0, Math.min(100, Math.round(body.confidence))) : null;
    const updated = await deps.repo.updateReceipt(userId, receiptId, {
      vendor: parsed.vendor,
      invoiceDate: parsed.invoiceDate,
      gstin: parsed.gstin,
      totalPaise: parsed.totalPaise,
      category: parsed.suggestedCategory,
      ocrConfidence: confidence,
      fieldConfidence: parsed.fieldConfidence,
      ocrMode: 'browser',
      status: 'done',
      updatedAt: new Date().toISOString(),
    });
    return json(200, { receipt: publicReceipt(updated) });
  };
}
export const handler = createHandler();
