import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { parseReceiptText, parseDateFromText } from '../utils/parser.js';

const fixturesDir = join(dirname(fileURLToPath(import.meta.url)), '../../test-fixtures');
const names = readdirSync(fixturesDir)
  .filter((f) => f.endsWith('.expected.json'))
  .map((f) => f.replace('.expected.json', ''));

for (const name of names) {
  test(`parser fixture: ${name}`, () => {
    const text = readFileSync(join(fixturesDir, `${name}.txt`), 'utf8');
    const expected = JSON.parse(readFileSync(join(fixturesDir, `${name}.expected.json`), 'utf8'));
    const parsed = parseReceiptText(text);
    assert.equal(parsed.vendor, expected.vendor, 'vendor');
    assert.equal(parsed.invoiceDate, expected.invoiceDate, 'invoiceDate');
    assert.equal(parsed.gstin, expected.gstin, 'gstin');
    assert.equal(parsed.totalPaise, expected.totalPaise, 'totalPaise');
    assert.equal(parsed.suggestedCategory, expected.suggestedCategory, 'category');
  });
}

test('parser never fabricates confidence without word data', () => {
  const parsed = parseReceiptText('Cafe\nGSTIN: 27ABCDE1234F1Z5\nTotal 100.00');
  assert.deepEqual(parsed.fieldConfidence, {
    vendor: null, invoiceDate: null, gstin: null, total: null,
  });
});

test('parser uses real word confidence when supplied', () => {
  const parsed = parseReceiptText('Cafe\nGSTIN: 27ABCDE1234F1Z5\nTotal 100.00', {
    words: [{ text: '27ABCDE1234F1Z5', confidence: 62.4 }],
  });
  assert.equal(parsed.fieldConfidence.gstin, 62);
});

test('date formats', () => {
  assert.equal(parseDateFromText('24/12/2026'), '2026-12-24');
  assert.equal(parseDateFromText('24-12-2026'), '2026-12-24');
  assert.equal(parseDateFromText('2026-12-24'), '2026-12-24');
  assert.equal(parseDateFromText('24 Dec 2026'), '2026-12-24');
  assert.equal(parseDateFromText('Dec 24, 2026'), '2026-12-24');
  assert.equal(parseDateFromText('31/02/2026'), null); // invalid day rejected
  assert.equal(parseDateFromText('no date here'), null);
});
