import { test } from 'node:test';
import assert from 'node:assert/strict';
import { makeFakeDeps, apiEvent, seedReceipt } from './helpers.js';
import { createHandler as uploadUrl } from '../handlers/uploadUrl.js';
import { createHandler as ocrText } from '../handlers/ocrText.js';
import { createHandler as listReceipts } from '../handlers/listReceipts.js';
import { createHandler as getReceipt } from '../handlers/getReceipt.js';
import { createHandler as updateReceipt } from '../handlers/updateReceipt.js';
import { createHandler as deleteReceipt } from '../handlers/deleteReceipt.js';
import { createHandler as monthlyReport } from '../handlers/monthlyReport.js';
import { createHandler as exportReport } from '../handlers/exportReport.js';

const body = (res) => JSON.parse(res.body);

test('upload-url: creates queued receipt and presigned URL', async () => {
  const { deps, store } = makeFakeDeps();
  const res = await uploadUrl(deps)(apiEvent({
    body: { fileName: 'bill.png', contentType: 'image/png', fileSize: 2048 },
  }));
  assert.equal(res.statusCode, 201);
  const { receiptId, uploadUrl: url } = body(res);
  assert.ok(receiptId.startsWith('R-'));
  assert.ok(url.includes(receiptId));
  assert.equal(store.get(`user-a|${receiptId}`).status, 'queued');
});

test('upload-url: rejects oversize, bad type, unauthenticated', async () => {
  const { deps } = makeFakeDeps();
  const h = uploadUrl(deps);
  assert.equal((await h(apiEvent({ body: { fileName: 'a.png', contentType: 'image/png', fileSize: 9e6 } }))).statusCode, 400);
  assert.equal((await h(apiEvent({ body: { fileName: 'a.exe', contentType: 'application/x-msdownload', fileSize: 10 } }))).statusCode, 400);
  assert.equal((await h(apiEvent({ userId: null, body: { fileName: 'a.png', contentType: 'image/png', fileSize: 10 } }))).statusCode, 401);
});

test('ocr-text: parses and saves extracted fields', async () => {
  const { deps, store } = makeFakeDeps();
  seedReceipt(store, { status: 'reading', vendor: null, totalPaise: null });
  const res = await ocrText(deps)(apiEvent({
    pathParameters: { receiptId: 'R-SEED0001' },
    body: { text: 'THE URBAN CAFE\nDate: 24 Dec 2026\nGSTIN: 27ABCDE1234F1Z5\nTotal 735.00', confidence: 87 },
  }));
  assert.equal(res.statusCode, 200);
  const r = body(res).receipt;
  assert.equal(r.vendor, 'THE URBAN CAFE');
  assert.equal(r.totalPaise, 73500);
  assert.equal(r.status, 'done');
  assert.equal(r.ocrConfidence, 87);
});

test('cross-user isolation: B cannot read, update, delete or OCR A receipt', async () => {
  const { deps, store } = makeFakeDeps();
  seedReceipt(store);
  const asB = (extra) => apiEvent({ userId: 'user-b', pathParameters: { receiptId: 'R-SEED0001' }, ...extra });
  assert.equal((await getReceipt(deps)(asB())).statusCode, 404);
  assert.equal((await updateReceipt(deps)(asB({ body: { vendor: 'Hacked' } }))).statusCode, 404);
  assert.equal((await deleteReceipt(deps)(asB())).statusCode, 404);
  assert.equal((await ocrText(deps)(asB({ body: { text: 'x' } }))).statusCode, 404);
  assert.equal(store.get('user-a|R-SEED0001').vendor, 'The Urban Cafe');
});

test('list: month filter by invoiceDate, invalid month rejected', async () => {
  const { deps, store } = makeFakeDeps();
  seedReceipt(store);
  seedReceipt(store, { receiptId: 'R-SEED0002', invoiceDate: '2026-11-10' });
  const h = listReceipts(deps);
  const dec = body(await h(apiEvent({ query: { month: '2026-12' } })));
  assert.equal(dec.receipts.length, 1);
  assert.equal((await h(apiEvent({ query: { month: '2026-13' } }))).statusCode, 400);
  assert.equal(body(await h(apiEvent())).receipts.length, 2);
});

