import { getCropDisplayName } from '@/constants/i18n';
import { computeFarmTelemetry } from '@/services/climateIntelligence';
import {
  FarmProfile,
  FarmTask,
  LanguageCode,
  TaskCategory,
  WeatherData,
} from '@/types/app';

// ---------- Dates (local calendar days, YYYY-MM-DD) ----------

const pad = (n: number) => String(n).padStart(2, '0');

export function toISODate(d: Date): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function parseISODate(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, (m ?? 1) - 1, d ?? 1);
}

export function todayISO(): string {
  return toISODate(new Date());
}

export function addDaysISO(iso: string, days: number): string {
  const d = parseISODate(iso);
  d.setDate(d.getDate() + days);
  return toISODate(d);
}

export function isValidISODate(iso: unknown): iso is string {
  return typeof iso === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(iso) && !isNaN(parseISODate(iso).getTime());
}

export function isValidTime(time: unknown): time is string {
  return typeof time === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(time);
}

/** When a reminder for this task should fire (task time, or the default morning hour). */
export function taskReminderDate(task: FarmTask, defaultHour = 7): Date {
  const d = parseISODate(task.date);
  if (task.time && isValidTime(task.time)) {
    const [h, m] = task.time.split(':').map(Number);
    d.setHours(h, m, 0, 0);
  } else {
    d.setHours(defaultHour, 0, 0, 0);
  }
  return d;
}

export function formatDayLabel(iso: string, lang: LanguageCode, opts?: { long?: boolean }): string {
  const locale = lang === 'fr' ? 'fr-FR' : 'en-US';
  const today = todayISO();
  if (iso === today) return lang === 'rw' ? 'Uyu munsi' : lang === 'fr' ? "Aujourd'hui" : 'Today';
  if (iso === addDaysISO(today, 1)) return lang === 'rw' ? 'Ejo' : lang === 'fr' ? 'Demain' : 'Tomorrow';
  return parseISODate(iso).toLocaleDateString(locale, {
    weekday: opts?.long ? 'long' : 'short',
    month: 'short',
    day: 'numeric',
  });
}

/** Tasks that need attention today: due today or overdue and not done. */
export function countDueTasks(tasks: FarmTask[], today = todayISO()): number {
  return tasks.filter((t) => !t.done && t.date <= today).length;
}

