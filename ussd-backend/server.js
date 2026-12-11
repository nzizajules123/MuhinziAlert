/**
 * MuhinziAlert Africa's Talking USSD & SMS Webhook Server
 *
 * Endpoints:
 *   POST /ussd             -> Africa's Talking USSD Callback URL (*384*7507#)
 *   GET  /health           -> Health check
 *   POST /ai/generate      -> Gemini proxy for the app (key stays on the server)
 *   POST /ai/live-token    -> single-use Gemini Live token for voice calls
 *   POST /ai/tts, /ai/stt  -> ElevenLabs voice proxy
 *   GET  /ai/status        -> which AI services are configured
 *   POST /sms/subscribe    -> welcome SMS when a farmer turns SMS on in the app
 *   POST /sms/alerts/run   -> (admin) run the heavy-rain SMS check now
 *   POST /sms/send         -> (admin) free-form SMS
 *   GET  /outbreaks        -> diseases reported by neighbours (counts only)
 *   GET  /market/prices    -> crop market prices near the farmer (WFP data)
 *   POST /sms/tips/run     -> (admin) send this week's SMS tips now
 *   GET  /sms/tips/preview -> (admin) the weekly SMS one farmer would get
 *
 * Server env: GEMINI_API_KEY, ELEVENLABS_API_KEY, ELEVENLABS_VOICE_ID, APP_API_KEY, ADMIN_API_KEY,
 * AFRICASTALKING_API_KEY, AFRICASTALKING_USERNAME, EXPO_PUBLIC_FIREBASE_*, SMS_ALERT_INTERVAL_HOURS
 *
 * Run with: npm run ussd:start
 */

const fs = require('fs');
const http = require('http');
const path = require('path');
const querystring = require('querystring');

const { initializeApp, getApps } = require('firebase/app');
const { collection, doc, getDoc, getDocs, getFirestore, query, setDoc, where } = require('firebase/firestore');

const { sendAfricasTalkingSms } = require('./africasTalking');
const { handleUssdRequest } = require('./ussdHandler');
const aiProxy = require('./aiProxy');
const { checkAdmin, checkAppKey, rateLimit } = require('./security');
const { runRainAlerts, startRainAlertSchedule, subscribe } = require('./smsAlerts');
const imageUpload = require('./imageUpload');
const { getOutbreaks } = require('./outbreaks');
const marketPrices = require('./marketPrices');
const { composeTips, runWeeklyTips, startWeeklyTipsSchedule } = require('./weeklyTips');

// Load .env from project root without requiring dotenv
function loadRootEnv() {
  const envPath = path.resolve(__dirname, '..', '.env');
  if (!fs.existsSync(envPath)) return;
  const lines = fs.readFileSync(envPath, 'utf8').split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eqIdx = trimmed.indexOf('=');
    if (eqIdx === -1) continue;
    const key = trimmed.slice(0, eqIdx).trim();
    const val = trimmed.slice(eqIdx + 1).trim();
    if (!process.env[key]) {
      process.env[key] = val;
    }
  }
}

loadRootEnv();

