// DEMO MODE data layer: implements the exact same service contract as the
// AWS API, persisted in localStorage. Seed receipts are synthetic and are
// labelled as demo data in the UI. Production (AWS) mode never uses this.
import { monthlySummary, monthlyTrend, shiftMonth, confirmedInMonth } from '../utils/reports.js';
import { receiptsToCsv } from '../utils/csv.js';
import { validateReceiptUpdate } from '../utils/validation.js';

const KEY = 'ledgerlens.demo.receipts.v1';

function isoDaysAgo(monthOffset, day) {
  const now = new Date();
  const d = new Date(now.getFullYear(), now.getMonth() - monthOffset, 1);
  const lastDay = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
  const clamped = Math.min(day, lastDay); // demo seed spreads across the month
  d.setDate(Math.max(1, clamped));
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

let counter = 1048;
function seedReceipt(monthOffset, day, vendor, gstin, totalPaise, category, confidence) {
  counter += 1;
  const invoiceDate = isoDaysAgo(monthOffset, day);
  return {
    receiptId: `R-${counter}`, fileName: `${vendor.replace(/[^A-Za-z0-9]+/g, '_')}.png`,
    fileType: 'image/png', fileSize: 184320, fileUrl: null, previewDataUrl: null,
    vendor, invoiceDate, gstin, totalPaise, category,
    ocrConfidence: confidence, fieldConfidence: null, ocrMode: 'browser',
    status: 'confirmed', demoSeed: true,
    createdAt: `${invoiceDate}T10:00:00.000Z`, updatedAt: `${invoiceDate}T10:00:00.000Z`,
    confirmedAt: `${invoiceDate}T10:05:00.000Z`,
  };
}

function seed() {
  counter = 1048;
  return [
    // Current month (mirrors the reference dashboard vendors)
    seedReceipt(0, 26, 'The Urban Cafe', '27ABCDE1234F1Z5', 73500, 'Food', 96),
    seedReceipt(0, 24, 'IndiGo Airlines', '27AACCI0023F1Z5', 549900, 'Travel', 98),
    seedReceipt(0, 20, 'JetBrains', '27AAACI1234F1Z1', 899900, 'Software', 94),
    seedReceipt(0, 18, 'DMart', '27AAACO5678F1Z8', 234000, 'Other', 92),
    seedReceipt(0, 15, 'Office Depot', '27AAACO9876F1Z2', 325000, 'Office', 97),
    seedReceipt(0, 12, 'Swiggy', '29AAICS1234F1Z7', 124000, 'Food', 95),
    seedReceipt(0, 10, 'Amazon Web Services', '29AAICA1234F1Z3', 345000, 'Software', 93),
    seedReceipt(0, 8, 'Uber India', '27AAECU1234F1Z9', 86000, 'Travel', 91),
    seedReceipt(0, 5, 'Local Bakery', null, 51000, 'Food', 89),
    // Previous months for the trend chart
    seedReceipt(1, 22, 'The Urban Cafe', '27ABCDE1234F1Z5', 98000, 'Food', 95),
    seedReceipt(1, 18, 'SpiceJet', '07AAACS1234F1Z4', 612000, 'Travel', 97),
    seedReceipt(1, 14, 'Microsoft 365', '29AAECM1234F1Z6', 489900, 'Software', 96),
    seedReceipt(1, 9, 'Office Depot', '27AAACO9876F1Z2', 210000, 'Office', 94),
    seedReceipt(2, 21, 'Pizza Hut', '27AAACP1234F1Z8', 145000, 'Food', 93),
    seedReceipt(2, 16, 'IRCTC', '07AAACI1234F1Z2', 285000, 'Travel', 98),
    seedReceipt(2, 11, 'GitHub', '29AAECG1234F1Z5', 164000, 'Software', 95),
    seedReceipt(2, 6, 'DMart', '27AAACO5678F1Z8', 198000, 'Other', 90),
    seedReceipt(3, 20, 'The Urban Cafe', '27ABCDE1234F1Z5', 86000, 'Food', 96),
    seedReceipt(3, 13, 'Adobe Creative Cloud', '29AAECA1234F1Z1', 423600, 'Software', 94),
    seedReceipt(3, 7, 'Ola Cabs', '29AAECO1234F1Z4', 64000, 'Travel', 92),
    seedReceipt(4, 19, 'Burger King', '27AAACB1234F1Z3', 72000, 'Food', 94),
    seedReceipt(4, 12, 'Office Depot', '27AAACO9876F1Z2', 268000, 'Office', 95),
    seedReceipt(4, 5, 'IndiGo Airlines', '27AACCI0023F1Z5', 498000, 'Travel', 97),
    seedReceipt(5, 18, 'Swiggy', '29AAICS1234F1Z7', 98000, 'Food', 93),
    seedReceipt(5, 10, 'JetBrains', '27AAACI1234F1Z1', 899900, 'Software', 94),
    seedReceipt(5, 4, 'DMart', '27AAACO5678F1Z8', 176000, 'Other', 91),
    seedReceipt(1, 25, 'Swiggy', '29AAICS1234F1Z7', 132000, 'Food', 94),
    seedReceipt(1, 4, 'DMart', '27AAACO5678F1Z8', 224000, 'Other', 91),
    seedReceipt(2, 24, 'Amazon Web Services', '29AAICA1234F1Z3', 312000, 'Software', 93),
    seedReceipt(2, 3, 'Office Depot', '27AAACO9876F1Z2', 189000, 'Office', 95),
    seedReceipt(3, 25, 'IndiGo Airlines', '27AACCI0023F1Z5', 524000, 'Travel', 97),
    seedReceipt(3, 16, 'DMart', '27AAACO5678F1Z8', 205000, 'Other', 90),
    seedReceipt(4, 23, 'Microsoft 365', '29AAECM1234F1Z6', 489900, 'Software', 96),
    seedReceipt(4, 15, 'Swiggy', '29AAICS1234F1Z7', 116000, 'Food', 94),
    seedReceipt(5, 22, 'Uber India', '27AAECU1234F1Z9', 78000, 'Travel', 92),
    seedReceipt(5, 14, 'Office Depot', '27AAACO9876F1Z2', 234000, 'Office', 95),
  ];
}

function load() {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return JSON.parse(raw);
  } catch { /* fall through to seed */ }
  const seeded = seed();
  save(seeded);
  return seeded;
}
function save(receipts) {
  try { localStorage.setItem(KEY, JSON.stringify(receipts)); } catch { /* quota */ }
}

