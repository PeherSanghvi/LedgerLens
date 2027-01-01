// GET /receipts?month=YYYY-MM  (month optional; filters by invoiceDate,
// receipts without an invoiceDate yet are included so they can be reviewed)
import { defaultDeps } from '../services/deps.js';
import { getUserId } from '../middleware/auth.js';
import { json, errorResponse, publicReceipt } from '../utils/http.js';
import { isValidMonth } from '../validators/receiptValidator.js';

export function createHandler(deps = defaultDeps()) {
  return async (event) => {
    const userId = getUserId(event);
    if (!userId) return errorResponse(401, 'UNAUTHORIZED', 'Authentication required.');
    const month = event.queryStringParameters?.month;
    if (month && !isValidMonth(month)) {
      return errorResponse(400, 'VALIDATION', 'month must be in YYYY-MM format.');
    }
    let receipts = await deps.repo.listByUser(userId);
    if (month) {
      receipts = receipts.filter(
        (r) => !r.invoiceDate || r.invoiceDate.slice(0, 7) === month,
      );
    }
    receipts.sort((a, b) => String(b.invoiceDate || b.createdAt)
      .localeCompare(String(a.invoiceDate || a.createdAt)));
    return json(200, { receipts: receipts.map((r) => publicReceipt(r)) });
  };
}
export const handler = createHandler();
