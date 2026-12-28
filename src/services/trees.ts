/**
 * Trees & Agroforestry engine for the MuhinziAlert APK.
 * Handles multi-year growth stage timelines, age calculations, weather/erosion alerts,
 * pruning/fertilizing windows, and intercropping guidance.
 */
import { AlertItem, LanguageCode, TreePlot, TreeSpecies, WeatherData } from '@/types/app';

const L = (lang: LanguageCode, en: string, rw: string, fr: string) =>
  lang === 'rw' ? rw : lang === 'fr' ? fr : en;

export interface TreeSpec {
  id: TreeSpecies;
  label: Record<LanguageCode, string>;
  yearsToFirstHarvest: number;
  spacing: string;
  intercrop: string;
}

export const TREE_SPECS: Record<TreeSpecies, TreeSpec> = {
  avocado: {
    id: 'avocado',
    label: { en: 'Avocado', rw: 'Avoka', fr: 'Avocatier' },
    yearsToFirstHarvest: 3,
    spacing: '7 × 7 m',
    intercrop: 'Beans, sweet potatoes, fodder grass',
  },
  mango: {
    id: 'mango',
    label: { en: 'Mango', rw: 'Umwembe', fr: 'Manguier' },
    yearsToFirstHarvest: 4,
    spacing: '8 × 8 m',
    intercrop: 'Groundnuts, beans, vegetables',
  },
  citrus: {
    id: 'citrus',
    label: { en: 'Citrus (Orange/Lemon)', rw: 'Amacunga / Indimu', fr: 'Agrumes' },
    yearsToFirstHarvest: 3,
    spacing: '5 × 5 m',
    intercrop: 'Beans, soybeans',
  },
  macadamia: {
    id: 'macadamia',
    label: { en: 'Macadamia', rw: 'Macadamia', fr: 'Macadamia' },
    yearsToFirstHarvest: 5,
    spacing: '8 × 8 m',
    intercrop: 'Coffee, beans',
  },
  tree_tomato: {
    id: 'tree_tomato',
    label: { en: 'Tree Tomato (Ibinyomoro)', rw: 'Ibinyomoro', fr: 'Tamarillo' },
    yearsToFirstHarvest: 1,
    spacing: '2 × 2 m',
    intercrop: 'Climbing beans, cabbage',
  },
  grevillea: {
    id: 'grevillea',
    label: { en: 'Grevillea (Timber/Shade)', rw: 'Gereveriya', fr: 'Grevillea' },
    yearsToFirstHarvest: 6,
    spacing: '4 × 4 m boundary',
    intercrop: 'Maize, beans, coffee',
  },
  eucalyptus: {
    id: 'eucalyptus',
    label: { en: 'Eucalyptus', rw: 'Inturusu', fr: 'Eucalyptus' },
    yearsToFirstHarvest: 5,
    spacing: '3 × 3 m',
    intercrop: 'Boundary windbreak only',
  },
  coffee: {
    id: 'coffee',
    label: { en: 'Coffee', rw: 'Ikawa', fr: 'Caféier' },
    yearsToFirstHarvest: 3,
    spacing: '2 × 2 m',
    intercrop: 'Shade trees (grevillea), beans',
  },
  banana: {
    id: 'banana',
    label: { en: 'Banana', rw: 'Insina / Ibitoki', fr: 'Bananier' },
    yearsToFirstHarvest: 1,
    spacing: '3 × 3 m',
    intercrop: 'Beans, taro',
  },
};

export function treeAgeYears(plantedDate: string): number {
  const planted = new Date(plantedDate).getTime();
  if (Number.isNaN(planted)) return 0;
  return Math.max(0, Math.round(((Date.now() - planted) / (365.25 * 86400000)) * 10) / 10);
}

export function getTreeStage(plot: TreePlot, lang: LanguageCode) {
  const spec = TREE_SPECS[plot.species];
  const age = treeAgeYears(plot.plantedDate);
  if (age < 0.5) return { key: 'nursery', label: L(lang, 'Nursery / Seedling', 'Ingemwe', 'Pépinière') };
  if (age < spec.yearsToFirstHarvest * 0.45) {
    return { key: 'establishment', label: L(lang, 'Establishment', 'Gufata ubutaka', 'Établissement') };
  }
  if (age < spec.yearsToFirstHarvest * 0.8) {
    return { key: 'pruning', label: L(lang, 'Formative Pruning', 'Gukata amashami', 'Taille de formation') };
  }
  if (age < spec.yearsToFirstHarvest) {
    return { key: 'flowering', label: L(lang, 'Flowering', 'Kurabya', 'Floraison') };
  }
  if (age < spec.yearsToFirstHarvest + 2) {
    return { key: 'fruiting', label: L(lang, 'Fruiting / Early Harvest', 'Gutanga imbuto', 'Fructification') };
  }
  return { key: 'mature', label: L(lang, 'Mature & Productive', 'Bikuze / Bitanga umusaruro', 'Mature') };
}

export function buildTreeAlerts(
  plots: TreePlot[],
  weather: WeatherData,
  district: string,
  lang: LanguageCode
): AlertItem[] {
  if (!plots.length) return [];
  const alerts: AlertItem[] = [];
  const now = new Date().toISOString();
  const hasYoung = plots.some((p) => treeAgeYears(p.plantedDate) < 1.5);
  const hasSlope = plots.some((p) => p.slopeRisk === 'high' || p.slopeRisk === 'medium');
  const heavyDay = weather.forecast.slice(0, 3).find((d) => d.rainMm >= 20 || d.condition === 'storm');

  if (heavyDay && (hasSlope || hasYoung)) {
    alerts.push({
      id: `tree-rain-${district}-${heavyDay.date}`,
      title: L(
        lang,
        `Stake young trees & check drainage (${heavyDay.rainMm}mm)`,
        `Shyigikira ibiti bito & siba imiringoti (${heavyDay.rainMm}mm)`,
        `Tuteurer les jeunes arbres & drainage (${heavyDay.rainMm}mm)`
      ),
      message: L(
        lang,
        'Reinforce stakes against wind and clear slope trenches to prevent root exposure and soil erosion.',
        'Fata ibiti bito neza bitagwa n’umuyaga kandi usibe imiringoti irwanya isuri.',
        'Renforcez les tuteurs et dégagez les rigoles contre l’érosion.'
      ),
      timeLabel: heavyDay.dayLabel,
      severity: 'warning',
      district,
      rainMm: heavyDay.rainMm,
      createdAt: now,
    });
  }

  const dryDays = weather.forecast.slice(0, 4).every((d) => d.rainChance < 25);
  if (dryDays && hasYoung) {
    alerts.push({
      id: `tree-dry-${district}-${weather.forecast[0]?.date ?? ''}`,
      title: L(
        lang,
        'Water & mulch young seedlings',
        'Uhira kandi ushyire isaso ku biti bito',
        'Arrosez et paillez les jeunes plants'
      ),
      message: L(
        lang,
        '4+ dry days expected: water young trees in the evening and keep mulch 10cm away from the trunk.',
        'Iminsi 4+ y’izuba: uhira ibiti bito nimugoroba, ushyire isaso kuri cm 10 uvuye ku giti.',
        '4+ jours secs : arrosez le soir et gardez le paillis à 10 cm du tronc.'
      ),
      timeLabel: L(lang, 'Dry spell', 'Izuba', 'Sécheresse'),
      severity: 'info',
      district,
      createdAt: now,
    });
  }
  return alerts;
}