export const demoStore = {
  resetDemoData() { save(seed()); },

  async listReceipts(month) {
    let receipts = load();
    if (month) receipts = receipts.filter((r) => !r.invoiceDate || r.invoiceDate.slice(0, 7) === month);
    return receipts.sort((a, b) => String(b.invoiceDate || b.createdAt)
      .localeCompare(String(a.invoiceDate || a.createdAt)));
  },
  async getReceipt(receiptId) {
    return load().find((r) => r.receiptId === receiptId) || null;
  },
  async createReceipt({ fileName, fileType, fileSize, previewDataUrl }) {
    const receipts = load();
    const receipt = {
      receiptId: `R-${Math.random().toString(36).slice(2, 10).toUpperCase()}`,
      fileName, fileType, fileSize, fileUrl: null, previewDataUrl: previewDataUrl || null,
      vendor: null, invoiceDate: null, gstin: null, totalPaise: null,
      category: 'Other', ocrConfidence: null, fieldConfidence: null,
      ocrMode: 'browser', status: 'queued',
      createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(),
      confirmedAt: null,
    };
    receipts.push(receipt);
    save(receipts);
    return receipt;
  },
  async updateReceipt(receiptId, fields) {
    const receipts = load();
    const idx = receipts.findIndex((r) => r.receiptId === receiptId);
    if (idx === -1) throw new Error('Receipt not found.');
    // Same validation as the backend for user-facing updates.
    if ('vendor' in fields || 'gstin' in fields || 'category' in fields
      || 'invoiceDate' in fields || 'totalPaise' in fields) {
      const { errors } = validateReceiptUpdate({
        ...fields, confirm: fields.status === 'confirmed',
      });
      if (errors.length) throw new Error(errors.join(' '));
    }
    receipts[idx] = { ...receipts[idx], ...fields, updatedAt: new Date().toISOString() };
    if (fields.status === 'confirmed' && !receipts[idx].confirmedAt) {
      receipts[idx].confirmedAt = new Date().toISOString();
    }
    save(receipts);
    return receipts[idx];
  },
  async deleteReceipt(receiptId) {
    save(load().filter((r) => r.receiptId !== receiptId));
    return { deleted: true, receiptId };
  },
  async monthlyReport(month) {
    const receipts = load();
    const summary = monthlySummary(receipts, month);
    const previous = monthlySummary(receipts, shiftMonth(month, -1));
    return {
      ...summary,
      previousMonthTotalPaise: previous.totalPaise,
      changePercent: previous.totalPaise > 0
        ? Math.round(((summary.totalPaise - previous.totalPaise) / previous.totalPaise) * 1000) / 10
        : null,
      trend: monthlyTrend(receipts, month, 6),
    };
  },
  async exportCsv(month) {
    const receipts = confirmedInMonth(load(), month)
      .sort((a, b) => String(a.invoiceDate).localeCompare(String(b.invoiceDate)));
    return receiptsToCsv(receipts);
  },
};
