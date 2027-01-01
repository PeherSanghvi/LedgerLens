// GET /reports/export?month=YYYY-MM  (CSV of confirmed receipts)
import { defaultDeps } from '../services/deps.js';
import { getUserId } from '../middleware/auth.js';
import { errorResponse } from '../utils/http.js';
import { isValidMonth } from '../validators/receiptValidator.js';
import { confirmedInMonth } from '../utils/reports.js';
import { receiptsToCsv, csvFilename } from '../utils/csv.js';

export function createHandler(deps = defaultDeps()) {
  return async (event) => {
    const userId = getUserId(event);
    if (!userId) return errorResponse(401, 'UNAUTHORIZED', 'Authentication required.');
    const month = event.queryStringParameters?.month
      || new Date().toISOString().slice(0, 7);
    if (!isValidMonth(month)) {
      return errorResponse(400, 'VALIDATION', 'month must be in YYYY-MM format.');
    }
    const receipts = confirmedInMonth(await deps.repo.listByUser(userId), month)
      .sort((a, b) => String(a.invoiceDate).localeCompare(String(b.invoiceDate)));
    return {
      statusCode: 200,
      headers: {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': `attachment; filename="${csvFilename(month)}"`,
      },
      body: receiptsToCsv(receipts),
    };
  };
}
export const handler = createHandler();
