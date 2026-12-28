/**
 * Farm diary: plots, what was planted, money spent, harvest and sales, by season.
 * Saved on the phone. The AI advisor gets a short summary so its advice fits the farmer's history.
 */
import { addDaysISO, todayISO } from '@/services/farmTasks';
import { createPersistedStore } from '@/services/persistedStore';
import { LanguageCode } from '@/types/app';

export type AreaUnit = 'm2' | 'are' | 'ha';
export type RecordKind = 'cost' | 'harvest' | 'sale';
export type CostCategory = 'seed' | 'fertilizer' | 'pesticide' | 'labour' | 'transport' | 'equipment' | 'other';

export const COST_CATEGORIES: CostCategory[] = ['seed', 'fertilizer', 'pesticide', 'labour', 'transport', 'equipment', 'other'];

export interface Plot {
  id: string;
  name: string;
  crop: string;
  size: number;
  unit: AreaUnit;
  /** YYYY-MM-DD */
  plantedOn: string;
  /** Season id, e.g. "2026-1" (see seasonOf) */
  season: string;
  notes?: string;
  harvested?: boolean;
  createdAt: string;
}

export interface FarmRecord {
  id: string;
  plotId: string;
  /** YYYY-MM-DD */
  date: string;
  kind: RecordKind;
  domain?: 'crop' | 'livestock' | 'tree';
  category?: CostCategory;
  /** Livestock quick-log subtype */
  activityType?: 'milk' | 'eggs' | 'weight' | 'treatment' | 'breeding' | 'mortality' | 'tree_yield';
  /** Food safety: do not sell milk/eggs/meat until this date (YYYY-MM-DD) */
  withdrawalUntil?: string;
  /** RWF: money spent (cost) or received (sale) */
  amount?: number;
  /** kg harvested or sold */
  quantityKg?: number;
  /** liters (milk), trays (eggs), etc. */
  productionQty?: number;
  productionUnit?: string;
  note?: string;
  createdAt: string;
}

export interface DiaryState {
  plots: Plot[];
  records: FarmRecord[];
}

export const diaryStore = createPersistedStore<DiaryState>('muhinzi_farm_diary_v1', { plots: [], records: [] });
export const useDiary = diaryStore.useStore;

let seq = 0;
const newId = (prefix: string) => `${prefix}-${Date.now().toString(36)}-${(seq++).toString(36)}`;

// ---------- Seasons ----------
// Rwanda: Season A Sep–Jan, Season B Feb–Jun, Season C (marshland/dry) Jul–Aug.
// Id "YYYY-n" with n = 1 (B), 2 (C), 3 (A, which runs into the next year) so ids sort by time.

export function seasonOf(dateISO: string): string {
  const [y, m] = dateISO.split('-').map(Number);
  if (m >= 9) return `${y}-3`;
  if (m === 1) return `${y - 1}-3`;
  if (m <= 6) return `${y}-1`;
  return `${y}-2`;
}

export const currentSeasonId = () => seasonOf(todayISO());

export function seasonLabel(id: string, lang: LanguageCode): string {
  const [yStr, n] = id.split('-');
  const y = Number(yStr);
  const word = lang === 'rw' ? 'Igihembwe' : lang === 'fr' ? 'Saison' : 'Season';
  if (n === '3') return `${word} A ${y}/${String(y + 1).slice(2)}`;
  return `${word} ${n === '1' ? 'B' : 'C'} ${y}`;
}

/** The season before `id`. */
export function previousSeasonId(id: string): string {
  const [y, n] = id.split('-').map(Number);
  return n === 1 ? `${y - 1}-3` : `${y}-${n - 1}`;
}

// ---------- Sizes and money ----------

export function plotAreaM2(plot: Pick<Plot, 'size' | 'unit'>): number {
  return plot.unit === 'ha' ? plot.size * 10000 : plot.unit === 'are' ? plot.size * 100 : plot.size;
}

export function formatArea(plot: Pick<Plot, 'size' | 'unit'>): string {
  const unit = plot.unit === 'm2' ? 'm²' : plot.unit === 'are' ? 'are' : 'ha';
  return `${plot.size} ${unit}`;
}

/** 12500 -> "12,500 RWF" (no Intl, so it works the same on every phone) */
export function formatRwf(n: number): string {
  const sign = n < 0 ? '-' : '';
  return `${sign}${String(Math.round(Math.abs(n))).replace(/\B(?=(\d{3})+(?!\d))/g, ',')} RWF`;
}

export const formatKg = (n: number) => `${Math.round(n * 10) / 10} kg`;

// ---------- Changes ----------

export async function addPlot(input: Omit<Plot, 'id' | 'createdAt' | 'season'> & { season?: string }): Promise<Plot> {
  const plot: Plot = {
    ...input,
    name: input.name.trim() || input.crop,
    season: input.season ?? seasonOf(input.plantedOn),
    id: newId('plot'),
    createdAt: new Date().toISOString(),
  };
  await diaryStore.set((s) => ({ ...s, plots: [plot, ...s.plots] }));
  return plot;
}

export async function updatePlot(id: string, patch: Partial<Omit<Plot, 'id' | 'createdAt'>>): Promise<void> {
  await diaryStore.set((s) => ({
    ...s,
    plots: s.plots.map((p) =>
      p.id === id
        ? { ...p, ...patch, season: patch.season ?? (patch.plantedOn ? seasonOf(patch.plantedOn) : p.season) }
        : p
    ),
  }));
}

export async function deletePlot(id: string): Promise<void> {
  await diaryStore.set((s) => ({ plots: s.plots.filter((p) => p.id !== id), records: s.records.filter((r) => r.plotId !== id) }));
}