test('get: returns presigned file URL; missing receipt 404', async () => {
  const { deps, store } = makeFakeDeps();
  seedReceipt(store);
  const res = await getReceipt(deps)(apiEvent({ pathParameters: { receiptId: 'R-SEED0001' } }));
  assert.ok(body(res).receipt.fileUrl.includes('fake-s3'));
  assert.equal((await getReceipt(deps)(apiEvent({ pathParameters: { receiptId: 'R-NOPE' } }))).statusCode, 404);
});

test('update: GSTIN/category/amount validation and confirm flow', async () => {
  const { deps, store } = makeFakeDeps();
  seedReceipt(store, { status: 'done', confirmedAt: null });
  const h = updateReceipt(deps);
  const ev = (b) => apiEvent({ pathParameters: { receiptId: 'R-SEED0001' }, body: b });
  assert.equal((await h(ev({ gstin: '27ABCDE1234F1Z' }))).statusCode, 400);
  assert.equal((await h(ev({ category: 'Fun' }))).statusCode, 400);
  assert.equal((await h(ev({ totalPaise: -5 }))).statusCode, 400);
  const ok = await h(ev({ gstin: '27abcde1234f1z5', confirm: true }));
  assert.equal(ok.statusCode, 200);
  assert.equal(body(ok).receipt.status, 'confirmed');
  assert.equal(body(ok).receipt.gstin, '27ABCDE1234F1Z5');
  assert.ok(body(ok).receipt.confirmedAt);
});

test('delete: removes record and S3 object', async () => {
  const { deps, store, calls } = makeFakeDeps();
  seedReceipt(store);
  const res = await deleteReceipt(deps)(apiEvent({ pathParameters: { receiptId: 'R-SEED0001' } }));
  assert.equal(res.statusCode, 200);
  assert.equal(store.size, 0);
  assert.equal(calls.deletedObjects.length, 1);
});

test('monthly report: confirmed only, category totals add up, trend 6 months', async () => {
  const { deps, store } = makeFakeDeps();
  seedReceipt(store); // Food 735 Dec confirmed
  seedReceipt(store, { receiptId: 'R-2', category: 'Travel', totalPaise: 549900, invoiceDate: '2026-12-20' });
  seedReceipt(store, { receiptId: 'R-3', status: 'done', totalPaise: 99900 }); // not confirmed
  seedReceipt(store, { receiptId: 'R-4', invoiceDate: '2026-11-05', totalPaise: 10000 });
  const res = await monthlyReport(deps)(apiEvent({ query: { month: '2026-12' } }));
  const report = body(res);
  assert.equal(report.totalPaise, 73500 + 549900);
  assert.equal(report.receiptCount, 2);
  assert.equal(report.byCategory.reduce((s, c) => s + c.totalPaise, 0), report.totalPaise);
  assert.equal(report.highestCategory, 'Travel');
  assert.equal(report.trend.length, 6);
  assert.equal(report.trend[5].month, '2026-12');
});

test('export: CSV headers, BOM, filename, confirmed month only', async () => {
  const { deps, store } = makeFakeDeps();
  seedReceipt(store);
  seedReceipt(store, { receiptId: 'R-2', status: 'done' });
  const res = await exportReport(deps)(apiEvent({ query: { month: '2026-12' } }));
  assert.equal(res.statusCode, 200);
  assert.equal(res.headers['Content-Disposition'], 'attachment; filename="LedgerLens-Expenses-2026-12.csv"');
  assert.ok(res.body.startsWith('\uFEFFReceipt ID,Vendor,Invoice Date,GSTIN,Category,Total Amount,OCR Confidence,Status'));
  assert.ok(res.body.includes('735.00'));
  assert.equal(res.body.trim().split('\r\n').length, 2);
});
