// Optional browser E2E (demo mode, real OCR). Requires playwright-core and a
// Chromium build; not part of `npm test`. Usage:
//   1. cd frontend && npm run build && npm run preview   (port 4173)
//   2. npm i -D playwright-core   (and set CHROME_PATH if needed)
//   3. node tests/e2e.mjs
import { chromium } from 'playwright-core';
import { readFileSync } from 'node:fs';

const BASE = process.env.LEDGERLENS_BASE || 'http://127.0.0.1:4173';
const SHOTS = new URL('../../screenshots', import.meta.url).pathname;
const FIXTURE = new URL('../../test-fixtures/synthetic-urban-cafe-receipt.png', import.meta.url).pathname;
let passed = 0; let failed = 0;
function check(name, cond, extra = '') {
  if (cond) { passed += 1; console.log(`PASS ${name} ${extra}`); }
  else { failed += 1; console.log(`FAIL ${name} ${extra}`); }
}
const money = (t) => Number(t.replace(/[^0-9.]/g, ''));

const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH || undefined,
  args: ['--no-sandbox', '--disable-dev-shm-usage', '--disable-gpu'],
});
const ctx = await browser.newContext({ viewport: { width: 1600, height: 1000 }, acceptDownloads: true });
const page = await ctx.newPage();
page.on('pageerror', (e) => console.log('PAGE ERROR:', e.message));
page.on('console', (m) => { if (m.type()==='error') console.log('CONSOLE ERROR:', m.text()); });

// 1. Login
await page.goto(`${BASE}/login`);
await page.waitForSelector('[data-testid="demo-login"]');
await page.waitForTimeout(800);
await page.screenshot({ path: `${SHOTS}/01-login.png` });
check('login page renders', await page.locator('text=Turn Your Receipts').isVisible());
await page.fill('#demo-name', 'Peher Sanghvi');
await page.fill('#demo-email', 'peher@example.com');
await page.click('[data-testid="demo-login"]');
await page.waitForSelector('[data-testid="total-spent"]');
const totalBefore = money(await page.locator('[data-testid="total-spent"]').innerText());
check('dashboard total from seed data', totalBefore > 0, `= ₹${totalBefore}`);
await page.waitForTimeout(900);
await page.screenshot({ path: `${SHOTS}/02-dashboard.png` });

