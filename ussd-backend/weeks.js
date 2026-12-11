/** Week ids shared by the app and the server, in Kigali time (UTC+2, no daylight saving). */

const KIGALI_OFFSET_MS = 2 * 3600 * 1000;

/** ISO week id like "2026-W50" for a date (Kigali time). */
function weekId(date = new Date()) {
  const d = new Date(date.getTime() + KIGALI_OFFSET_MS);
  const day = (d.getUTCDay() + 6) % 7; // Monday = 0
  const thursday = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() - day + 3));
  const yearStart = Date.UTC(thursday.getUTCFullYear(), 0, 1);
  const week = 1 + Math.floor((thursday.getTime() - yearStart) / 86400000 / 7);
  return `${thursday.getUTCFullYear()}-W${String(week).padStart(2, '0')}`;
}

/** This week and the `count - 1` weeks before it, newest first. */
function recentWeekIds(count = 3, now = new Date()) {
  return Array.from({ length: count }, (_, i) => weekId(new Date(now.getTime() - i * 7 * 86400000)));
}

/** Current Kigali weekday (0 = Sunday) and hour. */
function kigaliNow(now = new Date()) {
  const d = new Date(now.getTime() + KIGALI_OFFSET_MS);
  return { weekday: d.getUTCDay(), hour: d.getUTCHours(), month: d.getUTCMonth() + 1 };
}

module.exports = { weekId, recentWeekIds, kigaliNow };
