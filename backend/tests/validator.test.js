import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  validateGstin, rupeesToPaise, validateUpload, validateReceiptUpdate, isValidMonth,
} from '../validators/receiptValidator.js';

test('GSTIN: valid 15-char accepted', () => {
  assert.equal(validateGstin('27ABCDE1234F1Z5').valid, true);
});
test('GSTIN: 14-char rejected', () => {
  assert.equal(validateGstin('27ABCDE1234F1Z').valid, false);
});
test('GSTIN: 16-char rejected', () => {
  assert.equal(validateGstin('27ABCDE1234F1Z55').valid, false);
});
test('GSTIN: malformed pattern rejected', () => {
  assert.equal(validateGstin('27ABCD12345F1Z5').valid, false);
  assert.equal(validateGstin('ABCDEFGHIJKLMNO').valid, false);
});
test('GSTIN: lowercase and spaces normalised', () => {
  const r = validateGstin(' 27abcde1234f1z5 ');
  assert.equal(r.valid, true);
  assert.equal(r.gstin, '27ABCDE1234F1Z5');
});
test('GSTIN: missing is allowed with missing flag (documented policy)', () => {
  const r = validateGstin('');
  assert.equal(r.valid, true);
  assert.equal(r.missing, true);
});
test('money: rupees to integer paise', () => {
  assert.equal(rupeesToPaise('735.00'), 73500);
  assert.equal(rupeesToPaise('₹1,23,456.78'), 12345678);
  assert.equal(rupeesToPaise('abc'), null);
  assert.equal(rupeesToPaise('-50'), -5000);
});
test('upload validation: type, extension, 5MB cap', () => {
  assert.deepEqual(validateUpload({ fileName: 'a.png', contentType: 'image/png', fileSize: 100 }), []);
  assert.ok(validateUpload({ fileName: 'a.gif', contentType: 'image/gif', fileSize: 100 }).length);
  assert.ok(validateUpload({ fileName: 'a.png', contentType: 'application/pdf', fileSize: 100 }).length);
  assert.ok(validateUpload({ fileName: 'a.pdf', contentType: 'application/pdf', fileSize: 6 * 1024 * 1024 }).length);
});
test('receipt update validation', () => {
  assert.ok(validateReceiptUpdate({ category: 'Fun' }).errors.length);
  assert.ok(validateReceiptUpdate({ totalPaise: -1 }).errors.length);
  assert.ok(validateReceiptUpdate({ invoiceDate: '2026-02-31' }).errors.length);
  assert.ok(validateReceiptUpdate({ gstin: 'BAD' }).errors.length);
  assert.deepEqual(validateReceiptUpdate({ vendor: 'Cafe', category: 'Food' }).errors, []);
});
test('month format', () => {
  assert.equal(isValidMonth('2026-12'), true);
  assert.equal(isValidMonth('2026-13'), false);
  assert.equal(isValidMonth('Dec 2026'), false);
});