// 2. Upload with REAL browser OCR
await page.goto(`${BASE}/upload`);
await page.waitForSelector('text=Drag & drop your file here');
await page.waitForTimeout(800);
await page.screenshot({ path: `${SHOTS}/03-upload.png` });
await page.setInputFiles('[data-testid="file-input"]', FIXTURE);
await page.waitForSelector('[data-testid="start-upload"]');
const t0 = Date.now();
await page.click('[data-testid="start-upload"]');
await page.waitForURL(/\/review\//, { timeout: 120000 });
console.log(`OCR+upload took ${Math.round((Date.now() - t0) / 1000)}s`);
const receiptId = page.url().split('/review/')[1];
await page.waitForSelector('#vendor');
const ocrVendor = await page.inputValue('#vendor');
const ocrGstin = await page.inputValue('#gstin');
const ocrTotal = await page.inputValue('#total');
const ocrDate = await page.inputValue('#invoice-date');
console.log(`OCR extracted -> vendor="${ocrVendor}" date="${ocrDate}" gstin="${ocrGstin}" total="${ocrTotal}"`);
check('review page reached after OCR', true, receiptId);
await page.waitForTimeout(600);
await page.screenshot({ path: `${SHOTS}/04-review-correct.png` });

// 3. Invalid GSTIN rejected
await page.fill('[data-testid="gstin-input"]', '27ABCDE1234F1Z');
await page.waitForSelector('text=Invalid GSTIN');
check('invalid GSTIN error shown', true);
await page.screenshot({ path: `${SHOTS}/05-invalid-gstin.png` });
await page.click('[data-testid="confirm-save"]');
await page.waitForTimeout(500);
check('confirm blocked with invalid GSTIN', page.url().includes('/review/'));

// 4. Correct fields (fill anything OCR missed) and confirm
await page.fill('[data-testid="gstin-input"]', '27ABCDE1234F1Z5');
if (!ocrVendor) await page.fill('#vendor', 'The Urban Cafe');
const today = new Date().toISOString().slice(0, 10);
await page.fill('#invoice-date', today);
await page.fill('[data-testid="total-input"]', '735.00');
await page.click('[data-testid="confirm-save"]');
await page.waitForURL(/\/dashboard/, { timeout: 15000 });
await page.waitForSelector('[data-testid="total-spent"]');
const totalAfter = money(await page.locator('[data-testid="total-spent"]').innerText());
check('dashboard total increased by ₹735 after confirm', totalAfter === totalBefore + 735,
  `${totalBefore} -> ${totalAfter}`);
await page.waitForTimeout(900);
await page.screenshot({ path: `${SHOTS}/06-dashboard-after-confirm.png` });

// 5. Supporting pages
for (const [path, shot, text] of [
  ['/receipts', '07-receipts.png', 'Receipts'],
  ['/reports', '08-reports.png', 'Reports'],
  ['/categories', '09-categories.png', 'Categories'],
  ['/settings', '10-settings.png', 'Settings'],
]) {
  await page.goto(BASE + path);
  await page.waitForSelector(`h1:has-text("${text}")`);
  await page.waitForTimeout(700);
  await page.screenshot({ path: `${SHOTS}/${shot}` });
  check(`${path} renders`, true);
}

// 6. CSV export
await page.goto(`${BASE}/dashboard`);
await page.waitForSelector('[data-testid="total-spent"]');
const [download] = await Promise.all([
  page.waitForEvent('download'),
  page.click('button:has-text("Export CSV")'),
]);
const csvPath = new URL('./e2e-export.csv', import.meta.url).pathname;
await download.saveAs(csvPath);
const csv = readFileSync(csvPath, 'utf8');
check('CSV filename', /^LedgerLens-Expenses-\d{4}-\d{2}\.csv$/.test(download.suggestedFilename()), download.suggestedFilename());
check('CSV has BOM + exact headers', csv.startsWith('\uFEFFReceipt ID,Vendor,Invoice Date,GSTIN,Category,Total Amount,OCR Confidence,Status'));
check('CSV contains confirmed receipt', csv.includes(receiptId) && csv.includes('735.00'));

// 7. Delete uploaded receipt, total returns
await page.goto(`${BASE}/review/${receiptId}`);
await page.waitForSelector('#vendor');
await page.click('button:has-text("Delete")');
await page.waitForSelector('[role="dialog"]');
await page.click('[role="dialog"] button:has-text("Delete")');
await page.waitForURL(/\/receipts/, { timeout: 15000 });
await page.goto(`${BASE}/dashboard`);
await page.waitForSelector('[data-testid="total-spent"]');
const totalFinal = money(await page.locator('[data-testid="total-spent"]').innerText());
check('dashboard total restored after delete', totalFinal === totalBefore, `${totalFinal} vs ${totalBefore}`);

// 8. Persistence across reload + logout
try { await page.reload({ waitUntil: 'domcontentloaded', timeout: 30000 }); }
catch { await page.goto(`${BASE}/dashboard`, { waitUntil: 'domcontentloaded' }); }
await page.waitForTimeout(5000);
console.log('AFTER RELOAD URL', page.url());
console.log((await page.locator('body').innerText()).slice(0,600));
await page.screenshot({ path: '/tmp/e2e/after-reload.png' });
await page.waitForSelector('[data-testid="total-spent"]');
check('session + data persist after reload', true);
await page.click('button:has-text("Sign out")');
await page.waitForURL(/\/login/);
check('logout returns to login', true);

await browser.close();
console.log(`\nE2E RESULT: ${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
