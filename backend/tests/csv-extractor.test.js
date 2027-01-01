import { test } from 'node:test';
import assert from 'node:assert/strict';
import { receiptsToCsv } from '../utils/csv.js';
import { makeFakeDeps, seedReceipt } from './helpers.js';
import { createHandler as extractor } from '../handlers/extractor.js';

test('CSV escaping: commas, quotes, formula injection', () => {
  const csv = receiptsToCsv([
    { receiptId: 'R-1', vendor: 'Cafe, "Best"', invoiceDate: '2026-12-01', gstin: '', category: 'Food', totalPaise: 10000, ocrConfidence: 90, status: 'confirmed' },
    { receiptId: 'R-2', vendor: '=HYPERLINK("http://evil")', invoiceDate: '2026-12-02', gstin: '', category: 'Other', totalPaise: 500, ocrConfidence: null, status: 'confirmed' },
    { receiptId: 'R-3', vendor: '+2+2', invoiceDate: '2026-12-03', gstin: '', category: 'Other', totalPaise: 500, ocrConfidence: null, status: 'confirmed' },
  ]);
  assert.ok(csv.includes('"Cafe, ""Best"""'));
  assert.ok(csv.includes("'=HYPERLINK"));
  assert.ok(csv.includes("'+2+2"));
});

function s3Event(key) {
  return { Records: [{ s3: { object: { key } } }] };
}

test('extractor browser mode: marks reading, never calls Textract', async () => {
  const { deps, store, objects, calls } = makeFakeDeps({ ocrMode: 'browser' });
  const r = seedReceipt(store, { status: 'queued' });
  objects.set(r.s3Key, { contentLength: 12345, contentType: 'image/png' });
  const res = await extractor(deps)(s3Event(r.s3Key));
  assert.equal(res.results[0].status, 'reading');
  assert.equal(calls.textract, 0);
  assert.equal(store.get('user-a|R-SEED0001').status, 'reading');
});

test('extractor: invalid upload removed and marked failed', async () => {
  const { deps, store, objects, calls } = makeFakeDeps();
  const r = seedReceipt(store, { status: 'queued' });
  objects.set(r.s3Key, { contentLength: 9 * 1024 * 1024, contentType: 'image/png' });
  const res = await extractor(deps)(s3Event(r.s3Key));
  assert.equal(res.results[0].failed, 'invalid-upload-removed');
  assert.equal(calls.deletedObjects.length, 1);
  assert.equal(store.get('user-a|R-SEED0001').status, 'failed');
});

test('extractor: duplicate event on confirmed receipt is skipped', async () => {
  const { deps, store, objects } = makeFakeDeps({ ocrMode: 'textract' });
  const r = seedReceipt(store, { status: 'confirmed' });
  objects.set(r.s3Key, { contentLength: 100, contentType: 'image/png' });
  const res = await extractor(deps)(s3Event(r.s3Key));
  assert.equal(res.results[0].skipped, 'already-processed');
});

test('extractor textract mode: analyzes and saves parsed fields', async () => {
  const { deps, store, objects, calls } = makeFakeDeps({ ocrMode: 'textract' });
  const r = seedReceipt(store, { status: 'queued', vendor: null });
  objects.set(r.s3Key, { contentLength: 100, contentType: 'image/png' });
  const res = await extractor(deps)(s3Event(r.s3Key));
  assert.equal(res.results[0].status, 'done');
  assert.equal(calls.textract, 1);
  assert.equal(store.get('user-a|R-SEED0001').totalPaise, 73500);
});

test('textract cap: reservation stops at monthly limit', async () => {
  const { deps, store, objects, usage } = makeFakeDeps({ ocrMode: 'textract', textractLimit: 2 });
  usage.set(new Date().toISOString().slice(0, 7), 2); // already at cap
  const r = seedReceipt(store, { status: 'queued' });
  objects.set(r.s3Key, { contentLength: 100, contentType: 'image/png' });
  const res = await extractor(deps)(s3Event(r.s3Key));
  assert.equal(res.results[0].failed, 'textract-limit-reached-use-browser-ocr');
});

test('reserveTextractPage: atomic counter semantics (fake mirrors Dynamo condition)', async () => {
  const { deps } = makeFakeDeps();
  assert.equal(await deps.repo.reserveTextractPage('2027-01', 2), true);
  assert.equal(await deps.repo.reserveTextractPage('2027-01', 2), true);
  assert.equal(await deps.repo.reserveTextractPage('2027-01', 2), false);
  assert.equal(await deps.repo.reserveTextractPage('2027-02', 2), true);
});
