/**
 * MuhinziAlert Africa's Talking USSD & SMS Webhook Server
 *
 * Endpoints:
 *   POST /ussd      -> Africa's Talking USSD Callback URL (*384*25#)
 *   POST /sms/send  -> Send SMS alert to one or more farmer phone numbers via Africa's Talking
 *   GET  /health    -> Health check
 *
 * Run with: npm run ussd:start
 */

const fs = require('fs');
const http = require('http');
const path = require('path');
const querystring = require('querystring');

const { initializeApp, getApps } = require('firebase/app');
const { doc, getDoc, getFirestore, setDoc } = require('firebase/firestore');

const { sendAfricasTalkingSms } = require('./africasTalking');
const { handleUssdRequest } = require('./ussdHandler');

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
    });
    req.on('end', () => resolve(raw));
    req.on('error', reject);
  });
}

const server = http.createServer(async (req, res) => {
  const url = (req.url || '/').split('?')[0];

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
      res.end(responseText);
    } catch (err) {
      console.error('[USSD ERROR]', err);
      res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('END Service temporarily unavailable. Please try again later.');
    }
    return;
  }

  // Send SMS Alert via Africa's Talking
  if (req.method === 'POST' && url === '/sms/send') {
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
});
