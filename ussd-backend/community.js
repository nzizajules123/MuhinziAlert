/**
 * Announcements, feedback and feature voting, shared by the app and the admin dashboard.
 *
 * App (x-app-key):
 *   GET  /announcements?district=&crops=a,b   active announcements for this farmer
 *   POST /feedback                            { category, message, rating?, district, language, appVersion, platform, device }
 *   GET  /ideas?device=                       feature ideas with vote counts (+ whether this phone voted)
 *   POST /ideas/vote                          { id, device }  toggles this phone's vote
 *
 * Admin (dashboard session or x-admin-key):
 *   GET    /admin/overview                    totals only (no names or phone numbers)
 *   POST   /admin/audience                    { target }  how many farmers an announcement would reach
 *   GET    /admin/announcements   POST /admin/announcements   PATCH|DELETE /admin/announcements/:id
 *   GET    /admin/feedback?status=            PATCH|DELETE /admin/feedback/:id
 *   GET    /admin/ideas   POST /admin/ideas   PATCH|DELETE /admin/ideas/:id
 *
 * Privacy: the app never sends phone numbers here. `device` is a random install id; only its
 * SHA-256 hash is stored (to stop double votes), and it is never shown to the admin.
 */
const crypto = require('crypto');

const { sendAfricasTalkingSms } = require('./africasTalking');
const fcmPush = require('./fcmPush');
const { normalizeRwandaPhone } = require('./smsAlerts');

const LANGS = ['en', 'rw', 'fr'];
const FEEDBACK_CATEGORIES = ['idea', 'problem', 'praise', 'other'];
const FEEDBACK_STATUS = ['new', 'reviewed', 'planned', 'done'];
const IDEA_STATUS = ['open', 'planned', 'building', 'done'];
/** In-app screens an announcement may open */
const APP_LINKS = ['/', '/alerts', '/calendar', '/crops', '/settings', '/advisor', '/diary', '/market', '/calculator', '/outbreaks', '/expert', '/feedback'];

const hashDevice = (device) =>
  device ? crypto.createHash('sha256').update(`muhinzi:${String(device).slice(0, 80)}`).digest('hex').slice(0, 32) : '';
const clean = (v, max) => String(v ?? '').trim().slice(0, max);
const nowIso = () => new Date().toISOString();

/** { en, rw, fr } text; missing languages stay empty (the app falls back to English). */
function localized(input, max) {
  const out = {};
  for (const l of LANGS) out[l] = clean(input && input[l], max);
  return out;
}

function cleanTarget(target) {
  const list = (v) => (Array.isArray(v) ? v.map((x) => clean(x, 40)).filter(Boolean).slice(0, 40) : []);
  const modes = list(target && target.modes).filter((m) => ['crops', 'livestock', 'trees'].includes(m));
  return { districts: list(target && target.districts), crops: list(target && target.crops), modes };
}

function farmerModesOf(farmer) {
  return Array.isArray(farmer && farmer.modes) && farmer.modes.length ? farmer.modes : ['crops'];
}

function matchesTarget(target, { district, crops, modes }) {
  const t = target || {};
  if (t.districts && t.districts.length && !t.districts.includes(district)) return false;
  if (t.crops && t.crops.length && !(crops || []).some((c) => t.crops.includes(c))) return false;
  if (t.modes && t.modes.length) {
    const fm = Array.isArray(modes) && modes.length ? modes : ['crops'];
    if (!fm.some((m) => t.modes.includes(m))) return false;
  }
  return true;
}

const isLive = (a, now = Date.now()) => a.active !== false && (!a.expiresAt || Date.parse(a.expiresAt) > now);

// ---------------- App ----------------

async function appAnnouncements(db, params) {
  const district = clean(params.get('district'), 40);
  const crops = clean(params.get('crops'), 300).split(',').filter(Boolean);
  const modes = clean(params.get('modes'), 60).split(',').filter(Boolean);
  const all = await db.listDocs('announcements', { where: [['active', '==', true]] });
  const items = all
    .filter((a) => isLive(a) && matchesTarget(a.target, { district, crops, modes }))
    .sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)))
    .slice(0, 10)
    .map((a) => ({ id: a.id, title: a.title, body: a.body, link: a.link || null, priority: a.priority, createdAt: a.createdAt }));
  return { status: 200, body: { items } };
}

