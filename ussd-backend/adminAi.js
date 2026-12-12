/**
 * AI helpers for the admin dashboard (Gemini, with the server's GEMINI_API_KEY).
 *
 *   POST /admin/ai/translate  { from: 'en'|'rw'|'fr', texts: { title: '...', body: '...' } }
 *        -> { translations: { title: { en, rw, fr }, body: { en, rw, fr } } }
 *   POST /admin/ai/insights   { scope: 'overview' | 'feedback' }
 *        -> plain-English analysis of the totals or of farmers' feedback
 *
 * Only totals and anonymous feedback text are sent to Gemini: never names or phone numbers.
 */
const { overview } = require('./community');

const GEMINI_BASE = 'https://generativelanguage.googleapis.com/v1beta';
const MODELS = ['gemini-flash-latest', 'gemini-3.1-flash-lite', 'gemini-flash-lite-latest'];
const LANGS = ['en', 'rw', 'fr'];
const LANG_NAMES = { en: 'English', rw: 'Kinyarwanda', fr: 'French' };

const geminiKey = () => (process.env.GEMINI_API_KEY || '').trim();

/** Asks Gemini for JSON matching `schema`; tries the next model if one fails. */
async function askJson(system, user, schema, maxOutputTokens = 1500) {
  let lastError = 'AI is not available right now';
  for (const model of MODELS) {
    try {
      const res = await fetch(`${GEMINI_BASE}/models/${model}:generateContent`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-goog-api-key': geminiKey() },
        body: JSON.stringify({
          system_instruction: { parts: [{ text: system }] },
          contents: [{ role: 'user', parts: [{ text: user }] }],
          generationConfig: { temperature: 0.3, maxOutputTokens, responseMimeType: 'application/json', responseSchema: schema },
        }),
        signal: AbortSignal.timeout(45000),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        lastError = data.error?.message || `Gemini error ${res.status}`;
        continue;
      }
      const text = (data.candidates?.[0]?.content?.parts || [])
        .map((p) => (typeof p.text === 'string' && !p.thought ? p.text : ''))
        .join('')
        .trim();
      if (!text) continue;
      return JSON.parse(text.replace(/^```json\s*/i, '').replace(/```$/, '').trim());
    } catch (err) {
      lastError = String(err.message || err);
    }
  }
  throw new Error(lastError);
}

const STRING = { type: 'STRING' };
const STRING_LIST = { type: 'ARRAY', items: STRING };

// ---------------- Translate ----------------

async function translate(body) {
  const from = LANGS.includes(body.from) ? body.from : 'en';
  const texts = {};
  for (const [key, value] of Object.entries(body.texts || {}).slice(0, 6)) {
    const k = String(key).replace(/[^\w]/g, '').slice(0, 30);
    const v = String(value ?? '').trim().slice(0, 1200);
    if (k && v) texts[k] = v;
  }
  if (Object.keys(texts).length === 0) return { status: 400, body: { error: 'Write something to translate first.' } };

  const targets = LANGS.filter((l) => l !== from);
  const langObject = { type: 'OBJECT', properties: Object.fromEntries(targets.map((l) => [l, STRING])), required: targets };
  const schema = { type: 'OBJECT', properties: Object.fromEntries(Object.keys(texts).map((k) => [k, langObject])), required: Object.keys(texts) };

  const system =
    'You translate short app messages for MuhinziAlert, a farming app used by smallholder farmers in Rwanda. ' +
    `Translate from ${LANG_NAMES[from]} into ${targets.map((l) => LANG_NAMES[l]).join(' and ')}. ` +
    'Write natural, simple, friendly language a rural farmer understands; Kinyarwanda must sound like everyday spoken Kinyarwanda, not a word-for-word translation. ' +
    'Keep the same meaning and length; keep names of places, crops, numbers, dates, prices (RWF), USSD codes like *384*7507# and emoji exactly. ' +
    'Do not add explanations, quotes or extra sentences.';
  const user = `Translate each field:\n${JSON.stringify(texts, null, 2)}`;

  const out = await askJson(system, user, schema, 2000);
  const translations = {};
  for (const [k, source] of Object.entries(texts)) {
    translations[k] = { [from]: source };
    for (const l of targets) translations[k][l] = String(out?.[k]?.[l] ?? '').trim()
  }
  return { status: 200, body: { from, translations } };
}

// ---------------- Insights ----------------

