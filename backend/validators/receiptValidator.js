// Shared validation rules. The GSTIN pattern is the exact regular expression
// from the assignment brief. It validates FORMAT only; it does not verify
// government registration.
export const GSTIN_REGEX = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/;
export const CATEGORIES = ['Food', 'Travel', 'Software', 'Office', 'Other'];
export const MAX_FILE_BYTES = 5 * 1024 * 1024;
export const ALLOWED_CONTENT_TYPES = {
  'image/jpeg': ['.jpg', '.jpeg'],
  'image/png': ['.png'],
  'application/pdf': ['.pdf'],
};

export function normalizeGstin(value) {
  if (value === null || value === undefined) return '';
  return String(value).replace(/[\s-]/g, '').toUpperCase();
}

// Policy: a missing GSTIN is allowed (many small receipts have none) and is
// surfaced as a warning in the UI. A present-but-malformed GSTIN is rejected.
export function validateGstin(value) {
  const gstin = normalizeGstin(value);
  if (!gstin) return { valid: true, gstin: '', missing: true };
  if (!GSTIN_REGEX.test(gstin)) {
    return {
      valid: false,
      gstin,
      missing: false,
      message:
        'Invalid GSTIN. It must be 15 characters in the format: 2 digits, 5 letters, 4 digits, 1 letter, 1 alphanumeric, Z, 1 alphanumeric (e.g. 27ABCDE1234F1Z5).',
    };
  }
  return { valid: true, gstin, missing: false };
}

export function isValidMonth(month) {
  return typeof month === 'string' && /^\d{4}-(0[1-9]|1[0-2])$/.test(month);
}

export function isValidDateString(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const d = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === value;
}

// Money is stored as integer paise everywhere to avoid float errors.
export function rupeesToPaise(value) {
  if (value === null || value === undefined || value === '') return null;
  const cleaned = String(value).replace(/[₹,\s]/g, '').replace(/^(rs\.?|inr)/i, '');
  if (!/^-?\d+(\.\d{1,2})?$/.test(cleaned)) return null;
  const negative = cleaned.startsWith('-');
  const [whole, frac = ''] = cleaned.replace('-', '').split('.');
  const paise = Number(whole) * 100 + Number((frac + '00').slice(0, 2));
  return negative ? -paise : paise;
}

export function validateUpload({ fileName, contentType, fileSize }) {
  const errors = [];
  if (!fileName || typeof fileName !== 'string') errors.push('fileName is required.');
  if (!ALLOWED_CONTENT_TYPES[contentType]) {
    errors.push('Only JPG, PNG and PDF files are supported.');
  } else if (fileName) {
    const lower = fileName.toLowerCase();
    if (!ALLOWED_CONTENT_TYPES[contentType].some((ext) => lower.endsWith(ext))) {
      errors.push('File extension does not match the declared content type.');
    }
  }
  if (!Number.isInteger(fileSize) || fileSize <= 0) errors.push('fileSize must be a positive integer.');
  if (Number.isInteger(fileSize) && fileSize > MAX_FILE_BYTES) {
    errors.push('File is larger than the 5 MB limit.');
  }
  return errors;
}

// Validates a PUT /receipts/{id} payload. Returns { errors, value } where
// value contains only sanitized, present fields.
export function validateReceiptUpdate(body = {}) {
  const errors = [];
  const value = {};
  const confirming = body.confirm === true || body.status === 'confirmed';

  if ('vendor' in body) {
    const vendor = typeof body.vendor === 'string' ? body.vendor.trim() : '';
    if (confirming && !vendor) errors.push('Vendor name must not be empty when confirming.');
    if (vendor.length > 200) errors.push('Vendor name is too long.');
    value.vendor = vendor || null;
  } else if (confirming) {
    // Vendor presence in DB is checked by the handler when not supplied here.
    value._confirming = true;
  }

  if ('invoiceDate' in body) {
    if (body.invoiceDate === null || body.invoiceDate === '') {
      if (confirming) errors.push('Invoice date is required when confirming.');
      value.invoiceDate = null;
    } else if (!isValidDateString(body.invoiceDate)) {
      errors.push('Invoice date must be a valid date in YYYY-MM-DD format.');
    } else {
      value.invoiceDate = body.invoiceDate;
    }
  }

  if ('gstin' in body) {
    const result = validateGstin(body.gstin);
    if (!result.valid) errors.push(result.message);
    else value.gstin = result.gstin || null;
  }

  if ('totalPaise' in body || 'total' in body) {
    const paise = 'totalPaise' in body ? body.totalPaise : rupeesToPaise(body.total);
    if (paise === null || paise === undefined || !Number.isInteger(paise)) {
      errors.push('Total amount must be a valid monetary amount.');
    } else if (paise < 0) {
      errors.push('Total amount must not be negative.');
    } else {
      value.totalPaise = paise;
    }
  } else if (confirming) {
    value._confirming = true;
  }

  if ('category' in body) {
    if (!CATEGORIES.includes(body.category)) {
      errors.push(`Category must be one of: ${CATEGORIES.join(', ')}.`);
    } else {
      value.category = body.category;
    }
  }

  if (confirming) value.status = 'confirmed';
  return { errors, value, confirming };
}