async function submitFeedback(db, body) {
  const message = clean(body.message, 1000);
  if (message.length < 3) return { status: 400, body: { error: 'message is required' } };
  const rating = Number(body.rating);
  const doc = {
    category: FEEDBACK_CATEGORIES.includes(body.category) ? body.category : 'other',
    message,
    rating: rating >= 1 && rating <= 5 ? Math.round(rating) : null,
    district: clean(body.district, 40),
    language: LANGS.includes(body.language) ? body.language : 'en',
    appVersion: clean(body.appVersion, 20),
    platform: clean(body.platform, 20),
    deviceHash: hashDevice(body.device),
    status: 'new',
    adminNote: '',
    createdAt: nowIso(),
  };
  const id = await db.addDoc('feedback', doc);
  return { status: 200, body: { ok: true, id } };
}

async function appIdeas(db, params) {
  const deviceHash = hashDevice(params.get('device'));
  const ideas = (await db.listDocs('featureIdeas', { where: [['active', '==', true]] })).sort(
    (a, b) => (b.votes || 0) - (a.votes || 0) || String(b.createdAt).localeCompare(String(a.createdAt))
  );
  const items = await Promise.all(
    ideas.slice(0, 30).map(async (i) => ({
      id: i.id,
      title: i.title,
      description: i.description,
      status: i.status || 'open',
      votes: i.votes || 0,
      voted: deviceHash ? Boolean(await db.getDoc('ideaVotes', `${i.id}_${deviceHash}`)) : false,
    }))
  );
  return { status: 200, body: { items } };
}

async function toggleVote(db, body) {
  const id = clean(body.id, 60);
  const deviceHash = hashDevice(body.device);
  if (!id || !deviceHash) return { status: 400, body: { error: 'id and device are required' } };
  const idea = await db.getDoc('featureIdeas', id);
  if (!idea || idea.active === false) return { status: 404, body: { error: 'idea not found' } };
  const voteId = `${id}_${deviceHash}`;
  const existing = await db.getDoc('ideaVotes', voteId);
  if (existing) {
    await db.deleteDoc('ideaVotes', voteId);
    await db.increment('featureIdeas', id, 'votes', -1);
  } else {
    await db.setDoc('ideaVotes', voteId, { ideaId: id, createdAt: nowIso() });
    await db.increment('featureIdeas', id, 'votes', 1);
  }
  const updated = await db.getDoc('featureIdeas', id);
  return { status: 200, body: { voted: !existing, votes: Math.max(0, (updated && updated.votes) || 0) } };
}

// ---------------- Admin ----------------

function countBy(items, key, limit = 30) {
  const map = new Map();
  for (const it of items) {
    const keys = Array.isArray(key(it)) ? key(it) : [key(it)];
    for (const k of keys) if (k) map.set(k, (map.get(k) || 0) + 1);
  }
  return [...map.entries()]
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, limit);
}

