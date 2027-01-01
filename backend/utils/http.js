export function json(statusCode, body) {
  return {
    statusCode,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  };
}

export function errorResponse(statusCode, code, message, details) {
  return json(statusCode, { error: { code, message, ...(details ? { details } : {}) } });
}

export function parseBody(event) {
  if (!event.body) return {};
  try {
    const raw = event.isBase64Encoded
      ? Buffer.from(event.body, 'base64').toString('utf8')
      : event.body;
    return JSON.parse(raw);
  } catch {
    return null; // caller returns 400
  }
}

// Public shape of a receipt: never leaks internal keys beyond what UI needs.
export function publicReceipt(r, extra = {}) {
  if (!r) return null;
  return {
    receiptId: r.receiptId,
    fileName: r.fileName || null,
    fileType: r.fileType || null,
    fileSize: r.fileSize ?? null,
    vendor: r.vendor ?? null,
    invoiceDate: r.invoiceDate ?? null,
    gstin: r.gstin ?? null,
    totalPaise: r.totalPaise ?? null,
    category: r.category ?? null,
    ocrConfidence: r.ocrConfidence ?? null,
    fieldConfidence: r.fieldConfidence ?? null,
    ocrMode: r.ocrMode ?? null,
    status: r.status,
    createdAt: r.createdAt,
    updatedAt: r.updatedAt,
    confirmedAt: r.confirmedAt ?? null,
    ...extra,
  };
}
