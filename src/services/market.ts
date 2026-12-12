/**
 * Crop market prices (WFP monthly retail prices, through the backend). The last answer
 * is saved so prices still show without internet.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';

import { backendJson } from '@/services/backend';

export interface MarketSummary {
  market: string;
  district: string;
  distanceKm: number | null;
  latest: { month: string; price: number };
  avg12: number;
  min12: number;
  max12: number;
  /** % change over the last 3 months */
  change3m: number | null;
  series: { month: string; price: number }[];
}

export interface CropPrices {
  crop: string;
  unit?: 'kg';
  currency?: 'RWF';
  markets: MarketSummary[];
  national: { month: string; median: number; markets: number } | null;
  /** Price now compared with the last 12 months at the main market */
  level: 'high' | 'normal' | 'low' | 'unknown';
  /** Month (1–12) when prices are usually highest */
  bestMonth: number | null;
}

export interface MarketPrices {
  source: string;
  dataAsOf: string;
  district: string;
  crops: CropPrices[];
}

const CACHE_KEY = 'muhinzi_market_prices_v1';

/** In-memory mirror of the latest market prices so AI context can read them synchronously. */
let memoryPrices: MarketPrices | null = null;

AsyncStorage.getItem(CACHE_KEY)
  .then((raw) => {
    if (raw && !memoryPrices) {
      const parsed = JSON.parse(raw) as { data?: MarketPrices };
      if (parsed?.data) memoryPrices = parsed.data;
    }
  })
  .catch(() => undefined);

export function getCachedMarketPrices(): MarketPrices | null {
  return memoryPrices;
}

export function getCachedCropMarketPrice(crop: string): { price: number; market?: string } | null {
  const row = memoryPrices?.crops.find((c) => c.crop === crop);
  if (!row) return null;
  const top = row.markets[0];
  if (top?.latest?.price) return { price: top.latest.price, market: top.market };
  if (row.national?.median) return { price: row.national.median };
  return null;
}

/** Crops the price data covers (app crop ids). */
export const MARKET_CROPS = ['maize', 'beans', 'irish_potatoes', 'cassava', 'sorghum', 'rice', 'bananas', 'cabbage'];

export async function fetchMarketPrices(
  district: string,
  crops: string[]
): Promise<{ data: MarketPrices | null; savedAt?: string; fromCache: boolean }> {
  const q = new URLSearchParams({ district, crops: crops.join(',') }).toString();
  const data = await backendJson<MarketPrices>(`/market/prices?${q}`, undefined, 45000);
  if (data && Array.isArray(data.crops)) {
    memoryPrices = data;
    const savedAt = new Date().toISOString();
    AsyncStorage.setItem(CACHE_KEY, JSON.stringify({ data, savedAt })).catch(() => undefined);
    return { data, savedAt, fromCache: false };
  }
  try {
    const raw = await AsyncStorage.getItem(CACHE_KEY);
    if (raw) {
      const cached = JSON.parse(raw) as { data: MarketPrices; savedAt: string };
      memoryPrices = cached.data;
      return { data: cached.data, savedAt: cached.savedAt, fromCache: true };
    }
  } catch {
    // no saved copy
  }
  return { data: null, fromCache: true };
}

/** "2026-08" -> "Aug 2026" in the farmer's language */
export function monthLabel(month: string, lang: 'rw' | 'en' | 'fr', short = false): string {
  const [y, m] = month.split('-').map(Number);
  return `${monthName(m, lang, short)} ${y}`;
}

const MONTHS = {
  en: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
  rw: ['Mutarama', 'Gashyantare', 'Werurwe', 'Mata', 'Gicurasi', 'Kamena', 'Nyakanga', 'Kanama', 'Nzeri', 'Ukwakira', 'Ugushyingo', 'Ukuboza'],
  fr: ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'],
};

export function monthName(m: number, lang: 'rw' | 'en' | 'fr', short = false): string {
  const name = MONTHS[lang][m - 1] ?? '';
  return short ? name.slice(0, 3) : name;
}