async function overview(db) {
  const since = new Date(Date.now() - 30 * 86400000).toISOString();
  const [farmers, scans, feedback, ideas, announcements] = await Promise.all([
    db.listDocs('farmers'),
    db.listDocs('plantScans', { where: [['createdAtIso', '>=', since]] }),
    db.listDocs('feedback'),
    db.listDocs('featureIdeas'),
    db.listDocs('announcements'),
  ]);
  const ratings = feedback.map((f) => f.rating).filter((r) => typeof r === 'number');
  const sick = scans.filter((s) => !s.healthy && !s.unclear);
  const groups = farmers.flatMap(f => Array.isArray(f.livestockProfiles) ? f.livestockProfiles : [])
    .filter(g => g && !g.archivedAt);
  const animalCount = groups.reduce((sum, g) => sum + (Number.isFinite(g.headcount) ? Math.max(0, g.headcount) : 0), 0);
  const trees = farmers.flatMap(f => Array.isArray(f.treePlots) ? f.treePlots : []);
  return {
    status: 200,
    body: {
      generatedAt: nowIso(),
      farming: {
        animals: animalCount,
        groups: groups.length,
        bySpecies: countBy(groups, g => g.species),
        treePlots: trees.length,
        trees: trees.reduce((sum, t) => sum + (Number.isFinite(t.count) ? Math.max(0, t.count) : 0), 0),
      },
      farmers: {
        total: farmers.length,
        app: farmers.filter((f) => f.source !== 'ussd').length,
        ussd: farmers.filter((f) => f.source === 'ussd').length,
        smsOn: farmers.filter((f) => f.smsEnabled).length,
        weeklyTipsOn: farmers.filter((f) => f.smsEnabled && f.weeklyTips !== false).length,
        byDistrict: countBy(farmers, (f) => f.district),
        byCrop: countBy(farmers, (f) => f.crops || []),
        byLanguage: countBy(farmers, (f) => f.language),
        byMode: countBy(farmers, (f) => {
          const ms = farmerModesOf(f);
          return ms.length > 1 ? [...ms, 'mixed'] : ms;
        }),
      },
      scans: {
        last30Days: scans.length,
        sick: sick.length,
        topProblems: countBy(sick, (s) => (s.problemKey || s.problem || '').toLowerCase(), 10),
        byDistrict: countBy(sick, (s) => s.district, 10),
      },
      feedback: {
        total: feedback.length,
        new: feedback.filter((f) => (f.status || 'new') === 'new').length,
        averageRating: ratings.length ? Math.round((ratings.reduce((a, b) => a + b, 0) / ratings.length) * 10) / 10 : null,
        byCategory: countBy(feedback, (f) => f.category),
      },
      ideas: ideas
        .filter((i) => i.active !== false)
        .sort((a, b) => (b.votes || 0) - (a.votes || 0))
        .slice(0, 5)
        .map((i) => ({ id: i.id, title: i.title, votes: i.votes || 0, status: i.status || 'open' })),
      announcements: { live: announcements.filter((a) => isLive(a)).length, total: announcements.length },
    },
  };
}

async function audience(db, target) {
  const t = cleanTarget(target);
  const farmers = (await db.listDocs('farmers')).filter((f) =>
    matchesTarget(t, { district: f.district, crops: f.crops, modes: farmerModesOf(f) })
  );
  return {
    farmers: farmers.length,
    smsFarmers: farmers.filter((f) => f.smsEnabled && normalizeRwandaPhone(f.phoneNumber || f.id)).length,
    list: farmers,
  };
}

async function smsBroadcast(farmers, title, body) {
  let sent = 0;
  for (const f of farmers) {
    const phone = normalizeRwandaPhone(f.phoneNumber || f.id);
    if (!f.smsEnabled || !phone) continue;
    const lang = LANGS.includes(f.language) ? f.language : 'en';
    const t = title[lang] || title.en;
    const b = body[lang] || body.en;
    const result = await sendAfricasTalkingSms({ to: phone, message: `MuhinziAlert: ${t}. ${b}`.slice(0, 459) });
    if (result.sent) sent += 1;
  }
  return sent;
}

async function createAnnouncement(db, body) {
  const title = localized(body.title, 80);
  const text = localized(body.body, 500);
  if (!title.en && !title.rw && !title.fr) return { status: 400, body: { error: 'a title is required' } };
  // Fill missing languages from whichever was written, so every farmer sees something
  const first = (o) => o.en || o.rw || o.fr;
  for (const l of LANGS) {
    if (!title[l]) title[l] = first(title);
    if (!text[l]) text[l] = first(text);
  }
  const target = cleanTarget(body.target);
  const expiresAt = body.expiresAt && !Number.isNaN(Date.parse(body.expiresAt)) ? new Date(body.expiresAt).toISOString() : null;
  const doc = {
    title,
    body: text,
    link: APP_LINKS.includes(body.link) ? body.link : null,
    priority: body.priority === 'important' ? 'important' : 'normal',
    target,
    active: true,
    expiresAt,
    createdAt: nowIso(),
    sms: { requested: Boolean(body.sendSms), sent: 0 },
    push: { sent: 0, failed: 0 },
  };
  const id = await db.addDoc('announcements', doc);
  const pushRes = await fcmPush.pushBroadcast(db, { target, title, body: text, link: doc.link }).catch((err) => {
    console.error('[FCM announcement]', err);
    return { sent: 0, failed: 0 };
  });
  if (pushRes.sent || pushRes.failed) {
    doc.push = { sent: pushRes.sent, failed: pushRes.failed };
    await db.updateDoc('announcements', id, { push: doc.push });
  }
  if (body.sendSms) {
    const { list } = await audience(db, target);
    const sent = await smsBroadcast(list, title, text);
    await db.updateDoc('announcements', id, { sms: { requested: true, sent } });
    doc.sms.sent = sent;
  }
  return { status: 200, body: { id, ...doc } };
}

