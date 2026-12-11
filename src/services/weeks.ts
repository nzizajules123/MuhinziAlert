/** Week ids in Kigali time (same as ussd-backend/weeks.js): plant-doctor scans are grouped by week. */

const KIGALI_OFFSET_MS = 2 * 3600 * 1000;

/** ISO week id like "2026-W50". */
export function weekId(date = new Date()): string {
  const d = new Date(date.getTime() + KIGALI_OFFSET_MS);
  const day = (d.getUTCDay() + 6) % 7; // Monday = 0
  const thursday = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() - day + 3));
  const yearStart = Date.UTC(thursday.getUTCFullYear(), 0, 1);
  const week = 1 + Math.floor((thursday.getTime() - yearStart) / 86400000 / 7);
  return `${thursday.getUTCFullYear()}-W${String(week).padStart(2, '0')}`;
}

/** Key the backend uses to find a district's recent scans. */
export const outbreakKey = (district: string, date = new Date()) => `${district}|${weekId(date)}`;
