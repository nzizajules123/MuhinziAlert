/**
 * Crop market prices for the app.
 *
 *   GET /market/prices?district=Musanze&crops=maize,beans
 *
 * Source: WFP Rwanda food prices on HDX (CC BY-IGO), monthly retail prices in RWF/kg
 * for about 27 markets. The 20 MB CSV is downloaded at most once a day and kept as a
 * small table in memory: retail RWF/kg prices by market, crop and month.
 */
const { getDistrictCoordinates } = require('./districts');

const CSV_URL =
  'https://data.humdata.org/dataset/a4a84c1c-81d1-491b-9fbe-1955ae736508/resource/8c22eeb5-cc2e-46bc-8a0d-08b7486b2486/download/wfp_food_prices_rwa.csv';
const REFRESH_MS = 24 * 3600 * 1000;
const SOURCE = 'WFP Rwanda food prices (HDX)';

/** App crop id -> WFP commodity names (first match wins per market/month). */
const CROPS = {
  maize: ['Maize'],
  beans: ['Beans (dry)', 'Beans'],
  irish_potatoes: ['Potatoes (Irish)', 'Potatoes'],
  cassava: ['Cassava'],
  sorghum: ['Sorghum'],
  rice: ['Rice (local)'],
  bananas: ['Bananas'],
  cabbage: ['Cabbage'],
};

/** Free-text crop names farmers type -> crop id */
const ALIASES = {
  maize: 'maize', corn: 'maize', ibigori: 'maize', 'maïs': 'maize', mais: 'maize',
  beans: 'beans', bean: 'beans', ibishyimbo: 'beans', haricot: 'beans', haricots: 'beans',
  irish_potatoes: 'irish_potatoes', potatoes: 'irish_potatoes', potato: 'irish_potatoes', ibirayi: 'irish_potatoes', 'pomme de terre': 'irish_potatoes',
  cassava: 'cassava', imyumbati: 'cassava', manioc: 'cassava',
  sorghum: 'sorghum', amasaka: 'sorghum', sorgho: 'sorghum',
  rice: 'rice', umuceri: 'rice', riz: 'rice',
  bananas: 'bananas', banana: 'bananas', ibitoki: 'bananas', bananes: 'bananas',
  cabbage: 'cabbage', amashu: 'cabbage', chou: 'cabbage',
};

const commodityToCrop = new Map();
for (const [crop, names] of Object.entries(CROPS)) for (const n of names) commodityToCrop.set(n, crop);
const ANIMAL_PRODUCTS = {
  milk: { names: ['Milk'], unit: 'L', label: { en: 'Milk', rw: 'Amata', fr: 'Lait' } },
  eggs: { names: ['Eggs'], unit: 'Unit', label: { en: 'Eggs', rw: 'Amagi', fr: 'Œufs' } },
  beef_meat: { names: ['Meat (beef)'], unit: 'KG', label: { en: 'Beef', rw: 'Inyama z’inka', fr: 'Bœuf' } },
  goat_meat: { names: ['Meat (goat)'], unit: 'KG', label: { en: 'Goat meat', rw: 'Inyama z’ihene', fr: 'Viande de chèvre' } },
  pork: { names: ['Meat (pork)'], unit: 'KG', label: { en: 'Pork', rw: 'Inyama z’ingurube', fr: 'Porc' } },
  mutton: { names: ['Meat (mutton)'], unit: 'KG', label: { en: 'Mutton', rw: 'Inyama z’intama', fr: 'Mouton' } },
  beef_live: { names: ['Livestock (cattle)'], unit: 'Unit', label: { en: 'Cattle', rw: 'Inka', fr: 'Bovins' } },
  goat_live: { names: ['Livestock (Goat)'], unit: 'Unit', label: { en: 'Goats', rw: 'Ihene', fr: 'Chèvres' } },
  pork_live: { names: ['Livestock (pig)'], unit: 'Unit', label: { en: 'Pigs', rw: 'Ingurube', fr: 'Porcs' } },
  chicken_live: { names: ['Livestock (hen)'], unit: 'Unit', label: { en: 'Hens', rw: 'Inkoko', fr: 'Poules' } },
  sheep: { names: ['Livestock (Sheep)'], unit: 'Unit', label: { en: 'Sheep', rw: 'Intama', fr: 'Moutons' } },
};
for (const [id, product] of Object.entries(ANIMAL_PRODUCTS)) {
  for (const name of product.names) commodityToCrop.set(name, 'lv_' + id);
}