const FEEDBACK_SCHEMA = {
  type: 'OBJECT',
  properties: {
    summary: STRING,
    sentiment: { type: 'STRING', enum: ['positive', 'mixed', 'negative'] },
    themes: {
      type: 'ARRAY',
      items: {
        type: 'OBJECT',
        properties: {
          title: STRING,
          kind: { type: 'STRING', enum: ['request', 'problem', 'praise', 'other'] },
          count: { type: 'INTEGER' },
          examples: STRING_LIST,
          suggestion: STRING,
        },
        required: ['title', 'kind', 'count', 'examples', 'suggestion'],
      },
    },
    urgent: STRING_LIST,
    recommendations: STRING_LIST,
  },
  required: ['summary', 'sentiment', 'themes', 'urgent', 'recommendations'],
};

const OVERVIEW_SCHEMA = {
  type: 'OBJECT',
  properties: {
    summary: STRING,
    highlights: {
      type: 'ARRAY',
      items: {
        type: 'OBJECT',
        properties: { title: STRING, detail: STRING, tone: { type: 'STRING', enum: ['good', 'watch', 'info'] } },
        required: ['title', 'detail', 'tone'],
      },
    },
    recommendations: STRING_LIST,
  },
  required: ['summary', 'highlights', 'recommendations'],
};

async function feedbackInsights(db, lang = 'en') {
  const outLang = LANG_NAMES[lang] || 'English';
  const all = (await db.listDocs('feedback')).sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt))).slice(0, 200);
  if (all.length === 0) return { status: 200, body: { scope: 'feedback', empty: true, count: 0 } };
  const rows = all.map((f) => ({
    category: f.category,
    rating: f.rating,
    district: f.district,
    language: f.language,
    status: f.status,
    message: String(f.message || '').slice(0, 300),
  }));
  const system =
    'You are a product analyst for MuhinziAlert, a farming app for Rwandan smallholder farmers (weather alerts, AI plant doctor, farm diary, market prices, USSD and SMS). ' +
    `Analyse the farmers' feedback below for the admin. Messages may be in Kinyarwanda, English or French: understand all of them and write EVERYTHING (summary, theme titles, example quotes, suggestions, urgent items, recommendations) in clear, simple ${outLang}. ` +
    `Group similar messages into themes (most frequent first, max 6), give each a short title, how many messages fit it, 1-2 short example quotes translated to ${outLang}, and one practical suggestion. ` +
    'List anything urgent (app broken, wrong advice that could hurt crops, safety) in "urgent" (empty if none). Give 3-5 concrete recommendations for what the team should do next. Be specific and brief.';
  const out = await askJson(system, `Feedback (${rows.length} messages, newest first):\n${JSON.stringify(rows)}`, FEEDBACK_SCHEMA, 2500);
  return { status: 200, body: { scope: 'feedback', lang, count: rows.length, generatedAt: new Date().toISOString(), ...out } };
}

async function overviewInsights(db, lang = 'en') {
  const outLang = LANG_NAMES[lang] || 'English';
  const data = (await overview(db)).body;
  const system =
    'You are a data analyst for MuhinziAlert, a farming app for Rwandan smallholder farmers. ' +
    `From the totals below, write for the admin in clear, simple ${outLang}: a 2-3 sentence summary, 3-5 highlights (each a short title plus one sentence; tone "good" for positive news, "watch" for something to keep an eye on or act on, "info" otherwise), ` +
    'and 3-5 concrete recommendations (e.g. where to send announcements, which crops or districts need attention, how to get more farmers on SMS). ' +
    'Only use the numbers given; if there is too little data, say so plainly. Never invent figures.';
  const out = await askJson(system, `Totals:\n${JSON.stringify(data)}`, OVERVIEW_SCHEMA, 1800);
  return { status: 200, body: { scope: 'overview', lang, generatedAt: new Date().toISOString(), ...out } };
}

/** Routes /admin/ai/* (already signed in). */
async function handle(db, method, url, readJson) {
  if (method !== 'POST') return { status: 405, body: { error: 'method not allowed' } };
  if (!geminiKey()) return { status: 503, body: { error: 'GEMINI_API_KEY is not set on the server' } };
  const body = await readJson();
  const lang = LANGS.includes(body.lang) ? body.lang : 'en';
  try {
    if (url === '/admin/ai/translate') return await translate(body);
    if (url === '/admin/ai/insights') return body.scope === 'feedback' ? await feedbackInsights(db, lang) : await overviewInsights(db, lang);
  } catch (err) {
    console.warn('[admin ai]', String(err.message || err));
    return { status: 502, body: { error: 'The AI could not answer right now. Try again in a moment.' } };
  }
  return { status: 404, body: { error: 'Not Found' } };
}

module.exports = { handle };
