// Reporting rules (documented in README/docs):
// - Only CONFIRMED receipts count toward expense reporting.
// - A receipt belongs to the month of its invoiceDate, not its upload date.
import { CATEGORIES } from '../validators/receiptValidator.js';

export function monthOf(receipt) {
  return receipt.invoiceDate ? receipt.invoiceDate.slice(0, 7) : null;
}

export function confirmedInMonth(receipts, month) {
  return receipts.filter((r) => r.status === 'confirmed' && monthOf(r) === month);
}

export function monthlySummary(receipts, month) {
  const inMonth = confirmedInMonth(receipts, month);
  const byCategory = CATEGORIES.map((category) => {
    const items = inMonth.filter((r) => r.category === category);
    return {
      category,
      count: items.length,
      totalPaise: items.reduce((sum, r) => sum + (r.totalPaise || 0), 0),
    };
  });
  const totalPaise = byCategory.reduce((sum, c) => sum + c.totalPaise, 0);
  for (const c of byCategory) {
    c.percentage = totalPaise > 0 ? Math.round((c.totalPaise / totalPaise) * 1000) / 10 : 0;
  }
  const highest = byCategory.reduce(
    (best, c) => (c.totalPaise > (best?.totalPaise || 0) ? c : best), null,
  );
  return {
    month,
    totalPaise,
    receiptCount: inMonth.length,
    byCategory,
    highestCategory: totalPaise > 0 ? highest.category : null,
  };
}

export function shiftMonth(month, delta) {
  const [y, m] = month.split('-').map(Number);
  const date = new Date(Date.UTC(y, m - 1 + delta, 1));
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, '0')}`;
}

// Last `count` months ending at `month` (inclusive), oldest first.
export function monthlyTrend(receipts, month, count = 6) {
  const trend = [];
  for (let i = count - 1; i >= 0; i -= 1) {
    const m = shiftMonth(month, -i);
    const summary = monthlySummary(receipts, m);
    trend.push({ month: m, totalPaise: summary.totalPaise, receiptCount: summary.receiptCount });
  }
  return trend;
}