let table = null; // { markets: Map, series: Map<"market|crop", Map<"YYYY-MM", price>>, latestMonth, loadedAt }
let loading = null;

/** Splits one CSV line, honouring "quoted, fields". */
function splitCsv(line) {
  const out = [];
  let cur = '';
  let quoted = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (quoted && line[i + 1] === '"') {
        cur += '"';
        i++;
      } else quoted = !quoted;
    } else if (ch === ',' && !quoted) {
      out.push(cur);
      cur = '';
    } else cur += ch;
  }
  out.push(cur);
  return out;
}

function parse(text) {
  const lines = text.split(/\r?\n/);
  const header = splitCsv(lines[0]);
  const col = (name) => header.indexOf(name);
  const c = {
    date: col('date'), admin1: col('admin1'), admin2: col('admin2'), market: col('market'),
    lat: col('latitude'), lon: col('longitude'), commodity: col('commodity'), unit: col('unit'),
    pricetype: col('pricetype'), currency: col('currency'), price: col('price'), flag: col('priceflag'),
  };
  if (Object.values(c).some((i) => i < 0)) throw new Error('unexpected CSV columns');

  const markets = new Map();
  const series = new Map();
  const minMonth = `${new Date().getFullYear() - 5}-01`;
  let latestMonth = '';

  for (let i = 1; i < lines.length; i++) {
    const line = lines[i];
    if (!line || line.startsWith('#')) continue;
    const f = splitCsv(line);
    if (f[c.pricetype] !== 'Retail' || f[c.currency] !== 'RWF') continue;
    if (!['actual', 'aggregate'].includes(f[c.flag])) continue;
    const crop = commodityToCrop.get(f[c.commodity]);
    if (!crop) continue;
    const unit = crop.startsWith('lv_') ? ANIMAL_PRODUCTS[crop.slice(3)]?.unit : 'KG';
    if (f[c.unit] !== unit) continue;
    const month = String(f[c.date]).slice(0, 7);
    if (month < minMonth && !crop.startsWith('lv_')) continue;
    const price = Number(f[c.price]);
    if (!Number.isFinite(price) || price <= 0) continue;
    const market = f[c.market];
    if (!markets.has(market)) {
      markets.set(market, {
        name: market,
        district: f[c.admin2],
        province: f[c.admin1],
        lat: Number(f[c.lat]),
        lon: Number(f[c.lon]),
      });
    }
    const key = `${market}|${crop}`;
    if (!series.has(key)) series.set(key, new Map());
    const s = series.get(key);
    // Average several commodity spellings in the same month (e.g. "Beans" and "Beans (dry)")
    const prev = s.get(month);
    s.set(month, prev ? (prev + price) / 2 : price);
    if (month > latestMonth) latestMonth = month;
  }
  return { markets, series, latestMonth, loadedAt: Date.now() };
}

async function ensureTable() {
  if (table && Date.now() - table.loadedAt < REFRESH_MS) return table;
  if (!loading) {
    loading = (async () => {
      try {
        const res = await fetch(CSV_URL);
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        table = parse(await res.text());
        console.log('[market] loaded', table.series.size, 'series, latest', table.latestMonth);
      } catch (err) {
        console.warn('[market] price download failed', String(err));
        if (!table) throw err;
      } finally {
        loading = null;
      }
      return table;
    })();
  }
  return loading;
}

function distanceKm(a, b) {
  const R = 6371;
  const dLat = ((b.lat - a.lat) * Math.PI) / 180;
  const dLon = ((b.lon - a.lon) * Math.PI) / 180;
  const x =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((a.lat * Math.PI) / 180) * Math.cos((b.lat * Math.PI) / 180) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(x));
}

