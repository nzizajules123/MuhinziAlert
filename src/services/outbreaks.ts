/**
 * Disease alerts for neighbours: the backend groups recent plant-doctor scans in the farmer's
 * district by problem and returns counts only. The last answer is kept for offline use.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';

import { backendJson } from '@/services/backend';
import { farmerIdOf } from '@/services/firebase';
import { AlertItem, FarmProfile, LanguageCode } from '@/types/app';

export interface OutbreakItem {
  key: string;
  domain?: 'crop' | 'livestock' | 'tree';
  /** Problem name as farmers' AI checks wrote it, by language */
  names: Record<string, string>;
  plants: string[];
  kind: string;
  reports: number;
  /** Other farmers in the district who reported it (not you) */
  neighbours: number;
  /** Other farmers in your sector */
  inSector: number;
  /** Your own reports */
  mine: number;
  severity: 'low' | 'medium' | 'high';
  lastReportedAt: string;
  /** "Do now" + prevention steps, by language */
  prevention: Record<string, string[]>;
  alert: boolean;
}

export interface OutbreakReport {
  district: string;
  sector: string;
  domain?: string;
  weeks: string[];
  generatedAt: string;
  items: OutbreakItem[];
}

const CACHE_KEY = 'muhinzi_outbreaks_v1';

const L = (lang: LanguageCode, en: string, rw: string, fr: string) => (lang === 'rw' ? rw : lang === 'fr' ? fr : en);

/** Latest reports for the farmer's district (from the server, or the saved copy when offline). */
export async function fetchOutbreaks(
  profile: FarmProfile,
  domain: 'all' | 'crop' | 'livestock' | 'tree' = 'all'
): Promise<{ report: OutbreakReport | null; fromCache: boolean }> {
  const q = new URLSearchParams({
    district: profile.district,
    sector: profile.sector,
    farmer: farmerIdOf(profile),
    domain,
  }).toString();
  const report = await backendJson<OutbreakReport>(`/outbreaks?${q}`, undefined, 12000);
  if (report && Array.isArray(report.items)) {
    AsyncStorage.setItem(CACHE_KEY, JSON.stringify(report)).catch(() => undefined);
    return { report, fromCache: false };
  }
  try {
    const raw = await AsyncStorage.getItem(CACHE_KEY);
    const cached = raw ? (JSON.parse(raw) as OutbreakReport) : null;
    return { report: cached && cached.district === profile.district ? cached : null, fromCache: true };
  } catch {
    return { report: null, fromCache: true };
  }
}

function titleCase(s: string) {
  return s.replace(/\b\p{L}/gu, (c) => c.toUpperCase());
}

export function outbreakName(item: OutbreakItem, lang: LanguageCode): string {
  return item.names[lang] || item.names.en || Object.values(item.names)[0] || titleCase(item.key);
}

export function outbreakAdvice(item: OutbreakItem, lang: LanguageCode): string[] {
  return item.prevention[lang] || item.prevention.en || Object.values(item.prevention)[0] || [];
}

/** Alerts for the Alerts tab and phone notifications (one per problem per week). */
export function outbreakAlerts(report: OutbreakReport | null, lang: LanguageCode): AlertItem[] {
  if (!report) return [];
  return report.items
    .filter((o) => o.alert)
    .map((o) => {
      const name = outbreakName(o, lang);
      const plants = o.plants.slice(0, 2).join(', ');
      const n = o.neighbours;
      const sectorPart =
        o.inSector > 0
          ? L(lang, ` (${o.inSector} in your sector)`, ` (${o.inSector} mu murenge wawe)`, ` (${o.inSector} dans votre secteur)`)
          : '';
      return {
        id: `outbreak-${report.district}-${o.key}-${report.weeks[0] ?? ''}`,
        title: L(lang, `${name} reported near you`, `${name} yagaragaye hafi yawe`, `${name} signalé près de chez vous`),
        message: L(
          lang,
          `${n} farmer${n === 1 ? '' : 's'} in ${report.district}${sectorPart} found ${name}${plants ? ` on ${plants}` : ''} in the last 3 weeks. Check your crops and see how to protect them.`,
          `Abahinzi ${n} bo muri ${report.district}${sectorPart} babonye ${name}${plants ? ` kuri ${plants}` : ''} mu byumweru 3 bishize. Suzuma ibihingwa byawe urebe uko wabirinda.`,
          `${n} agriculteur${n === 1 ? '' : 's'} de ${report.district}${sectorPart} ont trouvé ${name}${plants ? ` sur ${plants}` : ''} ces 3 dernières semaines. Vérifiez vos cultures et voyez comment les protéger.`
        ),
        timeLabel: L(lang, 'Neighbours', 'Abaturanyi', 'Voisins'),
        severity: o.severity === 'high' && n >= 3 ? 'danger' : 'warning',
        district: report.district,
        createdAt: o.lastReportedAt,
        link: '/outbreaks',
      } satisfies AlertItem;
    });
}
