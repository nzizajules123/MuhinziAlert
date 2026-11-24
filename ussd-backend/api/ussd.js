const querystring = require('querystring');

const { initializeApp, getApps } = require('firebase/app');
const { doc, getDoc, getFirestore, setDoc } = require('firebase/firestore');

const { sendAfricasTalkingSms } = require('../africasTalking');
const { handleUssdRequest } = require('../ussdHandler');

function getDbAdapter() {
  const apiKey = process.env.EXPO_PUBLIC_FIREBASE_API_KEY;
  const projectId = process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID;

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

module.exports = async function handler(req, res) {
  if (req.method === 'GET') {
    res.status(200).json({
      ok: true,
      service: 'MuhinziAlert Africa\'s Talking USSD (*384*25#)',
      endpoint: '/ussd',
    });
    return;
  }

  if (req.method !== 'POST') {
    res.status(405).send('Method Not Allowed');
    return;
  }

  try {
    let body = req.body;
    if (typeof body === 'string') {
      body = querystring.parse(body);
    }
    if (!body || typeof body !== 'object') {
      body = {};
    }

    const db = getDbAdapter();
    const responseText = await handleUssdRequest(db, body, {
      onRegistered: async (farmer) => {
        const smsMsg =
          `MuhinziAlert: Welcome! Registered ${farmer.district} > ${farmer.sector} > ` +
          `${farmer.cell} > ${farmer.village} (${farmer.crops.join(', ')}). ` +
          `You will receive weekly rain & planting alerts.`;
        await sendAfricasTalkingSms({
          to: farmer.phoneNumber,
          message: smsMsg,
        });
      },
    });

    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.status(200).send(responseText);
  } catch (err) {
    console.error('[VERCEL USSD ERROR]', err);
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.status(200).send('END Service temporarily unavailable. Please try again later.');
  }
};