function monthsBack(month, n) {
  const [y, m] = month.split('-').map(Number);
  const d = new Date(Date.UTC(y, m - 1 - n, 1));
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`;
}

const round = (n) => Math.round(n);
const median = (arr) => {
  const s = [...arr].sort((a, b) => a - b);
  return s.length ? (s.length % 2 ? s[(s.length - 1) / 2] : (s[s.length / 2 - 1] + s[s.length / 2]) / 2) : 0;
};

function marketSummary(t, market, crop, origin) {
  const s = t.series.get(`${market.name}|${crop}`);
  if (!s || s.size === 0) return null;
  const months = [...s.keys()].sort();
  const latestMonth = months[months.length - 1];
  // Skip markets that stopped reporting more than 6 months before the newest data
  if (!crop.startsWith('lv_') && latestMonth < monthsBack(t.latestMonth, 6)) return null;
  const latest = s.get(latestMonth);
  const yearStart = monthsBack(latestMonth, 11);
  const year = months.filter((m) => m >= yearStart).map((m) => ({ month: m, price: round(s.get(m)) }));
  const prices = year.map((p) => p.price);
  const avg12 = prices.reduce((a, b) => a + b, 0) / prices.length;
  const threeAgo = s.get(monthsBack(latestMonth, 3));
  return {
    market: market.name,
    district: market.district,
    distanceKm: origin ? round(distanceKm(origin, market)) : null,
    latest: { month: latestMonth, price: round(latest) },
    avg12: round(avg12),
    min12: Math.min(...prices),
    max12: Math.max(...prices),
    change3m: threeAgo ? Math.round(((latest - threeAgo) / threeAgo) * 100) : null,
    series: year,
  };
}

/** Month (1–12) when this crop is usually dearest, from up to 5 years of one market's prices. */
function bestSellingMonth(t, marketName, crop) {
  const s = t.series.get(`${marketName}|${crop}`);
  if (!s) return null;
  const byYear = new Map();
  for (const [month, price] of s) {
    const y = month.slice(0, 4);
    if (!byYear.has(y)) byYear.set(y, []);
    byYear.get(y).push({ m: Number(month.slice(5, 7)), price });
  }
  const ratios = Array.from({ length: 12 }, () => []);
  for (const rows of byYear.values()) {
    if (rows.length < 8) continue; // need most of a year to compare months fairly
    const mean = rows.reduce((a, r) => a + r.price, 0) / rows.length;
    for (const r of rows) ratios[r.m - 1].push(r.price / mean);
  }
  let best = null;
  ratios.forEach((list, i) => {
    if (list.length < 2) return;
    const avg = list.reduce((a, b) => a + b, 0) / list.length;
    if (!best || avg > best.avg) best = { month: i + 1, avg };
  });
  return best && best.avg >= 1.05 ? best.month : null;
}

function cropIdOf(name) {
  const key = String(name || '').trim().toLowerCase();
  return CROPS[key] ? key : ALIASES[key] || null;
}

async function getPrices({ district, crops }) {
  const t = await ensureTable();
  const origin = district ? getDistrictCoordinates(district) : null;
  const wanted = [...new Set((crops || []).map(cropIdOf).filter(Boolean))];
  const cropIds = wanted.length ? wanted : ['maize', 'beans', 'irish_potatoes', 'cassava'];

  const results = cropIds.map((crop) => {
    const reporting = [...t.markets.values()]
      .map((m) => marketSummary(t, m, crop, origin))
      .filter(Boolean);
    // Refugee-camp markets don't reflect what farmers get when selling: use them only if nothing else reports
    const open = reporting.filter((m) => !/\(camp\)/i.test(m.market));
    const all = open.length ? open : reporting;
    if (all.length === 0) return { crop, markets: [], national: null, level: 'unknown', bestMonth: null };

    const local = all.filter((m) => district && m.district.toLowerCase() === district.toLowerCase());
    const nearest = [...all].sort((a, b) => (a.distanceKm ?? 0) - (b.distanceKm ?? 0));
    const picked = (local.length ? local : nearest).slice(0, 3);

    const latestMonth = all.reduce((m, x) => (x.latest.month > m ? x.latest.month : m), '');
    const nationalPrices = all.filter((x) => x.latest.month === latestMonth).map((x) => x.latest.price);
    const main = picked[0];
    const ratio = main.latest.price / main.avg12;
    const level = ratio >= 1.1 ? 'high' : ratio <= 0.9 ? 'low' : 'normal';

    return {
      crop,
      unit: 'kg',
      currency: 'RWF',
      markets: picked,
      national: { month: latestMonth, median: round(median(nationalPrices)), markets: nationalPrices.length },
      level,
      bestMonth: bestSellingMonth(t, main.market, crop),
    };
  });

  return { source: SOURCE, dataAsOf: t.latestMonth, district: district || '', crops: results };
}

const LIVESTOCK_AND_TREE_PRODUCTS = [
  { id: 'milk', domain: 'livestock', label: { en: 'Fresh Milk', rw: 'Amata', fr: 'Lait frais' }, unit: 'liter', currency: 'RWF', refPrice: 450 },
  { id: 'eggs', domain: 'livestock', label: { en: 'Eggs (tray of 30)', rw: 'Amagi (tirayi 30)', fr: 'Œufs (plateau 30)' }, unit: 'tray', currency: 'RWF', refPrice: 4800 },
  { id: 'beef_live', domain: 'livestock', label: { en: 'Cattle (live weight)', rw: 'Inka (ibiro)', fr: 'Bovin (poids vif)' }, unit: 'kg', currency: 'RWF', refPrice: 2400 },
  { id: 'goat_live', domain: 'livestock', label: { en: 'Goat (live weight)', rw: 'Ihene (ibiro)', fr: 'Chèvre (poids vif)' }, unit: 'kg', currency: 'RWF', refPrice: 2600 },
  { id: 'pork_live', domain: 'livestock', label: { en: 'Pig (live weight)', rw: 'Ingurube (ibiro)', fr: 'Porc (poids vif)' }, unit: 'kg', currency: 'RWF', refPrice: 2300 },
  { id: 'chicken_live', domain: 'livestock', label: { en: 'Chicken (broiler/local)', rw: 'Inkoko', fr: 'Poulet' }, unit: 'bird', currency: 'RWF', refPrice: 6500 },
  { id: 'hay_fodder', domain: 'livestock', label: { en: 'Napier Grass / Hay', rw: 'Ubwatsi / Isaso', fr: 'Fourrage / Foin' }, unit: 'bundle', currency: 'RWF', refPrice: 1200 },
  { id: 'avocado_seedling', domain: 'tree', label: { en: 'Grafted Avocado Seedling', rw: 'Ingemwe y’avoka', fr: 'Plant d’avocatier greffé' }, unit: 'seedling', currency: 'RWF', refPrice: 1500 },
  { id: 'mango_seedling', domain: 'tree', label: { en: 'Grafted Mango Seedling', rw: 'Ingemwe y’umwembe', fr: 'Plant de manguier greffé' }, unit: 'seedling', currency: 'RWF', refPrice: 1800 },
  { id: 'macadamia_seedling', domain: 'tree', label: { en: 'Macadamia Seedling', rw: 'Ingemwe ya macadamia', fr: 'Plant de macadamia' }, unit: 'seedling', currency: 'RWF', refPrice: 2500 },
  { id: 'grevillea_seedling', domain: 'tree', label: { en: 'Grevillea Agroforestry Seedling', rw: 'Ingemwe ya gereveriya', fr: 'Plant de grevillea' }, unit: 'seedling', currency: 'RWF', refPrice: 300 },
];

LIVESTOCK_AND_TREE_PRODUCTS.push(
  { id: 'sheep', domain: 'livestock', label: { en: 'Sheep', rw: 'Intama', fr: 'Moutons' }, unit: 'kg', currency: 'RWF', refPrice: null },
  { id: 'rabbits', domain: 'livestock', label: { en: 'Rabbits', rw: 'Inkwavu', fr: 'Lapins' }, unit: 'animal', currency: 'RWF', refPrice: null }
);

async function getLivestockPrices(district) {
  const t = await ensureTable();
  const origin = district ? getDistrictCoordinates(district) : null;
  const products = Object.entries(ANIMAL_PRODUCTS).map(([id, product]) => {
    const rows = [...t.markets.values()]
      .map(m => marketSummary(t, m, 'lv_' + id, origin)).filter(Boolean)
      .filter(m => !/\(camp\)/i.test(m.market));
    const local = rows.filter(m => m.district.toLowerCase() === String(district || '').toLowerCase());
    const best = [...(local.length ? local : rows)].sort((a, b) =>
      b.latest.month.localeCompare(a.latest.month) || (a.distanceKm ?? Infinity) - (b.distanceKm ?? Infinity))[0];
    return best ? { id, label: product.label, unit: product.unit === 'Unit' ? (id === 'eggs' ? 'egg' : 'animal') : product.unit === 'L' ? 'L' : 'kg',
      currency: 'RWF', refPrice: best.latest.price, month: best.latest.month, market: best.market } : null;
  }).filter(Boolean);
  return { source: SOURCE, products };
}

module.exports = { getPrices, getLivestockPrices, cropIdOf, CROPS, LIVESTOCK_AND_TREE_PRODUCTS };