// Firestore adapter compatible with ussdHandler.js (supports Firebase Web SDK in Node)
function createFirestoreAdapter() {
  const apiKey = process.env.EXPO_PUBLIC_FIREBASE_API_KEY;
  const projectId = process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID;

  if (!apiKey || !projectId) {
    console.warn('[USSD] Firebase env vars missing — using in-memory store fallback.');
    const memoryStore = new Map();
    return {
      listSmsFarmers: async () =>
        [...memoryStore.entries()]
          .filter(([k, v]) => k.startsWith('farmers/') && v.smsEnabled)
          .map(([k, v]) => ({ id: k.slice(8), ...v })),
      listPlantScans: async () => [],
      collection: (colName) => ({
        doc: (id) => ({
          get: async () => {
            const val = memoryStore.get(`${colName}/${id}`);
            return { exists: Boolean(val), data: () => val };
          },
          set: async (data) => {
            const prev = memoryStore.get(`${colName}/${id}`) || {};
            memoryStore.set(`${colName}/${id}`, { ...prev, ...data });
          },
        }),
      }),
    };
  }

  const app =
    getApps().length > 0
      ? getApps()[0]
      : initializeApp({
          apiKey,
          authDomain: process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN,
          projectId,
          storageBucket: process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET,
          messagingSenderId: process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
          appId: process.env.EXPO_PUBLIC_FIREBASE_APP_ID,
        });
  const firestore = getFirestore(app);

  return {
    listSmsFarmers: async () => {
      const snap = await getDocs(query(collection(firestore, 'farmers'), where('smsEnabled', '==', true)));
      return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
    },
    /** Plant-doctor scans whose outbreakKey ("district|week") is one of `keys` (max 30). */
    listPlantScans: async (keys) => {
      const snap = await getDocs(query(collection(firestore, 'plantScans'), where('outbreakKey', 'in', keys.slice(0, 30))));
      return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
    },
    collection: (colName) => ({
      doc: (id) => ({
        get: async () => {
          const snap = await getDoc(doc(firestore, colName, id));
          return { exists: snap.exists(), data: () => snap.data() };
        },
        set: async (data, opts) => {
          await setDoc(doc(firestore, colName, id), data, opts || { merge: true });
        },
      }),
    }),
  };
}

const db = createFirestoreAdapter();

function readBody(req) {
  return new Promise((resolve, reject) => {
    let raw = '';
    req.on('data', (chunk) => {
      raw += chunk;
      if (raw.length > 8 * 1024 * 1024) {
        reject(new Error('body too large'));
        req.destroy();
      }
    });
    req.on('end', () => resolve(raw));
    req.on('error', reject);
  });
}

/** USSD screens over ~182 characters make the gateway fail the session: drop detail lines to fit. */
const USSD_MAX = 182;
function fitUssd(text) {
  const prefix = text.startsWith('CON ') || text.startsWith('END ') ? text.slice(0, 4) : '';
  let body = prefix ? text.slice(4) : text;
  if (body.length <= USSD_MAX) return text;
  const lines = body.split('\n');
  while (lines.length > 2 && lines.join('\n').length > USSD_MAX) lines.splice(1, 1); // keep title + last option
  body = lines.join('\n').slice(0, USSD_MAX);
  console.warn('[USSD] reply trimmed to', USSD_MAX, 'chars');
  return prefix + body;
}

function sendJson(res, status, body) {
  res.writeHead(status, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify(body));
}

async function readJson(req) {
  const raw = await readBody(req);
  return JSON.parse(raw || '{}');
}

