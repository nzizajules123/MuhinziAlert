/**
 * Lightweight protection for the public endpoints.
 *  - APP_API_KEY: sent by the mobile app in `x-app-key` (raises the bar; it ships in the APK,
 *    so real protection comes from rate limits + server-side rules below).
 *  - ADMIN_API_KEY: only for operator routes (free-form SMS, manual alert runs). Never in the app.
 *  - In-memory rate limits per client IP.
 */

const buckets = new Map();

function clientIp(req) {
  const fwd = req.headers['x-forwarded-for'];
  if (typeof fwd === 'string' && fwd.length) return fwd.split(',')[0].trim();
  return req.socket?.remoteAddress || 'unknown';
}

/** Returns true if allowed. `limit` requests per `windowMs` per (ip, name). */
function rateLimit(req, name, limit, windowMs) {
  const key = `${name}:${clientIp(req)}`;
  const now = Date.now();
  const bucket = buckets.get(key);
  if (!bucket || now > bucket.resetAt) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return true;
  }
  bucket.count += 1;
  return bucket.count <= limit;
}

// Keep the map from growing forever
setInterval(() => {
  const now = Date.now();
  for (const [key, bucket] of buckets) if (now > bucket.resetAt) buckets.delete(key);
}, 10 * 60 * 1000).unref?.();

function timingSafeEqual(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

/** App routes: required only when APP_API_KEY is configured on the server. */
function checkAppKey(req) {
  const expected = process.env.APP_API_KEY;
  if (!expected) return true;
  return timingSafeEqual(String(req.headers['x-app-key'] || ''), expected);
}

/** Operator routes: always require ADMIN_API_KEY (disabled if it isn't set). */
function checkAdmin(req) {
  const expected = process.env.ADMIN_API_KEY;
  if (!expected) return false;
  return timingSafeEqual(String(req.headers['x-admin-key'] || ''), expected);
}

module.exports = { rateLimit, checkAppKey, checkAdmin, clientIp };