export function newTaskId(): string {
  return `task-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

export function sortTasks(tasks: FarmTask[]): FarmTask[] {
  return [...tasks].sort((a, b) =>
    a.date === b.date ? (a.time ?? '99').localeCompare(b.time ?? '99') : a.date.localeCompare(b.date)
  );
}

// ---------- Categories ----------

export const TASK_CATEGORIES: TaskCategory[] = [
  'planting',
  'fertilizer',
  'weeding',
  'spraying',
  'irrigation',
  'scouting',
  'harvest',
  'other',
];

const CATEGORY_LABELS: Record<LanguageCode, Record<TaskCategory, string>> = {
  en: {
    planting: 'Planting',
    fertilizer: 'Fertilizer',
    weeding: 'Weeding',
    spraying: 'Spraying',
    irrigation: 'Watering',
    scouting: 'Field check',
    harvest: 'Harvest',
    other: 'Other',
  },
  rw: {
    planting: 'Gutera',
    fertilizer: 'Ifumbire',
    weeding: 'Kubagara',
    spraying: 'Gutera umuti',
    irrigation: 'Kuhira',
    scouting: 'Gusura umurima',
    harvest: 'Gusarura',
    other: 'Ibindi',
  },
  fr: {
    planting: 'Semis',
    fertilizer: 'Engrais',
    weeding: 'Désherbage',
    spraying: 'Traitement',
    irrigation: 'Arrosage',
    scouting: 'Inspection',
    harvest: 'Récolte',
    other: 'Autre',
  },
};

export const CATEGORY_COLORS: Record<TaskCategory, string> = {
  planting: '#2E7D32',
  fertilizer: '#8D6E63',
  weeding: '#689F38',
  spraying: '#7B1FA2',
  irrigation: '#0277BD',
  scouting: '#E06C00',
  harvest: '#F5A623',
  other: '#607D8B',
};

export function categoryLabel(category: TaskCategory, lang: LanguageCode): string {
  return CATEGORY_LABELS[lang][category] ?? category;
}

export function isTaskCategory(value: unknown): value is TaskCategory {
  return typeof value === 'string' && (TASK_CATEGORIES as string[]).includes(value);
}

// ---------- Rule-based weekly plan (works offline, no AI key needed) ----------

type Draft = Omit<FarmTask, 'id' | 'done' | 'createdAt' | 'source'>;

const L = (lang: LanguageCode, en: string, rw: string, fr: string) =>
  lang === 'rw' ? rw : lang === 'fr' ? fr : en;

export function buildRuleBasedWeekPlan(profile: FarmProfile, weather: WeatherData): Draft[] {
  const lang = profile.language;
  const telemetry = computeFarmTelemetry(profile.district, weather, lang);
  const crop = profile.crops[0] ?? 'beans';
  const cropName = getCropDisplayName(crop, lang).toLowerCase();
  const days = weather.forecast.slice(0, 7);
  const today = todayISO();
  const drafts: Draft[] = [];
  const usedDates = new Set<string>();

  const pick = (pred: (d: (typeof days)[number], i: number) => boolean) =>
    days.find((d, i) => d.date >= today && !usedDates.has(d.date) && pred(d, i));

  // 1) Prepare drainage the day before the heaviest rain
  const heavy = days.find((d) => d.date > today && (d.rainMm >= 20 || d.condition === 'storm'));
  if (heavy) {
    const before = addDaysISO(heavy.date, -1);
    drafts.push({
      title: L(lang, 'Clear drainage channels before heavy rain', "Siba imiringoti mbere y'imvura nyinshi", 'Dégager les rigoles avant la forte pluie'),
      notes: L(lang, `${heavy.rainMm}mm expected on ${heavy.dayLabel}.`, `Hateganyijwe ${heavy.rainMm}mm ku ${heavy.dayLabel}.`, `${heavy.rainMm}mm prévus le ${heavy.dayLabel}.`),
      date: before < today ? today : before,
      time: '07:00',
      category: 'other',
      crop,
    });
    usedDates.add(before);
  }

  // 2) Plant on a good-moisture day when readiness is high
  if (telemetry.plantingScore >= 70) {
    const plantDay = pick((d) => d.rainChance >= 40 && d.rainMm < 20);
    if (plantDay) {
      drafts.push({
        title: L(lang, `Plant ${cropName}`, `Tera ${cropName}`, `Semer ${cropName}`),
        notes: L(lang, 'Soil moisture is good for germination.', "Ubuhehere bw'ubutaka ni bwiza.", 'Bonne humidité pour la germination.'),
        date: plantDay.date,
        time: '07:00',
        category: 'planting',
        crop,
      });
      usedDates.add(plantDay.date);
    }
  }

  // 3) Fertilize just before a gentle rain
  const gentle = pick((d) => d.rainMm >= 2 && d.rainMm < 15);
  if (gentle) {
    const date = addDaysISO(gentle.date, -1) < today ? gentle.date : addDaysISO(gentle.date, -1);
    drafts.push({
      title: L(lang, `Apply compost to ${cropName}`, `Shyira ifumbire kuri ${cropName}`, `Apporter du compost au ${cropName}`),
      notes: L(lang, 'Light rain will carry nutrients to the roots.', "Imvura nke izageza ifumbire ku mizi.", 'La pluie légère amènera les nutriments aux racines.'),
      date,
      time: '08:00',
      category: 'fertilizer',
      crop,
    });
    usedDates.add(date);
  }

  // 4) Weed on the driest day
  const dry = [...days]
    .filter((d) => d.date >= today && !usedDates.has(d.date))
    .sort((a, b) => a.rainChance - b.rainChance)[0];
  if (dry) {
    drafts.push({
      title: L(lang, `Weed the ${cropName} field`, `Bagara umurima wa ${cropName}`, `Désherber le champ de ${cropName}`),
      date: dry.date,
      time: '08:00',
      category: 'weeding',
      crop,
    });
    usedDates.add(dry.date);
  }

  // 5) Disease scouting after humid days
  if (telemetry.diseaseRiskTone !== 'good') {
    const scoutDay = pick((d, i) => i >= 1);
    if (scoutDay) {
      drafts.push({
        title: L(lang, 'Check leaves for blight and pests', "Genzura amababi ko nta ndwara n'ibyonnyi", 'Inspecter les feuilles (mildiou, ravageurs)'),
        notes: telemetry.diseaseRiskLabel,
        date: scoutDay.date,
        time: '07:30',
        category: 'scouting',
        crop,
      });
      usedDates.add(scoutDay.date);
    }
  }

  // 6) Water/mulch during a dry spell
  const dryStreak = days.slice(0, 3).every((d) => d.rainChance < 25);
  if (dryStreak && days[0]) {
    drafts.push({
      title: L(lang, 'Mulch and water young plants', 'Shyira isaso kandi wuhire ingemwe', 'Pailler et arroser les jeunes plants'),
      date: days[0].date < today ? today : days[0].date,
      time: '17:00',
      category: 'irrigation',
      crop,
    });
  }

  return drafts;
}

/** Drop drafts that duplicate an open task on the same day and category. */
export function dedupeDrafts<T extends { date: string; category: TaskCategory }>(
  drafts: T[],
  existing: FarmTask[]
): T[] {
  return drafts.filter(
    (d) => !existing.some((t) => !t.done && t.date === d.date && t.category === d.category)
  );
}
