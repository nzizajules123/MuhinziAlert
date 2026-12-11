/**
 * Admin dashboard sign-in.
 *
 *   POST /admin/login { password }  ->  { token, expiresAt }
 *
 * The password is ADMIN_PASSWORD (server env, never in the app or the dashboard code).
 * The token is signed with ADMIN_SESSION_SECRET (falls back to ADMIN_API_KEY) and lasts 12 hours.
 * Admin routes accept `Authorization: Bearer <token>` or the existing `x-admin-key` header.
 */
const crypto = require('crypto');

const SESSION_MS = 12 * 3600 * 1000;
// Without a configured secret, sessions are signed with a key that changes on every restart
const fallbackSecret = crypto.randomBytes(32).toString('hex');

const secret = () => process.env.ADMIN_SESSION_SECRET || process.env.ADMIN_API_KEY || fallbackSecret;
const b64url = (buf) => Buffer.from(buf).toString('base64url');

function sign(payload) {
  const body = b64url(JSON.stringify(payload));
  const mac = crypto.createHmac('sha256', secret()).update(body).digest('base64url');
  return `${body}.${mac}`;
}

function safeEqual(a, b) {
  const x = Buffer.from(String(a));
  const y = Buffer.from(String(b));
  return x.length === y.length && crypto.timingSafeEqual(x, y);
}

function verifyToken(token) {
  const [body, mac] = String(token || '').split('.');
  if (!body || !mac) return false;
  const expected = crypto.createHmac('sha256', secret()).update(body).digest('base64url');
  if (!safeEqual(mac, expected)) return false;
  try {
    const payload = JSON.parse(Buffer.from(body, 'base64url').toString());
    return typeof payload.exp === 'number' && payload.exp > Date.now();
  } catch {
    return false;
  }
}

/** Returns { status, body } for the login route. */
function login(body) {
  const password = process.env.ADMIN_PASSWORD;
  if (!password) return { status: 503, body: { error: 'ADMIN_PASSWORD is not set on the server' } };
  if (!safeEqual(String(body.password || ''), password)) return { status: 401, body: { error: 'wrong password' } };
  const exp = Date.now() + SESSION_MS;
  return { status: 200, body: { token: sign({ role: 'admin', exp }), expiresAt: new Date(exp).toISOString() } };
}

/** True when the request carries a valid dashboard session or the operator key. */
function isAdmin(req, checkAdminKey) {
  const auth = String(req.headers.authorization || '');
  if (auth.startsWith('Bearer ') && verifyToken(auth.slice(7))) return true;
  return checkAdminKey(req);
}

module.exports = { login, isAdmin };
