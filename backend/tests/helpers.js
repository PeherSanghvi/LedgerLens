// In-memory fakes implementing the same interfaces as DynamoDB/S3/Textract.
export function makeFakeDeps({ ocrMode = 'browser', textractLimit = 90 } = {}) {
  const store = new Map(); // `${userId}|${receiptId}` -> receipt
  const objects = new Map(); // s3Key -> { contentLength, contentType }
  const usage = new Map(); // month -> pagesUsed
  const calls = { textract: 0, deletedObjects: [] };

  const repo = {
    async putReceipt(r) { store.set(`${r.userId}|${r.receiptId}`, { ...r }); return r; },
    async getReceipt(userId, receiptId) {
      const r = store.get(`${userId}|${receiptId}`);
      return r ? { ...r } : null;
    },
    async listByUser(userId) {
      return [...store.values()].filter((r) => r.userId === userId).map((r) => ({ ...r }));
    },
    async updateReceipt(userId, receiptId, fields) {
      const key = `${userId}|${receiptId}`;
      if (!store.has(key)) throw new Error('ConditionalCheckFailedException');
      const updated = { ...store.get(key), ...fields };
      store.set(key, updated);
      return { ...updated };
    },
    async deleteReceipt(userId, receiptId) { store.delete(`${userId}|${receiptId}`); },
    async reserveTextractPage(month, limit) {
      const used = usage.get(month) || 0;
      if (used >= limit) return false;
      usage.set(month, used + 1);
      return true;
    },
  };
  const storage = {
    async presignPut(key) { return `https://fake-s3.example/${key}?put=1`; },
    async presignGet(key) { return `https://fake-s3.example/${key}?get=1`; },
    async headObject(key) {
      const obj = objects.get(key);
      if (!obj) throw new Error('NotFound');
      return obj;
    },
    async deleteObject(key) { calls.deletedObjects.push(key); objects.delete(key); },
  };
  const textract = {
    async analyzeExpense() {
      calls.textract += 1;
      return {
        text: 'THE URBAN CAFE\nDate: 24 Dec 2026\nGSTIN: 27ABCDE1234F1Z5\nGrand Total: 735.00',
        confidence: 91,
      };
    },
  };
  return {
    deps: { repo, storage, textract, ocrMode, textractMonthlyLimit: textractLimit },
    store, objects, usage, calls,
  };
}

export function apiEvent({ userId = 'user-a', body, pathParameters, query } = {}) {
  return {
    body: body === undefined ? undefined : JSON.stringify(body),
    pathParameters,
    queryStringParameters: query,
    requestContext: userId
      ? { authorizer: { jwt: { claims: { sub: userId } } } }
      : {},
  };
}

export function seedReceipt(store, overrides = {}) {
  const r = {
    userId: 'user-a', receiptId: 'R-SEED0001', fileName: 'receipt.png',
    fileType: 'image/png', fileSize: 12345,
    s3Key: 'receipts/user-a/R-SEED0001/receipt.png',
    vendor: 'The Urban Cafe', invoiceDate: '2026-12-24',
    gstin: '27ABCDE1234F1Z5', totalPaise: 73500, category: 'Food',
    ocrConfidence: 87, fieldConfidence: null, ocrMode: 'browser',
    status: 'confirmed', createdAt: '2026-12-24T10:00:00.000Z',
    updatedAt: '2026-12-24T10:00:00.000Z', confirmedAt: '2026-12-24T10:05:00.000Z',
    ...overrides,
  };
  store.set(`${r.userId}|${r.receiptId}`, r);
  return r;
}
