import AsyncStorage from '@react-native-async-storage/async-storage';
import { backendJson } from './backend';
import { LanguageCode } from '../types/app';

export interface LivestockPrice {
  id: string;
  label: Record<LanguageCode, string>;
  unit: string;
  currency: 'RWF';
  refPrice: number | null;
  month?: string;
  market?: string;
  estimated?: boolean;
}
const CACHE = 'muhinzi_livestock_prices_v1';
export async function fetchLivestockPrices(district: string): Promise<{ products: LivestockPrice[]; cached: boolean }> {
  const key = CACHE + '_' + district;
  const result = await backendJson<{ products: LivestockPrice[] }>('/market/livestock?' + new URLSearchParams({ district }), undefined, 45000);
  if (Array.isArray(result?.products)) {
    await AsyncStorage.setItem(key, JSON.stringify(result.products)).catch(() => undefined);
    return { products: result.products, cached: false };
  }
  try {
    const raw = await AsyncStorage.getItem(key);
    const products: unknown = raw ? JSON.parse(raw) : [];
    return { products: Array.isArray(products) ? products : [], cached: true };
  } catch { return { products: [], cached: true }; }
}
