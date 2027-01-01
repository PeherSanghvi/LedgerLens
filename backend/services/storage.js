// Private S3 storage via short-lived pre-signed URLs only.
import {
  S3Client, PutObjectCommand, GetObjectCommand, HeadObjectCommand, DeleteObjectCommand,
} from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';

export const UPLOAD_URL_TTL_SECONDS = 300; // 5 minutes
export const VIEW_URL_TTL_SECONDS = 300;

export function createStorage({
  bucket = process.env.RECEIPTS_BUCKET,
  client = null,
} = {}) {
  const s3 = client || new S3Client({});
  return {
    async presignPut(key, contentType, contentLength) {
      return getSignedUrl(s3, new PutObjectCommand({
        Bucket: bucket, Key: key, ContentType: contentType, ContentLength: contentLength,
      }), { expiresIn: UPLOAD_URL_TTL_SECONDS });
    },
    async presignGet(key) {
      return getSignedUrl(s3, new GetObjectCommand({ Bucket: bucket, Key: key }), {
        expiresIn: VIEW_URL_TTL_SECONDS,
      });
    },
    async headObject(key) {
      const res = await s3.send(new HeadObjectCommand({ Bucket: bucket, Key: key }));
      return { contentLength: res.ContentLength, contentType: res.ContentType };
    },
    async deleteObject(key) {
      await s3.send(new DeleteObjectCommand({ Bucket: bucket, Key: key }));
    },
  };
}

export function sanitizeFileName(name) {
  return String(name || 'receipt').replace(/[^A-Za-z0-9._-]/g, '_').slice(0, 120);
}

export function receiptS3Key(userId, receiptId, fileName) {
  return `receipts/${userId}/${receiptId}/${sanitizeFileName(fileName)}`;
}

// Parses receipts/{userId}/{receiptId}/{fileName} back into its parts.
export function parseReceiptS3Key(key) {
  const decoded = decodeURIComponent(String(key).replace(/\+/g, ' '));
  const parts = decoded.split('/');
  if (parts.length < 4 || parts[0] !== 'receipts') return null;
  return { userId: parts[1], receiptId: parts[2], fileName: parts.slice(3).join('/') };
}
