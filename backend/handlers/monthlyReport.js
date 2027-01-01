// GET /reports/monthly?month=YYYY-MM
import { defaultDeps } from '../services/deps.js';
import { getUserId } from '../middleware/auth.js';
import { json, errorResponse } from '../utils/http.js';
import { isValidMonth } from '../validators/receiptValidator.js';
import { monthlySummary, monthlyTrend, shiftMonth } from '../utils/reports.js';

export function createHandler(deps = defaultDeps()) {
  return async (event) => {
    const userId = getUserId(event);
    if (!userId) return errorResponse(401, 'UNAUTHORIZED', 'Authentication required.');
    const month = event.queryStringParameters?.month
      || new Date().toISOString().slice(0, 7);
    if (!isValidMonth(month)) {
      return errorResponse(400, 'VALIDATION', 'month must be in YYYY-MM format.');
    }
    const receipts = await deps.repo.listByUser(userId);
    const summary = monthlySummary(receipts, month);
    const previous = monthlySummary(receipts, shiftMonth(month, -1));
    const changePercent = previous.totalPaise > 0
      ? Math.round(((summary.totalPaise - previous.totalPaise) / previous.totalPaise) * 1000) / 10
      : null;
    return json(200, {
      ...summary,
      previousMonthTotalPaise: previous.totalPaise,
      changePercent,
      trend: monthlyTrend(receipts, month, 6),
    });
  };
}
export const handler = createHandler();
