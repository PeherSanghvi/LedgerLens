// POST /receipts/upload-url
import { randomUUID } from 'node:crypto';
import { defaultDeps } from '../services/deps.js';
import { receiptS3Key, UPLOAD_URL_TTL_SECONDS } from '../services/storage.js';
import { getUserId } from '../middleware/auth.js';
import { json, errorResponse, parseBody } from '../utils/http.js';
import { validateUpload } from '../validators/receiptValidator.js';

export function createHandler(deps = defaultDeps()) {
  return async (event) => {
    const userId = getUserId(event);
    if (!userId) return errorResponse(401, 'UNAUTHORIZED', 'Authentication required.');
    const body = parseBody(event);
    if (!body) return errorResponse(400, 'BAD_JSON', 'Request body must be valid JSON.');
    const errors = validateUpload(body);
    if (errors.length) return errorResponse(400, 'VALIDATION', errors.join(' '), errors);

    const receiptId = `R-${randomUUID().replace(/-/g, '').slice(0, 8).toUpperCase()}`;
    const s3Key = receiptS3Key(userId, receiptId, body.fileName);
    const now = new Date().toISOString();
    await deps.repo.putReceipt({
      userId, receiptId,
      fileName: body.fileName, fileType: body.contentType, fileSize: body.fileSize,
      s3Key, vendor: null, invoiceDate: null, gstin: null, totalPaise: null,
      category: 'Other', ocrConfidence: null, fieldConfidence: null,
      ocrMode: deps.ocrMode, status: 'queued',
      createdAt: now, updatedAt: now, confirmedAt: null,
    });
    const uploadUrl = await deps.storage.presignPut(s3Key, body.contentType, body.fileSize);
    return json(201, { receiptId, uploadUrl, expiresIn: UPLOAD_URL_TTL_SECONDS, status: 'queued' });
  };
}
export const handler = createHandler();
