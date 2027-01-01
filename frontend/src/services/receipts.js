// Receipt service facade: one contract, two transports.
// - Demo mode  -> localStorage store (same validation/report rules).
// - AWS mode   -> API Gateway + Lambda + S3 pre-signed URLs + Cognito JWT.
import { config } from './config.js';
import { getAccessToken, logout } from './auth.js';
import { demoStore } from './demoStore.js';
import { runBrowserOcr } from './ocr.js';
import { parseReceiptText } from '../utils/parser.js';
import { validateUpload } from '../utils/validation.js';

async function api(path, options = {}) {
  const token = getAccessToken();
  if (!token) { logout(); throw new Error('Session expired. Please sign in again.'); }
  const res = await fetch(`${config.apiBaseUrl}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
      ...(options.headers || {}),
    },
  });
  if (res.status === 401) { logout(); throw new Error('Session expired. Please sign in again.'); }
  if (!res.ok) {
    const data = await res.json().catch(() => null);
    throw new Error(data?.error?.message || `Request failed (${res.status}).`);
  }
  return res;
}

function uploadWithProgress(url, file, onProgress) {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('PUT', url);
    xhr.setRequestHeader('Content-Type', file.type);
    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable && onProgress) onProgress(Math.round((e.loaded / e.total) * 100));
    };
    xhr.onload = () => (xhr.status >= 200 && xhr.status < 300
      ? resolve() : reject(new Error(`Upload failed (${xhr.status}).`)));
    xhr.onerror = () => reject(new Error('Upload failed. Check your connection and retry.'));
    xhr.send(file);
  });
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export const receiptsService = {
  async listReceipts(month) {
    if (config.demoMode) return demoStore.listReceipts(month);
    const qs = month ? `?month=${month}` : '';
    return (await (await api(`/receipts${qs}`)).json()).receipts;
  },
  async getReceipt(receiptId) {
    if (config.demoMode) return demoStore.getReceipt(receiptId);
    return (await (await api(`/receipts/${receiptId}`)).json()).receipt;
  },
  async updateReceipt(receiptId, fields) {
    if (config.demoMode) return demoStore.updateReceipt(receiptId, fields);
    const { confirm, ...rest } = fields;
    return (await (await api(`/receipts/${receiptId}`, {
      method: 'PUT',
      body: JSON.stringify({ ...rest, ...(confirm || fields.status === 'confirmed' ? { confirm: true } : {}) }),
    })).json()).receipt;
  },
  async deleteReceipt(receiptId) {
    if (config.demoMode) return demoStore.deleteReceipt(receiptId);
    return (await api(`/receipts/${receiptId}`, { method: 'DELETE' })).json();
  },
  async monthlyReport(month) {
    if (config.demoMode) return demoStore.monthlyReport(month);
    return (await api(`/reports/monthly?month=${month}`)).json();
  },
  async exportCsv(month) {
    if (config.demoMode) return demoStore.exportCsv(month);
    return (await api(`/reports/export?month=${month}`)).text();
  },

  // Full upload pipeline. onStage(stage, percent) with stage in
  // queued | uploading | reading | done. Returns the processed receipt.
  async uploadReceipt(file, { onStage } = {}) {
    const errors = validateUpload({
      fileName: file.name, contentType: file.type, fileSize: file.size,
    });
    if (errors.length) throw new Error(errors.join(' '));
    const stage = (s, p) => onStage && onStage(s, p);

    if (config.demoMode) {
      stage('queued', 0);
      const receipt = await demoStore.createReceipt({
        fileName: file.name, fileType: file.type, fileSize: file.size,
      });
      // Simulated transfer progress for the local store (labelled demo mode).
      for (const p of [25, 55, 85, 100]) { stage('uploading', p); await sleep(120); }
      await demoStore.updateReceipt(receipt.receiptId, { status: 'reading' });
      stage('reading', 0);
      try {
        const ocr = await runBrowserOcr(file, { onProgress: (p) => stage('reading', p) });
        const parsed = parseReceiptText(ocr.text, { words: ocr.words });
        const updated = await demoStore.updateReceipt(receipt.receiptId, {
          vendor: parsed.vendor, invoiceDate: parsed.invoiceDate,
          gstin: parsed.gstin, totalPaise: parsed.totalPaise,
          category: parsed.suggestedCategory,
          ocrConfidence: ocr.confidence, fieldConfidence: parsed.fieldConfidence,
          previewDataUrl: ocr.previewDataUrl, status: 'done',
        });
        stage('done', 100);
        return { ...updated, ocrPageCount: ocr.pageCount };
      } catch (err) {
        const updated = await demoStore.updateReceipt(receipt.receiptId, { status: 'done' });
        stage('done', 100);
        return { ...updated, ocrError: err.message };
      }
    }

    // AWS mode
    stage('queued', 0);
    const { receiptId, uploadUrl } = await (await api('/receipts/upload-url', {
      method: 'POST',
      body: JSON.stringify({ fileName: file.name, contentType: file.type, fileSize: file.size }),
    })).json();
    stage('uploading', 0);
    await uploadWithProgress(uploadUrl, file, (p) => stage('uploading', p));

    if (config.ocrMode === 'textract') {
      stage('reading', 0);
      for (let attempt = 0; attempt < 30; attempt += 1) {
        const receipt = await this.getReceipt(receiptId);
        if (receipt.status === 'done' || receipt.status === 'confirmed') {
          stage('done', 100);
          return receipt;
        }
        if (receipt.status === 'failed') {
          throw new Error('Textract processing failed or the monthly limit was reached. Try browser OCR mode.');
        }
        await sleep(2000);
      }
      throw new Error('OCR is taking longer than expected. Check the Receipts page shortly.');
    }

    stage('reading', 0);
    const ocr = await runBrowserOcr(file, { onProgress: (p) => stage('reading', p) });
    const { receipt } = await (await api(`/receipts/${receiptId}/ocr-text`, {
      method: 'POST',
      body: JSON.stringify({ text: ocr.text, confidence: ocr.confidence, words: ocr.words }),
    })).json();
    stage('done', 100);
    return { ...receipt, previewDataUrl: ocr.previewDataUrl, ocrPageCount: ocr.pageCount };
  },
};

export function downloadCsv(csvText, month) {
  const blob = new Blob([csvText], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `LedgerLens-Expenses-${month}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}
