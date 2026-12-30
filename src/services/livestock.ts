/**
 * Animal Farming (Livestock / Aborozi) engine for the MuhinziAlert APK.
 * Covers herd profiles, vaccination/deworming/breeding calendars, weather-adjusted
 * feed & water rations, profit calculations, medication withdrawal safety checks,
 * livestock weather alerts, outbreak checklists, and AI Vet First-Aid disclaimers.
 */
import { AlertItem, FarmTask, LanguageCode, LivestockProfile, LivestockSpecies, WeatherData } from '@/types/app';

const L = (lang: LanguageCode, en: string, rw: string, fr: string) =>
  lang === 'rw' ? rw : lang === 'fr' ? fr : en;

export interface SpeciesSpec {
  id: LivestockSpecies;
  label: Record<LanguageCode, string>;
  fodderKgPerHead: number;
  concentrateKgPerHead: number;
  waterLitersPerHead: number;
  dewormIntervalDays: number;
  vaccineIntervalDays: number;
  gestationDays: number;
}

export const LIVESTOCK_SPECS: Record<LivestockSpecies, SpeciesSpec> = {
  cattle: {
    id: 'cattle',
    label: { en: 'Cattle (Cows)', rw: 'Inka', fr: 'Bovins (Vaches)' },
    fodderKgPerHead: 35,
    concentrateKgPerHead: 3,
    waterLitersPerHead: 45,
    dewormIntervalDays: 90,
    vaccineIntervalDays: 180,
    gestationDays: 283,
  },
  goats: {
    id: 'goats',
    label: { en: 'Goats', rw: 'Ihene', fr: 'Chèvres' },
    fodderKgPerHead: 4,
    concentrateKgPerHead: 0.4,
    waterLitersPerHead: 5,
    dewormIntervalDays: 90,
    vaccineIntervalDays: 180,
    gestationDays: 150,
  },
  sheep: {
    id: 'sheep',
    label: { en: 'Sheep', rw: 'Intama', fr: 'Moutons' },
    fodderKgPerHead: 4,
    concentrateKgPerHead: 0.35,
    waterLitersPerHead: 5,
    dewormIntervalDays: 90,
    vaccineIntervalDays: 180,
    gestationDays: 152,
  },
  pigs: {
    id: 'pigs',
    label: { en: 'Pigs', rw: 'Ingurube', fr: 'Porcs' },
    fodderKgPerHead: 3,
    concentrateKgPerHead: 2.2,
    waterLitersPerHead: 12,
    dewormIntervalDays: 90,
    vaccineIntervalDays: 180,
    gestationDays: 114,
  },
  poultry: {
    id: 'poultry',
    label: { en: 'Poultry (Chickens)', rw: 'Inkoko', fr: 'Volailles (Poulets)' },
    fodderKgPerHead: 0.05,
    concentrateKgPerHead: 0.12,
    waterLitersPerHead: 0.3,
    dewormIntervalDays: 60,
    vaccineIntervalDays: 90,
    gestationDays: 21,
  },
  rabbits: {
    id: 'rabbits',
    label: { en: 'Rabbits', rw: 'Inkwavu', fr: 'Lapins' },
    fodderKgPerHead: 0.5,
    concentrateKgPerHead: 0.1,
    waterLitersPerHead: 0.4,
    dewormIntervalDays: 90,
    vaccineIntervalDays: 180,
    gestationDays: 31,
  },
};

export const AI_VET_DISCLAIMER: Record<LanguageCode, string> = {
  en: 'Preliminary first-aid guidance only — never replaces a licensed veterinarian. Do not give restricted antibiotics or dosages without a vet. Contact your Sector Veterinary Officer urgently for severe signs.',
  rw: 'Izi ni inama z’ubutabazi bw’ibanze gusa — ntizisimbura muganga w’amatungo (veterineri). Ntugahe amatungo imiti ikomeye utabiherewe uburenganzira na veterineri. Hamagara veterineri w’umurenge igihe ibimenyetso bikomeye.',
  fr: 'Conseils préliminaires de premiers secours uniquement — ne remplace jamais un vétérinaire agréé. N’administrez aucun médicament restreint sans avis vétérinaire. Contactez d’urgence le vétérinaire de secteur.',
};

