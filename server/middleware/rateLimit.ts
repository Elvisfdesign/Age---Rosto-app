import type { NextFunction, Request, Response } from 'express';

interface BucketEntry {
  count: number;
  resetAt: number;
}

export function createRateLimiter(options: {
  windowMs: number;
  maxRequests: number;
  message: string;
}) {
  const buckets = new Map<string, BucketEntry>();

  const sweep = setInterval(() => {
    const now = Date.now();
    for (const [key, entry] of buckets.entries()) {
      if (now >= entry.resetAt) {
        buckets.delete(key);
      }
    }
  }, options.windowMs);

  if (typeof sweep.unref === 'function') {
    sweep.unref();
  }

  return (req: Request, res: Response, next: NextFunction): void => {
    const ip = req.ip || req.socket.remoteAddress || 'unknown';
    const now = Date.now();
    const existing = buckets.get(ip);

    if (!existing || now >= existing.resetAt) {
      buckets.set(ip, { count: 1, resetAt: now + options.windowMs });
      next();
      return;
    }

    if (existing.count >= options.maxRequests) {
      const retryAfterSec = Math.max(1, Math.ceil((existing.resetAt - now) / 1000));
      res.setHeader('Retry-After', String(retryAfterSec));
      res.status(429).json({
        code: 'RATE_LIMIT_EXCEEDED',
        message: options.message,
        retryAfterSec,
      });
      return;
    }

    existing.count += 1;
    next();
  };
}

const ALLOWED_MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const MAX_IMAGE_BYTES = 8 * 1024 * 1024; // 8 MB

export function validateImagePayload(
  base64Data: unknown,
  mimeType: unknown
): { valid: true; buffer: Buffer; mimeType: string; cleanBase64: string } | { valid: false; code: string; message: string } {
  if (typeof mimeType !== 'string' || !ALLOWED_MIME_TYPES.has(mimeType)) {
    return {
      valid: false,
      code: 'UNSUPPORTED_FORMAT',
      message: 'Please upload a JPG, PNG, or WebP photograph.',
    };
  }

  if (typeof base64Data !== 'string' || base64Data.length < 64) {
    return {
      valid: false,
      code: 'INVALID_IMAGE',
      message: 'The photograph data appears incomplete. Please try selecting your photo again.',
    };
  }

  const stripped = base64Data.replace(/^data:image\/[a-zA-Z+]+;base64,/, '').trim();
  const buffer = Buffer.from(stripped, 'base64');

  if (buffer.length === 0) {
    return {
      valid: false,
      code: 'INVALID_IMAGE',
      message: 'Could not decode this image file. Please try another photograph.',
    };
  }

  if (buffer.length > MAX_IMAGE_BYTES) {
    return {
      valid: false,
      code: 'FILE_TOO_LARGE',
      message: 'This photograph exceeds our 8 MB upload limit. Please try a smaller image.',
    };
  }

  // Verify magic bytes match declared MIME type
  const isJpeg = buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  const isPng =
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47;
  const isWebp =
    buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buffer.subarray(8, 12).toString('ascii') === 'WEBP';

  if (
    (mimeType === 'image/jpeg' && !isJpeg) ||
    (mimeType === 'image/png' && !isPng) ||
    (mimeType === 'image/webp' && !isWebp)
  ) {
    return {
      valid: false,
      code: 'UNSUPPORTED_FORMAT',
      message: 'The file signature does not match JPG, PNG, or WebP. Please export a standard image.',
    };
  }

  return {
    valid: true,
    buffer,
    mimeType,
    cleanBase64: stripped,
  };
}