const server = http.createServer(async (req, res) => {
  const url = (req.url || '/').split('?')[0];
  const params = new URL(req.url || '/', 'http://localhost').searchParams;

  // CORS (the Expo web build calls this API from the browser)
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, x-app-key, x-admin-key');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  if (req.method === 'OPTIONS') {
    res.writeHead(204);
    res.end();
    return;
  }

  // ---------- App AI / voice proxy ----------
  if (url.startsWith('/ai/')) {
    if (!checkAppKey(req)) return sendJson(res, 401, { error: 'unauthorized' });
    try {
      if (req.method === 'GET' && url === '/ai/status') return aiProxy.status(res);
      if (req.method !== 'POST') return sendJson(res, 405, { error: 'method not allowed' });
      if (url === '/ai/generate') {
        if (!rateLimit(req, 'gen', 40, 60 * 1000)) return sendJson(res, 429, { error: 'slow down' });
        return await aiProxy.generate(res, await readJson(req));
      }
      if (url === '/ai/live-token') {
        if (!rateLimit(req, 'live', 6, 10 * 60 * 1000)) return sendJson(res, 429, { error: 'slow down' });
        return await aiProxy.liveToken(res);
      }
      if (url === '/ai/tts') {
        if (!rateLimit(req, 'tts', 30, 60 * 1000)) return sendJson(res, 429, { error: 'slow down' });
        return await aiProxy.tts(res, await readJson(req));
      }
      if (url === '/ai/stt') {
        if (!rateLimit(req, 'stt', 20, 60 * 1000)) return sendJson(res, 429, { error: 'slow down' });
        return await aiProxy.stt(res, await readJson(req));
      }
      return sendJson(res, 404, { error: 'Not Found' });
    } catch (err) {
      console.error('[AI]', err);
      return sendJson(res, 500, { error: 'ai proxy failed' });
    }
  }

  // Africa's Talking "Events" callback: end-of-session reports (set this URL in the dashboard)
  if (req.method === 'POST' && url === '/ussd/events') {
    try {
      const ev = querystring.parse(await readBody(req));
      console.log('[USSD event]', ev.status || '', ev.phoneNumber || '', ev.errorMessage || '', `hops=${ev.hopsCount || ''}`);
    } catch {
      // ignore malformed events
    }
    res.writeHead(200, { 'Content-Type': 'text/plain' });
    res.end('OK');
    return;
  }

  // ---------- Plant photo upload (AI plant doctor) -> ImgBB ----------
  if (req.method === 'POST' && url === '/images/upload') {
    if (!checkAppKey(req)) return sendJson(res, 401, { error: 'unauthorized' });
    if (!rateLimit(req, 'img', 20, 60 * 60 * 1000)) return sendJson(res, 429, { error: 'slow down' });
    try {
      return await imageUpload.upload(res, await readJson(req));
    } catch (err) {
      console.error('[images]', err);
      return sendJson(res, 500, { error: 'upload failed' });
    }
  }

  // ---------- Disease reports from neighbours (aggregated, no personal data) ----------
  if (req.method === 'GET' && url === '/outbreaks') {
    if (!checkAppKey(req)) return sendJson(res, 401, { error: 'unauthorized' });
    if (!rateLimit(req, 'outbreaks', 60, 10 * 60 * 1000)) return sendJson(res, 429, { error: 'slow down' });
    try {
      const result = await getOutbreaks(db, {
        district: String(params.get('district') || '').slice(0, 40),
        sector: String(params.get('sector') || '').slice(0, 40),
        farmerId: String(params.get('farmer') || '').slice(0, 60),
      });
      return sendJson(res, 200, result);
    } catch (err) {
      console.error('[outbreaks]', err);
      return sendJson(res, 500, { error: 'outbreaks failed' });
    }
  }

  // ---------- Crop market prices ----------
  if (req.method === 'GET' && url === '/market/prices') {
    if (!checkAppKey(req)) return sendJson(res, 401, { error: 'unauthorized' });
    if (!rateLimit(req, 'market', 60, 10 * 60 * 1000)) return sendJson(res, 429, { error: 'slow down' });
    try {
      const crops = String(params.get('crops') || '').split(',').map((c) => c.trim()).filter(Boolean).slice(0, 10);
      return sendJson(res, 200, await marketPrices.getPrices({ district: String(params.get('district') || '').slice(0, 40), crops }));
    } catch (err) {
      console.error('[market]', err);
      return sendJson(res, 503, { error: 'prices unavailable' });
    }
  }

  // ---------- Weekly SMS tips (admin) ----------
  if (req.method === 'POST' && url === '/sms/tips/run') {
    if (!checkAdmin(req)) return sendJson(res, 401, { error: 'admin key required' });
    try {
      return sendJson(res, 200, await runWeeklyTips(db, { force: params.get('force') === '1' }));
    } catch (err) {
      return sendJson(res, 500, { error: String(err) });
    }
  }
  if (req.method === 'GET' && url === '/sms/tips/preview') {
    if (!checkAdmin(req)) return sendJson(res, 401, { error: 'admin key required' });
    try {
      const phone = String(params.get('phone') || '');
      const snap = await db.collection('farmers').doc(phone).get();
      if (!snap.exists) return sendJson(res, 404, { error: 'farmer not found' });
      const message = await composeTips(db, { id: phone, ...snap.data() });
      return sendJson(res, 200, { message, length: message.length });
    } catch (err) {
      return sendJson(res, 500, { error: String(err) });
    }
  }

  // ---------- SMS from the app (server writes the text) ----------
  if (req.method === 'POST' && url === '/sms/subscribe') {
    if (!checkAppKey(req)) return sendJson(res, 401, { error: 'unauthorized' });
    if (!rateLimit(req, 'sub', 5, 60 * 60 * 1000)) return sendJson(res, 429, { error: 'slow down' });
    try {
      const result = await subscribe(db, await readJson(req));
      return sendJson(res, result.status, result.body);
    } catch (err) {
      console.error('[SMS subscribe]', err);
      return sendJson(res, 500, { ok: false, error: 'subscribe failed' });
    }
  }

  if (req.method === 'POST' && url === '/sms/alerts/run') {
    if (!checkAdmin(req)) return sendJson(res, 401, { error: 'admin key required' });
    try {
      return sendJson(res, 200, await runRainAlerts(db));
    } catch (err) {
      return sendJson(res, 500, { error: String(err) });
    }
  }

  if (req.method === 'GET' && (url === '/health' || url === '/')) {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(
      JSON.stringify({
        ok: true,
        service: "MuhinziAlert Africa's Talking USSD (*384*7507#) & SMS Server",
        username: process.env.AFRICASTALKING_USERNAME || 'sandbox',
        firebaseProject: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID || 'memory',
      })
    );
    return;
  }

  // Africa's Talking USSD Callback URL (accepts both POST / and POST /ussd)
  if (req.method === 'POST' && (url === '/' || url === '/ussd')) {
    try {
      const raw = await readBody(req);
      const contentType = req.headers['content-type'] || '';
      const body = contentType.includes('application/json')
        ? JSON.parse(raw || '{}')
        : querystring.parse(raw);

      const responseText = await handleUssdRequest(db, body, {
        onRegistered: async (farmer) => {
          const smsMsg =
            `MuhinziAlert: Welcome! Registered ${farmer.district} > ${farmer.sector} > ` +
            `${farmer.cell} > ${farmer.village} (${farmer.crops.join(', ')}). ` +
            `You will receive weekly rain & planting alerts.`;
          const smsRes = await sendAfricasTalkingSms({
            to: farmer.phoneNumber,
            message: smsMsg,
          });
          console.log('[USSD->SMS]', farmer.phoneNumber, smsRes.sent ? 'SENT' : smsRes.error);
        },
      });

      res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end(fitUssd(responseText));
    } catch (err) {
      console.error('[USSD ERROR]', err);
      res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('END Service temporarily unavailable. Please try again later.');
    }
    return;
  }

  // Send SMS Alert via Africa's Talking
  if (req.method === 'POST' && url === '/sms/send') {
    if (!checkAdmin(req)) return sendJson(res, 401, { sent: false, error: 'admin key required' });
    try {
      const raw = await readBody(req);
      const body = JSON.parse(raw || '{}');
      const result = await sendAfricasTalkingSms({
        to: body.to,
        message: body.message,
        from: body.from,
      });
      res.writeHead(result.sent ? 200 : 400, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify(result));
    } catch (err) {
      res.writeHead(500, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ sent: false, error: String(err) }));
    }
    return;
  }

  res.writeHead(404, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify({ error: 'Not Found' }));
});

const PORT = Number(process.env.PORT || process.env.USSD_PORT || 4100);
server.listen(PORT, '0.0.0.0', () => {
  console.log(`\n🌱 MuhinziAlert USSD & SMS Server running on http://0.0.0.0:${PORT}`);
  console.log(`   • USSD Callback URL : POST http://localhost:${PORT}/ussd`);
  console.log(`   • Send SMS Endpoint : POST http://localhost:${PORT}/sms/send`);
  console.log(`   • Health Check      : GET  http://localhost:${PORT}/health\n`);
  startRainAlertSchedule(db);
  startWeeklyTipsSchedule(db);
});