export function calculateDailyRation(profile: LivestockProfile, weather?: WeatherData) {
  const spec = LIVESTOCK_SPECS[profile.species];
  const count = Math.max(0, profile.headcount || 0);
  const drySpell =
    weather && weather.forecast.length > 0 && weather.forecast.slice(0, 4).every((d) => d.rainChance < 25);
  const hotDay = weather && weather.temperature >= 26;
  const waterMultiplier = drySpell || hotDay ? 1.2 : 1;

  return {
    fodderKg: Math.round(spec.fodderKgPerHead * count * 10) / 10,
    concentrateKg: Math.round(spec.concentrateKgPerHead * count * 10) / 10,
    waterLiters: Math.round(spec.waterLitersPerHead * count * waterMultiplier * 10) / 10,
    waterBoosted: Boolean(drySpell || hotDay),
  };
}

export function buildLivestockAlerts(
  profiles: LivestockProfile[],
  weather: WeatherData,
  district: string,
  lang: LanguageCode
): AlertItem[] {
  if (!profiles.length) return [];
  const alerts: AlertItem[] = [];
  const now = new Date().toISOString();
  const heavyDay = weather.forecast.slice(0, 3).find((d) => d.rainMm >= 20 || d.condition === 'storm');
  if (heavyDay) {
    alerts.push({
      id: `livestock-rain-${district}-${heavyDay.date}`,
      title: L(
        lang,
        `Shelter herds before heavy rain (${heavyDay.rainMm}mm)`,
        `Rinda amatungo imvura nyinshi (${heavyDay.rainMm}mm)`,
        `Abritez le bétail avant la forte pluie (${heavyDay.rainMm}mm)`
      ),
      message: L(
        lang,
        'Keep young animals and chicks warm on dry bedding, secure dry feed storage, and clear barn runoff.',
        'Rinda amatungo mato n’imishwi ubukonje n’ubushuhe, ubike ubwatsi ahantu humutse.',
        'Gardez jeunes animaux et poussins au sec et sécurisez le stock de fourrage.'
      ),
      timeLabel: heavyDay.dayLabel,
      severity: 'warning',
      district,
      rainMm: heavyDay.rainMm,
      createdAt: now,
    });
  }
  const drySpell = weather.forecast.length > 0 && weather.forecast.slice(0, 4).every((d) => d.rainChance < 25);
  if (drySpell) {
    alerts.push({
      id: `livestock-dry-${district}-${weather.forecast[0]?.date ?? ''}`,
      title: L(
        lang,
        'Extra drinking water & hay reminder',
        'Ibutsa ry’amazi meza n’ubwatsi',
        'Rappel eau potable et foin'
      ),
      message: L(
        lang,
        'Dry spell ahead: increase clean water supply by 20% and prepare hay/silage reserves.',
        'Izuba riraje: ongera amazi meza yo kunywa ho 20% kandi utegure ubwatsi bwo kubika.',
        'Période sèche : augmentez l’eau propre de 20 % et préparez des réserves de foin.'
      ),
      timeLabel: L(lang, 'Dry spell', 'Izuba', 'Sécheresse'),
      severity: 'info',
      district,
      createdAt: now,
    });
  }
  return alerts;
}

export function buildLivestockCalendarTasks(
  profile: LivestockProfile,
  lang: LanguageCode
): FarmTask[] {
  const spec = LIVESTOCK_SPECS[profile.species];
  const label = spec.label[lang];
  const addDays = (days: number) => {
    const d = new Date();
    d.setDate(d.getDate() + days);
    return d.toISOString().split('T')[0];
  };
  const now = new Date().toISOString();
  return [
    {
      id: `lv-clean-${profile.id}`,
      title: L(lang, `Clean & disinfect ${label} shelter`, `Sukura ikiraro cya ${label}`, `Nettoyer l’abri (${label})`),
      date: addDays(2),
      category: 'scouting',
      done: false,
      source: 'ai',
      createdAt: now,
    },
    {
      id: `lv-deworm-${profile.id}`,
      title: L(lang, `Deworming check (${label})`, `Igenzura ry’inzoka (${label})`, `Contrôle vermifuge (${label})`),
      date: addDays(7),
      category: 'spraying',
      done: false,
      source: 'ai',
      createdAt: now,
    },
    {
      id: `lv-vax-${profile.id}`,
      title: L(lang, `Core vaccination review with sector vet (${label})`, `Inkingo za ${label} na veterineri`, `Vaccination ${label} (vétérinaire)`),
      date: addDays(14),
      category: 'other',
      done: false,
      source: 'ai',
      createdAt: now,
    },
  ];
}

export function isWithdrawalActive(withdrawalUntil?: string): boolean {
  if (!withdrawalUntil) return false;
  return withdrawalUntil >= new Date().toISOString().split('T')[0];
}
