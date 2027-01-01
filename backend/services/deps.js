// Default dependency wiring for Lambda. Handlers accept injected deps so
// tests can substitute in-memory fakes (no AWS calls in tests).
import { createRepository } from './repository.js';
import { createStorage } from './storage.js';
import { createTextractService } from './textract.js';

let cached = null;
export function defaultDeps() {
  if (!cached) {
    cached = {
      repo: createRepository(),
      storage: createStorage(),
      textract: createTextractService(),
      ocrMode: process.env.OCR_MODE || 'browser',
      textractMonthlyLimit: Number(process.env.TEXTRACT_MONTHLY_LIMIT || 90),
    };
  }
  return cached;
}