export async function addRecord(input: Omit<FarmRecord, 'id' | 'createdAt'>): Promise<FarmRecord> {
  const record: FarmRecord = { ...input, id: newId('rec'), createdAt: new Date().toISOString() };
  await diaryStore.set((s) => ({
    plots: input.kind === 'harvest' ? s.plots.map((p) => (p.id === input.plotId ? { ...p, harvested: true } : p)) : s.plots,
    records: [record, ...s.records],
  }));
  return record;
}

export async function deleteRecord(id: string): Promise<void> {
  await diaryStore.set((s) => ({ ...s, records: s.records.filter((r) => r.id !== id) }));
}

// ---------- Totals ----------

export interface Totals {
  spent: number;
  income: number;
  harvestKg: number;
  soldKg: number;
  profit: number;
  byCategory: Partial<Record<CostCategory, number>>;
}

export function totalsOf(records: FarmRecord[]): Totals {
  const t: Totals = { spent: 0, income: 0, harvestKg: 0, soldKg: 0, profit: 0, byCategory: {} };
  for (const r of records) {
    if (r.kind === 'cost') {
      t.spent += r.amount ?? 0;
      const c = r.category ?? 'other';
      t.byCategory[c] = (t.byCategory[c] ?? 0) + (r.amount ?? 0);
    } else if (r.kind === 'sale') {
      t.income += r.amount ?? 0;
      t.soldKg += r.quantityKg ?? 0;
    } else {
      t.harvestKg += r.quantityKg ?? 0;
    }
  }
  t.profit = t.income - t.spent;
  return t;
}

export const recordsOfPlot = (state: DiaryState, plotId: string) =>
  state.records.filter((r) => r.plotId === plotId).sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt));

export interface SeasonSummary {
  season: string;
  totals: Totals;
  plots: { plot: Plot; totals: Totals }[];
  crops: { crop: string; totals: Totals; areaM2: number }[];
}

export function seasonSummary(state: DiaryState, season: string): SeasonSummary {
  const plots = state.plots
    .filter((p) => p.season === season)
    .map((plot) => ({ plot, totals: totalsOf(state.records.filter((r) => r.plotId === plot.id)) }));
  const byCrop = new Map<string, { records: FarmRecord[]; areaM2: number }>();
  for (const { plot } of plots) {
    const entry = byCrop.get(plot.crop) ?? { records: [], areaM2: 0 };
    entry.records.push(...state.records.filter((r) => r.plotId === plot.id));
    entry.areaM2 += plotAreaM2(plot);
    byCrop.set(plot.crop, entry);
  }
  const ids = new Set(plots.map((p) => p.plot.id));
  return {
    season,
    totals: totalsOf(state.records.filter((r) => ids.has(r.plotId))),
    plots,
    crops: [...byCrop.entries()].map(([crop, v]) => ({ crop, totals: totalsOf(v.records), areaM2: v.areaM2 })),
  };
}

/** Seasons that have plots, newest first (always includes the current one). */
export function diarySeasons(state: DiaryState): string[] {
  const set = new Set([currentSeasonId(), ...state.plots.map((p) => p.season)]);
  return [...set].sort((a, b) => b.localeCompare(a));
}

// ---------- For the AI advisor ----------

/** A few lines about the farmer's plots, spending and harvests (current and previous season). */
export function diaryContextForAi(state: DiaryState): string {
  if (state.plots.length === 0) return '';
  const current = currentSeasonId();
  const seasons = [current, previousSeasonId(current), previousSeasonId(previousSeasonId(current))];
  const lines: string[] = [];
  for (const season of seasons) {
    const s = seasonSummary(state, season);
    if (s.plots.length === 0) continue;
    const plotText = s.plots
      .slice(0, 8)
      .map(({ plot, totals }) => {
        const bits = [`${plot.name} (${plot.crop}, ${formatArea(plot)}, planted ${plot.plantedOn}${plot.harvested ? ', harvested' : ''})`];
        if (totals.spent) {
          const cats = Object.entries(totals.byCategory)
            .map(([c, v]) => `${c} ${formatRwf(v ?? 0)}`)
            .join(', ');
          bits.push(`spent ${formatRwf(totals.spent)} [${cats}]`);
        }
        if (totals.harvestKg) bits.push(`harvested ${formatKg(totals.harvestKg)}`);
        if (totals.income) bits.push(`sold ${formatKg(totals.soldKg)} for ${formatRwf(totals.income)}`);
        return bits.join(': ');
      })
      .join('; ');
    lines.push(
      `${seasonLabel(season, 'en')}${season === current ? ' (now)' : ''}: ${plotText}. Season total: spent ${formatRwf(s.totals.spent)}, earned ${formatRwf(s.totals.income)}, profit ${formatRwf(s.totals.profit)}.`
    );
  }
  return lines.length ? `FARM DIARY (the farmer's own records): ${lines.join(' ')}` : '';
}

/** Finds the plot for a crop/name this season (newest first), or creates one. Used by the AI. */
export async function plotForCrop(crop: string, name?: string): Promise<Plot> {
  const state = await diaryStore.load();
  const q = (name || crop).trim().toLowerCase();
  const season = currentSeasonId();
  const recent = [...state.plots].sort((a, b) => b.season.localeCompare(a.season) || b.createdAt.localeCompare(a.createdAt));
  const hit =
    recent.find((p) => p.name.toLowerCase() === q) ??
    recent.find((p) => p.season === season && p.crop.toLowerCase() === crop.trim().toLowerCase()) ??
    recent.find((p) => p.crop.toLowerCase() === crop.trim().toLowerCase() && p.season >= previousSeasonId(season));
  if (hit) return hit;
  return addPlot({ name: name || crop, crop, size: 0, unit: 'are', plantedOn: addDaysISO(todayISO(), 0) });
}
