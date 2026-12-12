/**
 * Firebase Cloud Messaging (FCM HTTP v1) push notification service.
 * Uses Node 18+ built-in `crypto` and `fetch` — zero extra npm dependencies.
 *
 * Configure on the server with:
 *   FIREBASE_SERVICE_ACCOUNT_JSON = raw JSON (or base64-encoded JSON) of a
 *   Firebase service account key from Firebase Console -> Project Settings ->
 *   Service accounts -> Generate new private key.
 *
 * Tokens are stored in Firestore `pushTokens/{deviceHash}` with district, crops,
 * and language (no phone number or name).
 */
const crypto = require('crypto');

const OAUTH_TOKEN_URL = 'https://oauth2.googleapis.com/token';
const FCM_SCOPE = 'https://www.googleapis.com/auth/firebase.messaging';
const LANGS = ['en', 'rw', 'fr'];

let cachedAccount = undefined;
let cachedAccessToken = null;
let cachedAccessTokenExp = 0;

function getServiceAccount() {
  if (cachedAccount !== undefined) return cachedAccount;
  const raw = (process.env.FIREBASE_SERVICE_ACCOUNT_JSON || '').trim();
  if (!raw) {
    cachedAccount = null;
    return null;
  }
  try {
    const jsonText = raw.startsWith('{') ? raw : Buffer.from(raw, 'base64').toString('utf8');
    const parsed = JSON.parse(jsonText);
    if (!parsed.client_email || !parsed.private_key || !parsed.project_id) {
      cachedAccount = null;
      return null;
    }
    parsed.private_key = String(parsed.private_key).replace(/\\n/g, '\n');
    cachedAccount = parsed;
    return cachedAccount;
  } catch (err) {
    console.error('[FCM] Invalid FIREBASE_SERVICE_ACCOUNT_JSON:', err.message);
    cachedAccount = null;
    return null;
  }
}

function isConfigured() {
  return Boolean(getServiceAccount());
}

const b64url = (input) =>
  Buffer.from(typeof input === 'string' ? input : JSON.stringify(input))
    .toString('base64')
    .replace(/=/g, '')
    .replace(/\+/g, '-')
    .replace(/\//g, '_');

async function getAccessToken() {
  const account = getServiceAccount();
  if (!account) return null;

  const now = Math.floor(Date.now() / 1000);
  if (cachedAccessToken && now < cachedAccessTokenExp - 300) {
    return cachedAccessToken;
  }

  const header = b64url({ alg: 'RS256', typ: 'JWT' });
  const claim = b64url({
    iss: account.client_email,
    scope: FCM_SCOPE,
    aud: OAUTH_TOKEN_URL,
    iat: now,
    exp: now + 3600,
  });
  const unsigned = `${header}.${claim}`;
  const signer = crypto.createSign('RSA-SHA256');
  signer.update(unsigned);
  const signature = signer
    .sign(account.private_key)
    .toString('base64')
    .replace(/=/g, '')
    .replace(/\+/g, '-')
    .replace(/\//g, '_');

  const res = await fetch(OAUTH_TOKEN_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
      assertion: `${unsigned}.${signature}`,
    }).toString(),
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data.access_token) {
    throw new Error(data.error_description || data.error || `OAuth error ${res.status}`);
  }
  cachedAccessToken = data.access_token;
  cachedAccessTokenExp = now + Number(data.expires_in || 3600);
  return cachedAccessToken;
}

function hashDevice(device) {
  const clean = String(device || '').trim();
  if (clean.length < 6 || clean.length > 120) return null;
  return crypto.createHash('sha256').update(clean).digest('hex').slice(0, 24);
}

/** App: register or refresh a device's FCM push token. */
async function registerToken(db, body) {
  const deviceId = hashDevice(body.device);
  const token = String(body.token || '').trim();
  if (!deviceId || token.length < 20 || token.length > 4096) {
    return { status: 400, body: { ok: false, error: 'valid device and token are required' } };
  }
  const district = String(body.district || '').trim().slice(0, 40);
  const crops = Array.isArray(body.crops)
    ? body.crops.map((c) => String(c || '').trim().slice(0, 30)).filter(Boolean).slice(0, 10)
    : [];
  const language = LANGS.includes(body.language) ? body.language : 'en';
  const platform = String(body.platform || 'android').trim().slice(0, 20);

  const existing = await db.getDoc('pushTokens', deviceId);
  await db.setDoc('pushTokens', deviceId, {
    ...(existing || {}),
    token,
    district,
    crops,
    language,
    platform,
    updatedAt: new Date().toISOString(),
  });
  return { status: 200, body: { ok: true, configured: isConfigured() } };
}

