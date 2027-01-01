// GET /receipts/{receiptId}  (+ short-lived pre-signed file view URL)
import { defaultDeps } from '../services/deps.js';
import { getUserId } from '../middleware/auth.js';
import { json, errorResponse, publicReceipt } from '../utils/http.js';

export function createHandler(deps = defaultDeps()) {
  return async (event) => {
    const userId = getUserId(event);
    if (!userId) return errorResponse(401, 'UNAUTHORIZED', 'Authentication required.');
    const receipt = await deps.repo.getReceipt(userId, event.pathParameters?.receiptId);
    if (!receipt) return errorResponse(404, 'NOT_FOUND', 'Receipt not found.');
    let fileUrl = null;
    if (receipt.s3Key) {
      try { fileUrl = await deps.storage.presignGet(receipt.s3Key); } catch { fileUrl = null; }
    }
    return json(200, { receipt: publicReceipt(receipt, { fileUrl }) });
  };
}
export const handler = createHandler();
