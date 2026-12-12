/**
 * SMS for farmers, written by the server (the app can't send arbitrary text):
 *   - welcome SMS when a farmer turns SMS alerts on in the app
 *   - heavy-rain warnings for every farmer with SMS on, checked on a schedule
 * Only numbers registered in Firestore `farmers/{phone}` with smsEnabled are ever texted.
 */
const { sendAfricasTalkingSms } = require('./africasTalking');
const { getDistrictCoordinates } = require('./districts');
const fcmPush = require('./fcmPush');

const HEAVY_RAIN_MM = 20;

function normalizeRwandaPhone(phone) {
  const digits = String(phone || '').replace(/[^\d]/g, '');
  if (digits.startsWith('250') && digits.length === 12) return `+${digits}`;
  if (digits.startsWith('07') && digits.length === 10) return `+250${digits.slice(1)}`;
  if (digits.startsWith('7') && digits.length === 9) return `+250${digits}`;
  return null;
}

const t = (lang, en, rw, fr) => (lang === 'rw' ? rw : lang === 'fr' ? fr : en);

function welcomeText(f) {
  return t(
    f.language,
    `MuhinziAlert: SMS alerts are ON for ${f.district} (${f.sector}). We'll text you before heavy rain. Dial *384*7507# anytime.`,
    `MuhinziAlert: Ubutumwa bwa SMS bwatangiye kuri ${f.district} (${f.sector}). Tuzakumenyesha mbere y'imvura nyinshi. Kanda *384*7507#.`,
    `MuhinziAlert : alertes SMS activées pour ${f.district} (${f.sector}). Nous vous préviendrons avant les fortes pluies. *384*7507#.`
  );
}

function rainText(f, day) {
  const crops = (f.crops || []).slice(0, 2).join(', ') || 'crops';
  return t(
    f.language,
    `MuhinziAlert: Heavy rain ${day.label} in ${f.district}: ${day.mm}mm (${day.chance}%). Clear drainage, protect ${crops} seedlings, delay fertilizer.`,
    `MuhinziAlert: Imvura nyinshi ${day.label} muri ${f.district}: ${day.mm}mm (${day.chance}%). Siba imiringoti, rinda ingemwe, tegereza gushyira ifumbire.`,
    `MuhinziAlert : forte pluie ${day.label} à ${f.district} : ${day.mm}mm (${day.chance}%). Dégagez les rigoles, protégez les plants, reportez l'engrais.`
  );
}

async function fetchHeavyRain(district) {
  const { lat, lon } = getDistrictCoordinates(district);
  const url =
    `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}` +
    '&daily=weather_code,precipitation_sum,precipitation_probability_max&timezone=Africa%2FKigali&forecast_days=3';
  const res = await fetch(url);
  if (!res.ok) return null;
  const d = (await res.json()).daily;
  for (let i = 0; i < Math.min(2, d.time.length); i++) {
    const mm = Math.round(d.precipitation_sum[i] || 0);
    const code = Number(d.weather_code[i] || 0);
    if (mm >= HEAVY_RAIN_MM || code >= 95) {
      return {
        date: d.time[i],
        mm,
        chance: Math.round(d.precipitation_probability_max[i] || 0),
        index: i,
      };
    }
  }
  return null;
}

/** App: farmer turned SMS on. Sends one welcome SMS (at most once per 24 h). */
async function subscribe(db, body) {
  const phone = normalizeRwandaPhone(body.phone);
  if (!phone) return { status: 400, body: { ok: false, error: 'invalid Rwanda phone number' } };
  const ref = db.collection('farmers').doc(phone);
  const snap = await ref.get();
  if (!snap.exists) return { status: 404, body: { ok: false, error: 'farmer not registered yet' } };
  const farmer = snap.data();
  if (!farmer.smsEnabled) return { status: 409, body: { ok: false, error: 'SMS alerts are off for this farmer' } };

  const last = farmer.welcomeSmsAt ? Date.parse(farmer.welcomeSmsAt) : 0;
  if (Date.now() - last < 24 * 3600 * 1000) return { status: 200, body: { ok: true, sent: false, reason: 'already welcomed' } };

  const result = await sendAfricasTalkingSms({ to: phone, message: welcomeText(farmer) });
  if (result.sent) await ref.set({ welcomeSmsAt: new Date().toISOString() }, { merge: true });
  return { status: result.sent ? 200 : 502, body: { ok: result.sent, sent: result.sent } };
}

/** Scheduled: text heavy-rain warnings once per farmer per rain day. */
async function runRainAlerts(db) {
  if (typeof db.listSmsFarmers !== 'function') return { checked: 0, sent: 0, error: 'listing not supported' };
  const farmers = await db.listSmsFarmers();
  const byDistrict = new Map();
  let sent = 0;
  for (const farmer of farmers) {
    const phone = normalizeRwandaPhone(farmer.phoneNumber || farmer.id);
    if (!phone || !farmer.district) continue;
    if (!byDistrict.has(farmer.district)) {
      byDistrict.set(farmer.district, await fetchHeavyRain(farmer.district).catch(() => null));
    }
    const rain = byDistrict.get(farmer.district);
    if (!rain || farmer.lastRainSmsDate === rain.date) continue;
    const label = rain.index === 0 ? t(farmer.language, 'today', 'uyu munsi', "aujourd'hui") : t(farmer.language, 'tomorrow', 'ejo', 'demain');
    const result = await sendAfricasTalkingSms({ to: phone, message: rainText(farmer, { ...rain, label }) });
    if (result.sent) {
      sent += 1;
      await db.collection('farmers').doc(phone).set({ lastRainSmsDate: rain.date }, { merge: true });
    }
  }
  // Also fetch rain forecasts for districts with registered FCM push devices
  if (fcmPush.isConfigured() && typeof db.listDocs === 'function') {
    const pushDevices = await db.listDocs('pushTokens').catch(() => []);
    for (const d of pushDevices) {
      if (d.district && !byDistrict.has(d.district)) {
        byDistrict.set(d.district, await fetchHeavyRain(d.district).catch(() => null));
      }
    }
  }
  const pushRes = await fcmPush
    .sendRainPushAlerts(db, byDistrict, (device, rain) => {
      const label =
        rain.index === 0
          ? t(device.language, 'today', 'uyu munsi', "aujourd'hui")
          : t(device.language, 'tomorrow', 'ejo', 'demain');
      return {
        title: t(
          device.language,
          `Heavy rain alert · ${device.district}`,
          `Integuza y'imvura nyinshi · ${device.district}`,
          `Alerte forte pluie · ${device.district}`
        ),
        body: rainText(device, { ...rain, label }),
      };
    })
    .catch(() => ({ sent: 0 }));

  return { checked: farmers.length, districts: byDistrict.size, sent, pushSent: pushRes.sent };
}

/** Starts the periodic check (default every 3 h; SMS_ALERT_INTERVAL_HOURS=0 disables). */
function startRainAlertSchedule(db) {
  const hours = Number(process.env.SMS_ALERT_INTERVAL_HOURS ?? 3);
  if (!hours || hours <= 0) {
    console.log('[SMS alerts] schedule disabled');
    return;
  }
  const run = () =>
    runRainAlerts(db)
      .then((r) => console.log('[SMS alerts]', JSON.stringify(r)))
      .catch((err) => console.error('[SMS alerts] failed', err));
  setTimeout(run, 2 * 60 * 1000);
  setInterval(run, hours * 3600 * 1000);
  console.log(`[SMS alerts] heavy-rain SMS check every ${hours} h`);
}

module.exports = { subscribe, runRainAlerts, startRainAlertSchedule, normalizeRwandaPhone };
