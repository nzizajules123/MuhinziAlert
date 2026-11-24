/**
 * AI + voice proxy: the mobile app calls these routes so the Gemini and ElevenLabs
 * keys stay on the server (Railway env vars), never inside the APK.
 *
 *   POST /ai/generate    { model, body }                -> Gemini generateContent JSON
 *   POST /ai/live-token  {}                             -> { token, model, expiresAt } (single-use Live token)
 *   POST /ai/tts         { text, lang }                 -> audio/mpeg (ElevenLabs voice)
 *   POST /ai/stt         { audioBase64, mimeType, lang } -> { text }  (ElevenLabs Scribe)
 *   GET  /ai/status                                     -> { gemini, elevenlabs, live }
 */

const GEMINI_BASE = 'https://generativelanguage.googleapis.com/v1beta';
const ELEVEN_BASE = 'https://api.elevenlabs.io/v1';

const ALLOWED_MODELS = new Set([
  'gemini-flash-latest',
  'gemini-3.1-flash-lite',
  'gemini-flash-lite-latest',
  'gemini-3.8-flash',
]);
const LIVE_PREFERRED = [
  'gemini-3.1-flash-live-preview',
  'gemini-2.5-flash-native-audio-latest',
  'gemini-2.5-flash-native-audio-preview-12-2025',
];

const geminiKey = () => (process.env.GEMINI_API_KEY || '').trim();
const elevenKey = () => (process.env.ELEVENLABS_API_KEY || '').trim();
const voiceId = () => (process.env.ELEVENLABS_VOICE_ID || '7jynqzOvnVP89nA7TB0m').trim();

let liveModel = null;
async function pickLiveModel() {
  if (liveModel) return liveModel;
  try {
    const res = await fetch(`${GEMINI_BASE}/models?pageSize=200`, { headers: { 'x-goog-api-key': geminiKey() } });
    const json = await res.json();
    const live = new Set(
      (json.models || [])
        .filter((m) => (m.supportedGenerationMethods || []).includes('bidiGenerateContent'))
        .map((m) => m.name.replace('models/', ''))
    );
    liveModel = LIVE_PREFERRED.find((m) => live.has(m)) || [...live].find((n) => n.includes('native-audio')) || LIVE_PREFERRED[0];
  } catch {
    liveModel = LIVE_PREFERRED[0];
  }
  return liveModel;
}

function json(res, status, body) {
  res.writeHead(status, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify(body));
}

async function generate(res, body) {
  if (!geminiKey()) return json(res, 503, { error: 'GEMINI_API_KEY is not set on the server' });
  const model = String(body.model || '');
  if (!ALLOWED_MODELS.has(model)) return json(res, 400, { error: 'model not allowed' });
  const payload = body.body && typeof body.body === 'object' ? body.body : null;
  if (!payload) return json(res, 400, { error: 'body is required' });

  // Cap output length so the proxy can't be used for huge generations
  payload.generationConfig = payload.generationConfig || {};
  payload.generationConfig.maxOutputTokens = Math.min(Number(payload.generationConfig.maxOutputTokens) || 900, 2000);

  const upstream = await fetch(`${GEMINI_BASE}/models/${model}:generateContent`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-goog-api-key': geminiKey() },
    body: JSON.stringify(payload),
  });
  const text = await upstream.text();
  res.writeHead(upstream.status, { 'Content-Type': 'application/json' });
  res.end(text);
}

async function liveToken(res) {
  if (!geminiKey()) return json(res, 503, { error: 'GEMINI_API_KEY is not set on the server' });
  const now = Date.now();
  const expiresAt = new Date(now + 30 * 60 * 1000).toISOString();
  const upstream = await fetch(`${GEMINI_BASE}/auth_tokens`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-goog-api-key': geminiKey() },
    body: JSON.stringify({
      uses: 1, // one conversation; resuming the same session doesn't count as a use
      expireTime: expiresAt,
      newSessionExpireTime: new Date(now + 2 * 60 * 1000).toISOString(),
    }),
  });
  const data = await upstream.json().catch(() => ({}));
  if (!upstream.ok || !data.name) return json(res, upstream.status || 502, { error: data.error?.message || 'token failed' });
  json(res, 200, { token: data.name, model: await pickLiveModel(), expiresAt });
}

async function tts(res, body) {
  if (!elevenKey().startsWith('sk_')) return json(res, 503, { error: 'ELEVENLABS_API_KEY is not set on the server' });
  const text = String(body.text || '').trim().slice(0, 2400);
  if (!text) return json(res, 400, { error: 'text is required' });
  const lang = ['en', 'fr', 'rw'].includes(body.lang) ? body.lang : 'en';
  const fast = lang === 'en' || lang === 'fr';
  const payload = {
    text,
    model_id: fast ? 'eleven_flash_v2_5' : 'eleven_v3',
    voice_settings: { stability: 0.5, similarity_boost: 0.8, style: 0, speed: lang === 'rw' ? 0.92 : 1 },
    ...(fast ? { language_code: lang, apply_text_normalization: 'on' } : {}),
  };
  const upstream = await fetch(`${ELEVEN_BASE}/text-to-speech/${voiceId()}?output_format=mp3_44100_64`, {
    method: 'POST',
    headers: { 'xi-api-key': elevenKey(), 'Content-Type': 'application/json', Accept: 'audio/mpeg' },
    body: JSON.stringify(payload),
  });
  if (!upstream.ok) return json(res, upstream.status, { error: 'tts failed' });
  const audio = Buffer.from(await upstream.arrayBuffer());
  res.writeHead(200, { 'Content-Type': 'audio/mpeg', 'Content-Length': audio.length });
  res.end(audio);
}

async function stt(res, body) {
  if (!elevenKey().startsWith('sk_')) return json(res, 503, { error: 'ELEVENLABS_API_KEY is not set on the server' });
  const audio = Buffer.from(String(body.audioBase64 || ''), 'base64');
  if (audio.length < 1000) return json(res, 400, { error: 'audio is required' });
  const mimeType = String(body.mimeType || 'audio/mp4');
  for (const model of ['scribe_v3', 'scribe_v2']) {
    const form = new FormData();
    form.append('file', new Blob([audio], { type: mimeType }), mimeType.includes('webm') ? 'speech.webm' : 'speech.m4a');
    form.append('model_id', model);
    if (body.lang === 'en') form.append('language_code', 'eng');
    if (body.lang === 'fr') form.append('language_code', 'fra');
    form.append('tag_audio_events', 'false');
    const upstream = await fetch(`${ELEVEN_BASE}/speech-to-text`, {
      method: 'POST',
      headers: { 'xi-api-key': elevenKey() },
      body: form,
    });
    if (!upstream.ok) continue;
    const data = await upstream.json();
    return json(res, 200, { text: (data.text || '').trim() });
  }
  json(res, 502, { error: 'stt failed' });
}

function status(res) {
  json(res, 200, {
    gemini: Boolean(geminiKey()),
    live: Boolean(geminiKey()),
    elevenlabs: elevenKey().startsWith('sk_'),
  });
}

module.exports = { generate, liveToken, tts, stt, status };
