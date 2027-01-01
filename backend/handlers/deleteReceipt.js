// DELETE /receipts/{receiptId}  (record + S3 object; partial-failure safe)
import { defaultDeps } from '../services/deps.js';
import { getUserId } from '../middleware/auth.js';
import { json, errorResponse } from '../utils/http.js';

export function createHandler(deps = defaultDeps()) {
  return async (event) => {
    const userId = getUserId(event);
    if (!userId) return errorResponse(401, 'UNAUTHORIZED', 'Authentication required.');
    const receiptId = event.pathParameters?.receiptId;
    const receipt = await deps.repo.getReceipt(userId, receiptId);
    if (!receipt) return errorResponse(404, 'NOT_FOUND', 'Receipt not found.');
    let fileDeleted = true;
    if (receipt.s3Key) {
      try { await deps.storage.deleteObject(receipt.s3Key); } catch { fileDeleted = false; }
    }
    await deps.repo.deleteReceipt(userId, receiptId);
    return json(200, { deleted: true, receiptId, fileDeleted });
  };
}
export const handler = createHandler();
