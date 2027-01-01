// Shared receipt field parser used by BOTH OCR modes (browser Tesseract.js
// text posted to the API, and Amazon Textract AnalyzeExpense output).
// It never fabricates values: anything it cannot find is returned as null
// so the Review & Correct screen can highlight it for manual entry.
import { GSTIN_REGEX, normalizeGstin, rupeesToPaise } from '../validators/receiptValidator.js';

const MONTHS = {
  jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6,
  jul: 7, aug: 8, sep: 9, sept: 9, oct: 10, nov: 11, dec: 12,
};

function toIsoDate(year, month, day) {
  const y = Number(year); const m = Number(month); const d = Number(day);
  if (y < 2000 || y > 2100 || m < 1 || m > 12 || d < 1 || d > 31) return null;
  const date = new Date(Date.UTC(y, m - 1, d));
  if (date.getUTCFullYear() !== y || date.getUTCMonth() !== m - 1 || date.getUTCDate() !== d) return null;
  return `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
}

export function parseDateFromText(text) {
  if (!text) return null;
  const patterns = [
    // YYYY-MM-DD
    { re: /\b(20\d{2})[-/.](\d{1,2})[-/.](\d{1,2})\b/, map: (m) => toIsoDate(m[1], m[2], m[3]) },
    // DD/MM/YYYY, DD-MM-YYYY, DD.MM.YYYY (Indian format)
    { re: /\b(\d{1,2})[-/.](\d{1,2})[-/.](20\d{2})\b/, map: (m) => toIsoDate(m[3], m[2], m[1]) },
    // DD/MM/YY
    { re: /\b(\d{1,2})[-/.](\d{1,2})[-/.](\d{2})\b/, map: (m) => toIsoDate(2000 + Number(m[3]), m[2], m[1]) },
    // 24 Dec 2026 / 24-December-2026
    {
      re: /\b(\d{1,2})[\s-]+(jan|feb|mar|apr|may|jun|jul|aug|sept?|oct|nov|dec)[a-z]*[\s,-]+(20\d{2})\b/i,
      map: (m) => toIsoDate(m[3], MONTHS[m[2].toLowerCase()], m[1]),
    },
    // Dec 24, 2026
    {
      re: /\b(jan|feb|mar|apr|may|jun|jul|aug|sept?|oct|nov|dec)[a-z]*\s+(\d{1,2})(?:st|nd|rd|th)?,?\s+(20\d{2})\b/i,
      map: (m) => toIsoDate(m[3], MONTHS[m[1].toLowerCase()], m[2]),
    },
  ];
  for (const { re, map } of patterns) {
    const match = text.match(re);
    if (match) {
      const iso = map(match);
      if (iso) return iso;
    }
  }
  return null;
}

export function extractGstin(text) {
  if (!text) return null;
  // Prefer a value explicitly labelled GSTIN, even if malformed, so the user
  // sees and can correct exactly what OCR read (matches the reference UI).
  const labelled = text.match(/GSTIN\s*[:\-]?\s*([A-Za-z0-9]{10,20})/i);
  if (labelled) return normalizeGstin(labelled[1]);
  const compact = text.toUpperCase().replace(/[^A-Z0-9]/g, '');
  const found = compact.match(/[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]/);
  return found ? found[0] : null;
}

const AMOUNT_RE = /(?:₹|Rs\.?|INR)?\s*([0-9]{1,3}(?:,[0-9]{2,3})*(?:\.[0-9]{1,2})?|[0-9]+(?:\.[0-9]{1,2})?)/gi;

function amountsIn(line) {
  const out = [];
  for (const match of line.matchAll(AMOUNT_RE)) {
    // Skip bare small integers that are likely quantities / invoice numbers
    // unless the line carries a currency marker or decimals.
    const raw = match[1];
    const hasCurrency = /₹|Rs|INR/i.test(match[0]);
    if (!hasCurrency && !raw.includes('.') && !raw.includes(',') && Number(raw) < 10) continue;
    const paise = rupeesToPaise(raw);
    if (paise !== null && paise > 0) out.push(paise);
  }
  return out;
}

export function extractTotalPaise(text) {
  if (!text) return null;
  const lines = text.split(/\r?\n/);
  const totalLabel = /(grand\s*total|total\s*amount|amount\s*payable|net\s*payable|balance\s*due|total\s*due|amount\s*due)/i;
  const plainTotal = /^\s*total\b/i;
  const exclude = /(sub\s*-?\s*total|tax|gst|cgst|sgst|igst|discount|change|cash|qty|quantity)/i;

  for (const line of lines) {
    if (totalLabel.test(line) && !/sub/i.test(line)) {
      const amounts = amountsIn(line);
      if (amounts.length) return Math.max(...amounts);
    }
  }
  for (const line of lines) {
    if (plainTotal.test(line) && !exclude.test(line.replace(/^\s*total/i, ''))) {
      const amounts = amountsIn(line);
      if (amounts.length) return Math.max(...amounts);
    }
  }
  // Fallback: largest amount that is not on a subtotal/tax line.
  let best = null;
  for (const line of lines) {
    if (exclude.test(line)) continue;
    for (const paise of amountsIn(line)) {
      if (best === null || paise > best) best = paise;
    }
  }
  return best;
}

const VENDOR_SKIP = /(tax\s*invoice|invoice|receipt|gstin|bill\s*no|invoice\s*no|date|thank|welcome|cash\s*memo|original|duplicate|shop\s*no|address|phone|tel|email|www\.|http)/i;

export function extractVendor(text) {
  if (!text) return null;
  for (const rawLine of text.split(/\r?\n/)) {
    const line = rawLine.trim().replace(/\s+/g, ' ');
    if (line.length < 3 || line.length > 80) continue;
    if (!/[A-Za-z]{3,}/.test(line)) continue;
    if (VENDOR_SKIP.test(line)) continue;
    if (/^\d/.test(line)) continue;
    // Lines that are mostly an address (contain PIN code) are not vendors.
    if (/\b\d{6}\b/.test(line) && line.includes(',')) continue;
    return line.replace(/[.:-]+$/, '').trim();
  }
  return null;
}

const CATEGORY_KEYWORDS = [
  ['Food', /(cafe|restaurant|coffee|pizza|burger|kitchen|food|bakery|hotel|dhaba|biryani|swiggy|zomato)/i],
  ['Travel', /(airlines?|flight|indigo|spicejet|air\s*india|railway|irctc|uber|ola|taxi|cab|petrol|fuel|travel|makemytrip)/i],
  ['Software', /(software|jetbrains|github|microsoft|adobe|aws|amazon\s*web|google\s*cloud|subscription|license|saas|hosting|domain)/i],
  ['Office', /(office|stationery|depot|supplies|printer|paper|dmart|mart|store|amazon\.in|flipkart)/i],
];

export function suggestCategory(vendor, text = '') {
  const haystack = `${vendor || ''} ${text}`;
  for (const [category, re] of CATEGORY_KEYWORDS) {
    if (re.test(haystack)) return category;
  }
  return 'Other';
}

// words: optional [{ text, confidence }] from the OCR engine. Field
// confidence is only reported when real word confidences are supplied;
// otherwise fields get null (shown as "—" in the UI, never invented).
function fieldConfidence(words, needle) {
  if (!Array.isArray(words) || !needle) return null;
  const target = String(needle).replace(/[^A-Za-z0-9]/g, '').toUpperCase();
  if (!target) return null;
  const hit = words.find(
    (w) => String(w.text || '').replace(/[^A-Za-z0-9]/g, '').toUpperCase() === target,
  );
  return hit && Number.isFinite(hit.confidence) ? Math.round(hit.confidence) : null;
}

export function parseReceiptText(text, { words = null } = {}) {
  const clean = typeof text === 'string' ? text : '';
  const lines = clean.split(/\r?\n/);
  const dateLine = lines.find((l) => /(invoice\s*date|date)/i.test(l) && parseDateFromText(l));
  const invoiceDate = parseDateFromText(dateLine || clean);
  const gstin = extractGstin(clean);
  const totalPaise = extractTotalPaise(clean);
  const vendor = extractVendor(clean);
  return {
    vendor,
    invoiceDate,
    gstin,
    gstinValid: gstin ? GSTIN_REGEX.test(gstin) : null,
    totalPaise,
    suggestedCategory: suggestCategory(vendor, clean),
    fieldConfidence: {
      vendor: fieldConfidence(words, vendor ? vendor.split(' ')[0] : null),
      invoiceDate: null,
      gstin: fieldConfidence(words, gstin),
      total: null,
    },
  };
}
