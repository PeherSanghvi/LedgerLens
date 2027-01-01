// CSV export: Excel-compatible (UTF-8 BOM), RFC-4180 quoting and
// spreadsheet formula-injection protection.
export const CSV_COLUMNS = [
  'Receipt ID', 'Vendor', 'Invoice Date', 'GSTIN',
  'Category', 'Total Amount', 'OCR Confidence', 'Status',
];

function escapeCell(value) {
  let text = value === null || value === undefined ? '' : String(value);
  // Formula injection: a cell starting with = + - @ (or tab/CR) can execute
  // as a formula in Excel/Sheets. Prefix with a single quote to neutralise.
  if (/^[=+\-@\t\r]/.test(text)) text = `'${text}`;
  if (/[",\r\n]/.test(text)) text = `"${text.replace(/"/g, '""')}"`;
  return text;
}

export function receiptsToCsv(receipts) {
  const rows = [CSV_COLUMNS.join(',')];
  for (const r of receipts) {
    rows.push([
      r.receiptId,
      r.vendor || '',
      r.invoiceDate || '',
      r.gstin || '',
      r.category || '',
      r.totalPaise === null || r.totalPaise === undefined ? '' : (r.totalPaise / 100).toFixed(2),
      r.ocrConfidence === null || r.ocrConfidence === undefined ? '' : Math.round(r.ocrConfidence),
      r.status || '',
    ].map(escapeCell).join(','));
  }
  return `\uFEFF${rows.join('\r\n')}\r\n`;
}

export function csvFilename(month) {
  return `LedgerLens-Expenses-${month}.csv`;
}