async function listSorted(db, col, filter) {
  const items = await db.listDocs(col, filter);
  return items.sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
}

/** Routes /admin/* (already authenticated). Returns { status, body } or null when no route matched. */
async function handleAdmin(db, method, url, params, readJson) {
  const [, , section, id] = url.split('/'); // "", "admin", section, id
  const body = method === 'POST' || method === 'PATCH' ? await readJson() : {};

  if (section === 'overview' && method === 'GET') return overview(db);
  if (section === 'audience' && method === 'POST') {
    const a = await audience(db, body.target);
    return { status: 200, body: { farmers: a.farmers, smsFarmers: a.smsFarmers } };
  }

  if (section === 'announcements') {
    if (!id && method === 'GET') return { status: 200, body: { items: await listSorted(db, 'announcements') } };
    if (!id && method === 'POST') return createAnnouncement(db, body);
    if (id && method === 'PATCH') {
      const patch = {};
      if (typeof body.active === 'boolean') patch.active = body.active;
      if ('expiresAt' in body) patch.expiresAt = body.expiresAt ? new Date(body.expiresAt).toISOString() : null;
      await db.updateDoc('announcements', id, patch);
      return { status: 200, body: { ok: true } };
    }
    if (id && method === 'DELETE') {
      await db.deleteDoc('announcements', id);
      return { status: 200, body: { ok: true } };
    }
  }

  if (section === 'feedback') {
    if (!id && method === 'GET') {
      const status = params.get('status');
      const items = (await listSorted(db, 'feedback'))
        .filter((f) => !status || status === 'all' || (f.status || 'new') === status)
        .map(({ deviceHash, ...rest }) => rest); // never shown to the admin
      return { status: 200, body: { items } };
    }
    if (id && method === 'PATCH') {
      const patch = {};
      if (FEEDBACK_STATUS.includes(body.status)) patch.status = body.status;
      if (typeof body.adminNote === 'string') patch.adminNote = clean(body.adminNote, 500);
      await db.updateDoc('feedback', id, patch);
      return { status: 200, body: { ok: true } };
    }
    if (id && method === 'DELETE') {
      await db.deleteDoc('feedback', id);
      return { status: 200, body: { ok: true } };
    }
  }

  if (section === 'ideas') {
    if (!id && method === 'GET') return { status: 200, body: { items: await listSorted(db, 'featureIdeas') } };
    if (!id && method === 'POST') {
      const title = localized(body.title, 80);
      if (!title.en && !title.rw && !title.fr) return { status: 400, body: { error: 'a title is required' } };
      const description = localized(body.description, 300);
      const first = (o) => o.en || o.rw || o.fr;
      for (const l of LANGS) {
        if (!title[l]) title[l] = first(title);
        if (!description[l]) description[l] = first(description);
      }
      const doc = { title, description, status: 'open', active: true, votes: 0, createdAt: nowIso() };
      const newId = await db.addDoc('featureIdeas', doc);
      return { status: 200, body: { id: newId, ...doc } };
    }
    if (id && method === 'PATCH') {
      const patch = {};
      if (IDEA_STATUS.includes(body.status)) patch.status = body.status;
      if (typeof body.active === 'boolean') patch.active = body.active;
      await db.updateDoc('featureIdeas', id, patch);
      return { status: 200, body: { ok: true } };
    }
    if (id && method === 'DELETE') {
      await db.deleteDoc('featureIdeas', id);
      return { status: 200, body: { ok: true } };
    }
  }
  return null;
}

module.exports = { appAnnouncements, submitFeedback, appIdeas, toggleVote, handleAdmin, overview, APP_LINKS };
