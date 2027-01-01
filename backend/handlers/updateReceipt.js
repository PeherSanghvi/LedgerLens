// PUT /receipts/{receiptId}  (review corrections + confirm)
import { defaultDeps } from '../services/deps.js';
import { getUserId } from '../middleware/auth.js';
import { json, errorResponse, parseBody, publicReceipt } from '../utils/http.js';
import { validateReceiptUpdate } from '../validators/receiptValidator.js';

export function createHandler(deps = defaultDeps()) {
  return async (event) => {
    const userId = getUserId(event);
    if (!userId) return errorResponse(401, 'UNAUTHORIZED', 'Authentication required.');
    const receiptId = event.pathParameters?.receiptId;
    const body = parseBody(event);
    if (!body) return errorResponse(400, 'BAD_JSON', 'Request body must be valid JSON.');
    const existing = await deps.repo.getReceipt(userId, receiptId);
    if (!existing) return errorResponse(404, 'NOT_FOUND', 'Receipt not found.');

    const { errors, value, confirming } = validateReceiptUpdate(body);
    delete value._confirming;
    if (confirming) {
      const merged = { ...existing, ...value };
      if (!merged.vendor) errors.push('Vendor name must not be empty when confirming.');
      if (!merged.invoiceDate) errors.push('Invoice date is required when confirming.');
      if (merged.totalPaise === null || merged.totalPaise === undefined) {
        errors.push('Total amount is required when confirming.');
      }
    }
    if (errors.length) return errorResponse(400, 'VALIDATION', errors.join(' '), errors);

    const now = new Date().toISOString();
    const fields = { ...value, updatedAt: now };
    if (confirming) fields.confirmedAt = now;
    else if (!existing.status || existing.status === 'queued' || existing.status === 'reading') {
      fields.status = 'done';
    }
    const updated = await deps.repo.updateReceipt(userId, receiptId, fields);
    return json(200, { receipt: publicReceipt(updated) });
  };
}
export const handler = createHandler();
