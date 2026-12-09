import { sendError } from './apiResponse.js';

const globalForRateLimit = globalThis;
if (!globalForRateLimit.__arteryRateLimitStore) {
  globalForRateLimit.__arteryRateLimitStore = new Map();
}
const store = globalForRateLimit.__arteryRateLimitStore;

function getClientIp(req) {
  const forwarded = req.headers['x-forwarded-for'];
  if (typeof forwarded === 'string' && forwarded.length > 0) {
    return forwarded.split(',')[0].trim();
  }
  return req.headers['x-real-ip'] || req.socket?.remoteAddress || 'unknown';
}

function cleanupExpired(now) {
  if (store.size < 500) return;
  for (const [key, entry] of store.entries()) {
    if (now > entry.resetAt) {
      store.delete(key);
    }
  }
}

export function applyRateLimit(
  req,
  res,
  { keyPrefix = 'global', windowMs = 15 * 60 * 1000, max = 10 } = {}
) {
  const now = Date.now();
  cleanupExpired(now);

  const ip = getClientIp(req);
  const key = `${keyPrefix}:${ip}`;
  let entry = store.get(key);

  if (!entry || now > entry.resetAt) {
    entry = { count: 1, resetAt: now + windowMs };
    store.set(key, entry);
  } else {
    entry.count += 1;
  }

  const remaining = Math.max(0, max - entry.count);
  const retryAfterSeconds = Math.max(1, Math.ceil((entry.resetAt - now) / 1000));

  res.setHeader('X-RateLimit-Limit', String(max));
  res.setHeader('X-RateLimit-Remaining', String(remaining));
  res.setHeader('X-RateLimit-Reset', String(Math.ceil(entry.resetAt / 1000)));

  if (entry.count > max) {
    res.setHeader('Retry-After', String(retryAfterSeconds));
    sendError(
      res,
      429,
      'Terlalu banyak percobaan. Silakan tunggu beberapa menit lalu coba lagi.',
      { code: 'RATE_LIMITED' }
    );
    return false;
  }

  return true;
}
