/**
 * Disease alerts for neighbours.
 *
 *   GET /outbreaks?district=Musanze&sector=Muhoza&farmer=+2507...
 *
 * Every plant-doctor scan is saved in Firestore `plantScans` with `outbreakKey = "<district>|<week>"`.
 * This groups the last 3 weeks of scans in a district by problem and returns counts only:
 * never phone numbers, farmer ids or other farmers' photos.
 */
const { recentWeekIds } = require('./weeks');

const CACHE_MS = 10 * 60 * 1000;
const cache = new Map(); // district -> { at, scans }

/** "Fall Armyworm (Spodoptera frugiperda)" -> "fall armyworm" */
function normalizeKey(text) {
  return String(text || '')
    .toLowerCase()
    .replace(/\(.*?\)/g, ' ')
    .replace(/[^\p{L}\p{N}\s-]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

const IGNORED = new Set(['', 'healthy', 'unknown', 'none', 'no problem', 'unclear', 'not a plant']);
const SEVERITY_RANK = { low: 1, medium: 2, high: 3 };

function scanDate(scan) {
  if (scan.createdAt && typeof scan.createdAt.toDate === 'function') return scan.createdAt.toDate();
  if (scan.createdAtIso) return new Date(scan.createdAtIso);
  return null;
}

async function loadScans(db, district) {
  const hit = cache.get(district);
  if (hit && Date.now() - hit.at < CACHE_MS) return hit.scans;
  if (typeof db.listPlantScans !== 'function') return [];
  const keys = recentWeekIds(3).map((w) => `${district}|${w}`);
  const scans = await db.listPlantScans(keys);
  cache.set(district, { at: Date.now(), scans });
  return scans;
}

function clearOutbreakCache(district) {
  if (district) cache.delete(district);
  else cache.clear();
}

/** Groups recent problem reports in a district. `farmerId` (the caller) is never counted as a neighbour. */
async function getOutbreaks(db, { district, sector, farmerId, domain }) {
  if (!district) return { district: '', items: [] };
  const since = Date.now() - 21 * 86400000;
  const scans = await loadScans(db, district);
  const groups = new Map();

  for (const scan of scans) {
    const scanDomain = scan.domain || 'crop';
    if (domain && domain !== 'all' && scanDomain !== domain) continue;
    const d = scan.diagnosis || {};
    if (scan.healthy || d.unclear || scan.confidence === 'low') continue;
    const when = scanDate(scan);
    if (!when || when.getTime() < since) continue;
    const key = normalizeKey(scan.problemKey || scan.problem);
    if (IGNORED.has(key)) continue;

    const groupKey = `${scanDomain}:${key}`;
    const g =
      groups.get(groupKey) ||
      {
        key,
        domain: scanDomain,
        names: {},
        plants: new Set(),
        kind: scan.kind || 'unknown',
        reports: 0,
        farmers: new Set(),
        sectorFarmers: new Set(),
        mine: 0,
        severity: 'low',
        lastReportedAt: 0,
        prevention: {},
      };
    const mine = farmerId && scan.farmerId === farmerId;
    g.reports += 1;
    if (mine) g.mine += 1;
    else {
      g.farmers.add(scan.farmerId || `anon-${g.reports}`);
      if (sector && scan.sector === sector) g.sectorFarmers.add(scan.farmerId || `anon-${g.reports}`);
    }
    if (scan.plant || scan.subject) g.plants.add(String(scan.plant || scan.subject));
    const lang = scan.language || 'en';
    if (scan.problem && !g.names[lang]) g.names[lang] = String(scan.problem).slice(0, 60);
    if (SEVERITY_RANK[scan.severity] > SEVERITY_RANK[g.severity]) g.severity = scan.severity;
    if (when.getTime() > g.lastReportedAt) g.lastReportedAt = when.getTime();
    const prevention = d.treatment && Array.isArray(d.treatment.prevention) ? d.treatment.prevention : [];
    const now = d.treatment && Array.isArray(d.treatment.now) ? d.treatment.now : [];
    if (!g.prevention[lang] && (prevention.length || now.length)) {
      g.prevention[lang] = [...now.slice(0, 2), ...prevention.slice(0, 3)].map((x) => String(x).slice(0, 200));
    }
    groups.set(groupKey, g);
  }

  const items = [...groups.values()]
    .map((g) => {
      const neighbours = g.farmers.size;
      const inSector = g.sectorFarmers.size;
      return {
        key: g.key,
        domain: g.domain,
        names: g.names,
        plants: [...g.plants].slice(0, 4),
        kind: g.kind,
        reports: g.reports,
        neighbours,
        inSector,
        mine: g.mine,
        severity: g.severity,
        lastReportedAt: new Date(g.lastReportedAt).toISOString(),
        prevention: g.prevention,
        // Warn the farmer when 2+ other farmers in the district, or 1+ in their own sector, reported it
        alert: neighbours >= 2 || inSector >= 1,
      };
    })
    .sort((a, b) => Number(b.alert) - Number(a.alert) || b.neighbours - a.neighbours || b.lastReportedAt.localeCompare(a.lastReportedAt));

  return { district, sector: sector || '', domain: domain || 'all', weeks: recentWeekIds(3), generatedAt: new Date().toISOString(), items };
}

module.exports = { getOutbreaks, normalizeKey, clearOutbreakCache };
