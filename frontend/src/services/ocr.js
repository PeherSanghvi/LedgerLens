// Browser OCR: Tesseract.js (lazy-loaded) + PDF.js first-page rendering.
// Worker, core and English language data are bundled under public/ so OCR
// also works offline on Windows. Nothing here calls a paid API.
import { config } from './config.js';

let workerPromise = null;

async function getWorker(onProgress) {
  if (!workerPromise) {
    workerPromise = (async () => {
      const { createWorker } = await import('tesseract.js');
      return createWorker('eng', 1, {
        workerPath: '/tesseract/worker.min.js',
        corePath: '/tesseract',
        langPath: '/tessdata',
        gzip: false,
        logger: (m) => {
          if (onProgress && m.status === 'recognizing text') {
            onProgress(Math.round((m.progress || 0) * 100));
          }
        },
      });
    })();
  }
  return workerPromise;
}

// Renders PDF page 1 to a canvas (browser-mode PDF limit, shown in the UI).
export async function renderPdfFirstPage(file) {
  const pdfjs = await import('pdfjs-dist');
  const workerUrl = (await import('pdfjs-dist/build/pdf.worker.min.mjs?url')).default;
  pdfjs.GlobalWorkerOptions.workerSrc = workerUrl;
  const data = await file.arrayBuffer();
  const pdf = await pdfjs.getDocument({ data }).promise;
  const page = await pdf.getPage(1);
  const viewport = page.getViewport({ scale: 2 });
  const canvas = document.createElement('canvas');
  canvas.width = viewport.width;
  canvas.height = viewport.height;
  await page.render({ canvasContext: canvas.getContext('2d'), viewport }).promise;
  return { canvas, pageCount: pdf.numPages, previewDataUrl: canvas.toDataURL('image/png') };
}

export function fileToDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

// Returns { text, confidence, words, previewDataUrl, pageCount }.
// confidence/words come from the real OCR engine; never invented.
export async function runBrowserOcr(file, { onProgress } = {}) {
  // Documented E2E test hook (demo mode only): lets automated tests inject
  // OCR text while the parser + full UI flow stay real.
  if (config.demoMode && typeof window !== 'undefined' && window.__LEDGERLENS_OCR_TEXT__) {
    return {
      text: window.__LEDGERLENS_OCR_TEXT__,
      confidence: window.__LEDGERLENS_OCR_CONFIDENCE__ ?? null,
      words: null,
      previewDataUrl: file.type.startsWith('image/') ? await fileToDataUrl(file) : null,
      pageCount: 1,
    };
  }
  let image = file;
  let previewDataUrl = null;
  let pageCount = 1;
  if (file.type === 'application/pdf') {
    const rendered = await renderPdfFirstPage(file);
    image = rendered.canvas;
    previewDataUrl = rendered.previewDataUrl;
    pageCount = rendered.pageCount;
  } else {
    previewDataUrl = await fileToDataUrl(file);
  }
  const worker = await getWorker(onProgress);
  const { data } = await worker.recognize(image);
  return {
    text: data.text || '',
    confidence: Number.isFinite(data.confidence) ? Math.round(data.confidence) : null,
    words: (data.words || []).map((w) => ({ text: w.text, confidence: w.confidence })),
    previewDataUrl,
    pageCount,
  };
}
