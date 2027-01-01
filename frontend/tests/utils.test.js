import { describe, test, expect } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { validateGstin, rupeesToPaise } from '../src/utils/validation.js';
import { parseReceiptText as parseFrontend } from '../src/utils/parser.js';
import { parseReceiptText as parseBackend } from '../../backend/utils/parser.js';
import { monthlySummary } from '../src/utils/reports.js';
import { formatINR } from '../src/utils/format.js';
import { receiptsToCsv } from '../src/utils/csv.js';

const fixturesDir = join(dirname(fileURLToPath(import.meta.url)), '../../test-fixtures');

describe('GSTIN validation (exact brief regex)', () => {
  test('valid, malformed, missing, normalisation', () => {
    expect(validateGstin('27ABCDE1234F1Z5').valid).toBe(true);
    expect(validateGstin('27ABCDE1234F1Z').valid).toBe(false);
    expect(validateGstin('27ABCDE1234F1Z55').valid).toBe(false);
    expect(validateGstin('').missing).toBe(true);
    expect(validateGstin(' 27abcde1234f1z5 ').gstin).toBe('27ABCDE1234F1Z5');
  });
});

describe('money', () => {
  test('paise conversion and Indian formatting', () => {
    expect(rupeesToPaise('1,234.50')).toBe(123450);
    expect(formatINR(4285000, { decimals: false })).toBe('₹42,850');
    expect(formatINR(73500)).toBe('₹735.00');
    expect(formatINR(null)).toBe('—');
  });
});

describe('parser parity: frontend copy matches backend on every fixture', () => {
  const names = readdirSync(fixturesDir)
    .filter((f) => f.endsWith('.txt'))
    .map((f) => f.replace('.txt', ''));
  for (const name of names) {
    test(name, () => {
      const text = readFileSync(join(fixturesDir, `${name}.txt`), 'utf8');
      expect(parseFrontend(text)).toEqual(parseBackend(text));
    });
  }
});

describe('dashboard calculation', () => {
  test('confirmed only, invoice-date month, categories add up', () => {
    const receipts = [
      { status: 'confirmed', invoiceDate: '2026-12-05', category: 'Food', totalPaise: 10000 },
      { status: 'confirmed', invoiceDate: '2026-12-06', category: 'Travel', totalPaise: 30000 },
      { status: 'done', invoiceDate: '2026-12-07', category: 'Food', totalPaise: 99900 },
      { status: 'confirmed', invoiceDate: '2026-11-07', category: 'Food', totalPaise: 5000 },
    ];
    const summary = monthlySummary(receipts, '2026-12');
    expect(summary.totalPaise).toBe(40000);
    expect(summary.receiptCount).toBe(2);
    expect(summary.byCategory.reduce((s, c) => s + c.totalPaise, 0)).toBe(40000);
    expect(summary.highestCategory).toBe('Travel');
  });
});

describe('CSV', () => {
  test('BOM, headers, formula injection protection', () => {
    const csv = receiptsToCsv([{
      receiptId: 'R-1', vendor: '=cmd', invoiceDate: '2026-12-01', gstin: '',
      category: 'Food', totalPaise: 100, ocrConfidence: 90, status: 'confirmed',
    }]);
    expect(csv.startsWith('\uFEFFReceipt ID,Vendor')).toBe(true);
    expect(csv).toContain("'=cmd");
  });
});
