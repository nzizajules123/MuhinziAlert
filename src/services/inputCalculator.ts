/**
 * Input calculator: plot size + crop -> how much seed, fertilizer and manure to buy, and
 * roughly what it costs. Rates are typical recommendations for Rwanda (per hectare); prices
 * are examples the farmer can change, saved on the phone.
 */
import { createPersistedStore } from '@/services/persistedStore';
import { AreaUnit } from '@/services/farmDiary';

export type InputId = 'seed' | 'dap' | 'urea' | 'npk' | 'manure';
export type InputTiming = 'planting' | 'topDress' | 'beforePlanting';

export interface CropRates {
  /** Seed per hectare, in `seedUnit` */
  seed: number;
  seedUnit: 'kg' | 'cuttings';
  /** Fertilizer kg per hectare */
  dap?: number;
  urea?: number;
  npk?: number;
  /** Compost or farmyard manure, kg per hectare */
  manure: number;
  /** Typical Rwanda smallholder harvest yield, kg per hectare */
  yieldKgPerHa: number;
  spacing: string;
}

export const CROP_RATES: Record<string, CropRates> = {
  maize: { seed: 25, seedUnit: 'kg', dap: 100, urea: 100, manure: 10000, yieldKgPerHa: 3500, spacing: '75 x 25 cm' },
  beans: { seed: 100, seedUnit: 'kg', dap: 100, manure: 5000, yieldKgPerHa: 1400, spacing: '40 x 10 cm' },
  irish_potatoes: { seed: 2000, seedUnit: 'kg', npk: 300, manure: 10000, yieldKgPerHa: 15000, spacing: '70 x 30 cm' },
  cassava: { seed: 10000, seedUnit: 'cuttings', npk: 100, manure: 5000, yieldKgPerHa: 14000, spacing: '1 x 1 m' },
  sorghum: { seed: 10, seedUnit: 'kg', dap: 50, urea: 50, manure: 5000, yieldKgPerHa: 1800, spacing: '60 x 20 cm' },
  soybean: { seed: 70, seedUnit: 'kg', dap: 100, manure: 5000, yieldKgPerHa: 1200, spacing: '40 x 5 cm' },
  wheat: { seed: 120, seedUnit: 'kg', dap: 100, urea: 50, manure: 5000, yieldKgPerHa: 2200, spacing: '20 cm rows' },
  rice: { seed: 40, seedUnit: 'kg', npk: 200, urea: 100, manure: 5000, yieldKgPerHa: 4500, spacing: '20 x 20 cm' },
};

/** Fallback retail market prices (RWF/kg) used only when live market prices are not cached yet. */
export const DEFAULT_MARKET_PRICES_RWF: Record<string, number> = {
  maize: 450,
  beans: 950,
  irish_potatoes: 420,
  cassava: 350,
  sorghum: 500,
  soybean: 1100,
  wheat: 650,
  rice: 1200,
};

export const CALCULATOR_CROPS = Object.keys(CROP_RATES);

/** Example prices in RWF (seed per kg or per cutting; fertilizer and manure per kg). */
export const DEFAULT_PRICES: Record<string, number> = {
  'seed:maize': 1500,
  'seed:beans': 900,
  'seed:irish_potatoes': 400,
  'seed:cassava': 20,
  'seed:sorghum': 800,
  'seed:soybean': 900,
  'seed:wheat': 700,
  'seed:rice': 1000,
  dap: 900,
  urea: 750,
  npk: 900,
  manure: 15,
};

export const priceStore = createPersistedStore<Record<string, number>>('muhinzi_input_prices_v1', {});
export const usePrices = priceStore.useStore;

export const priceKey = (input: InputId, crop: string) => (input === 'seed' ? `seed:${crop}` : input);

export function priceOf(prices: Record<string, number>, input: InputId, crop: string): number {
  const key = priceKey(input, crop);
  return prices[key] ?? DEFAULT_PRICES[key] ?? 0;
}

export const setPrice = (key: string, value: number) =>
  priceStore.set((p) => ({ ...p, [key]: Math.max(0, Math.round(value)) }));

export interface InputLine {
  id: InputId;
  /** "DAP", "Urea", "NPK 17-17-17", seed, manure */
  quantity: number;
  unit: 'kg' | 'cuttings';
  /** 50 kg bags (fertilizer only) */
  bags?: number;
  pricePerUnit: number;
  cost: number;
  timing: InputTiming;
}

export function areaToHa(size: number, unit: AreaUnit): number {
  return unit === 'ha' ? size : unit === 'are' ? size / 100 : size / 10000;
}

const roundQty = (q: number) => (q >= 100 ? Math.round(q) : Math.round(q * 10) / 10);

export function calculateInputs(crop: string, size: number, unit: AreaUnit, prices: Record<string, number>) {
  const rates = CROP_RATES[crop];
  if (!rates || !(size > 0)) return null;
  const ha = areaToHa(size, unit);
  const lines: InputLine[] = [];
  const add = (id: InputId, perHa: number | undefined, timing: InputTiming, lineUnit: 'kg' | 'cuttings' = 'kg') => {
    if (!perHa) return;
    const quantity = roundQty(perHa * ha);
    const pricePerUnit = priceOf(prices, id, crop);
    lines.push({
      id,
      quantity,
      unit: lineUnit,
      bags: id === 'dap' || id === 'urea' || id === 'npk' ? Math.round((quantity / 50) * 10) / 10 : undefined,
      pricePerUnit,
      cost: Math.round(quantity * pricePerUnit),
      timing,
    });
  };
  add('seed', rates.seed, 'planting', rates.seedUnit);
  add('manure', rates.manure, 'beforePlanting');
  add('dap', rates.dap, 'planting');
  add('npk', rates.npk, 'planting');
  add('urea', rates.urea, 'topDress');
  return { ha, rates, lines, total: lines.reduce((sum, l) => sum + l.cost, 0) };
}

export interface CropEconomics {
  ha: number;
  plantingCost: number;
  expectedYieldKg: number;
  marketPricePerKg: number;
  isLiveMarketPrice: boolean;
  estimatedRevenue: number;
  estimatedProfit: number;
}

export function estimateCropEconomics(
  crop: string,
  size: number,
  unit: AreaUnit,
  prices: Record<string, number>,
  liveMarketPricePerKg?: number | null
): CropEconomics | null {
  const inputs = calculateInputs(crop, size, unit, prices);
  if (!inputs) return null;
  const expectedYieldKg = Math.max(1, Math.round(inputs.rates.yieldKgPerHa * inputs.ha));
  const hasLive = typeof liveMarketPricePerKg === 'number' && liveMarketPricePerKg > 0;
  const marketPricePerKg = hasLive ? Math.round(liveMarketPricePerKg) : (DEFAULT_MARKET_PRICES_RWF[crop] ?? 500);
  const estimatedRevenue = expectedYieldKg * marketPricePerKg;
  return {
    ha: inputs.ha,
    plantingCost: inputs.total,
    expectedYieldKg,
    marketPricePerKg,
    isLiveMarketPrice: hasLive,
    estimatedRevenue,
    estimatedProfit: estimatedRevenue - inputs.total,
  };
}

export function formatFarmSizeLabel(size?: number, unit: AreaUnit = 'are'): string {
  if (!size || !(size > 0)) return '';
  const unitText = unit === 'm2' ? 'm²' : unit;
  const ha = areaToHa(size, unit);
  const haRounded = Math.round(ha * 100) / 100;
  return unit === 'ha' ? `${size} ha` : `${size} ${unitText} (${haRounded} ha)`;
}