/** Sends a single FCM HTTP v1 push notification to a device token. */
async function sendToToken({ token, title, body, data, channelId = 'weather-alerts' }) {
  const account = getServiceAccount();
  if (!account) return { sent: false, error: 'FCM not configured' };

  try {
    const accessToken = await getAccessToken();
    const endpoint = `https://fcm.googleapis.com/v1/projects/${account.project_id}/messages:send`;
    const stringData = {};
    if (data && typeof data === 'object') {
      for (const [k, v] of Object.entries(data)) {
        if (v !== undefined && v !== null) stringData[k] = String(v);
      }
    }

    const res = await fetch(endpoint, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        message: {
          token,
          notification: { title: String(title || 'MuhinziAlert').slice(0, 120), body: String(body || '').slice(0, 500) },
          data: stringData,
          android: {
            priority: 'HIGH',
            notification: {
              channel_id: channelId,
              sound: 'default',
            },
          },
        },
      }),
    });

    const json = await res.json().catch(() => ({}));
    if (res.ok) return { sent: true, name: json.name };

    const details = JSON.stringify(json);
    const invalidToken =
      res.status === 404 ||
      details.includes('UNREGISTERED') ||
      details.includes('registration-token-not-registered');
    return { sent: false, invalidToken, status: res.status, error: json.error?.message || `FCM ${res.status}` };
  } catch (err) {
    return { sent: false, invalidToken: false, error: err instanceof Error ? err.message : String(err) };
  }
}

function matchesTarget(item, target) {
  if (!target) return true;
  if (Array.isArray(target.districts) && target.districts.length) {
    const d = String(item.district || '').toLowerCase();
    if (!target.districts.some((td) => String(td).toLowerCase() === d)) return false;
  }
  if (Array.isArray(target.crops) && target.crops.length) {
    const crops = Array.isArray(item.crops) ? item.crops.map((c) => String(c).toLowerCase()) : [];
    if (!target.crops.some((tc) => crops.includes(String(tc).toLowerCase()))) return false;
  }
  return true;
}

/** Sends an announcement as a free FCM push notification to all matching Android devices. */
async function pushBroadcast(db, { target, title, body, link }) {
  if (!isConfigured()) return { sent: 0, failed: 0, configured: false };
  const devices = (await db.listDocs('pushTokens')).filter((d) => d.token && matchesTarget(d, target));
  let sent = 0;
  let failed = 0;
  for (const device of devices) {
    const lang = LANGS.includes(device.language) ? device.language : 'en';
    const t = (typeof title === 'object' ? title[lang] || title.en : title) || 'MuhinziAlert';
    const b = (typeof body === 'object' ? body[lang] || body.en : body) || '';
    const result = await sendToToken({
      token: device.token,
      title: t,
      body: b,
      data: { url: link || '/alerts' },
    });
    if (result.sent) {
      sent += 1;
    } else {
      failed += 1;
      if (result.invalidToken && device.id) {
        await db.deleteDoc('pushTokens', device.id).catch(() => undefined);
      }
    }
  }
  return { sent, failed, configured: true };
}

/** Sends heavy-rain FCM push alerts to registered devices in a district (once per rain day). */
async function sendRainPushAlerts(db, byDistrict, buildMessage) {
  if (!isConfigured()) return { sent: 0, configured: false };
  const devices = await db.listDocs('pushTokens');
  let sent = 0;
  for (const device of devices) {
    if (!device.token || !device.district) continue;
    const rain = byDistrict.get(device.district);
    if (!rain || device.lastRainPushDate === rain.date) continue;
    const { title, body } = buildMessage(device, rain);
    const result = await sendToToken({
      token: device.token,
      title,
      body,
      data: { url: '/(tabs)' },
    });
    if (result.sent) {
      sent += 1;
      await db.updateDoc('pushTokens', device.id, { lastRainPushDate: rain.date }).catch(() => undefined);
    } else if (result.invalidToken && device.id) {
      await db.deleteDoc('pushTokens', device.id).catch(() => undefined);
    }
  }
  return { sent, configured: true };
}

module.exports = {
  isConfigured,
  registerToken,
  sendToToken,
  pushBroadcast,
  sendRainPushAlerts,
};
