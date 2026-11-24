import AsyncStorage from '@react-native-async-storage/async-storage';

import { t } from '@/constants/i18n';
import { getDistrictCoordinates } from '@/services/rwandaLocations';
import { AlertItem, DailyForecast, LanguageCode, WeatherData } from '@/types/app';

const WEATHER_CACHE_KEY = 'muhinzi_weather_cache_v1';

function mapWeatherCode(code: number): {
  condition: DailyForecast['condition'];
  labelKey: 'thunderstorm' | 'rainShowers' | 'lightRain' | 'partlyCloudy' | 'sunny';
} {
  if (code >= 95) {
    return { condition: 'storm', labelKey: 'thunderstorm' };
  }
  if (code >= 61 || (code >= 80 && code <= 82)) {
    return { condition: 'rain', labelKey: 'rainShowers' };
  }
  if (code >= 51 && code <= 57) {
    return { condition: 'drizzle', labelKey: 'lightRain' };
  }
  if (code >= 1 && code <= 48) {
    return { condition: 'partly_cloudy', labelKey: 'partlyCloudy' };
  }
  return { condition: 'sunny', labelKey: 'sunny' };
}

function getDayShortLabel(dateStr: string, index: number, lang: LanguageCode): string {
  if (index === 0) {
    return t(lang).today;
  }
  const d = new Date(`${dateStr}T12:00:00`);
  const days: Record<LanguageCode, string[]> = {
    en: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
    rw: ['Cyu', 'Mbe', 'Kab', 'Gat', 'Kan', 'Gtn', 'Gtd'],
    fr: ['Dim', 'Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam'],
  };
  return days[lang][d.getDay()] ?? 'Day';
}

function formatDateBadge(lang: LanguageCode): string {
  const now = new Date();
  const locale = lang === 'fr' ? 'fr-FR' : 'en-US';
  return now.toLocaleDateString(locale, { weekday: 'short', month: 'short', day: 'numeric' });
}

function formatTimeNow(): string {
  const now = new Date();
  return now.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
}

export function getFallbackWeather(
  district: string,
  sector: string,
  lang: LanguageCode
): WeatherData {
  const dict = t(lang);
  const now = new Date();
  const sampleRain = [75, 80, 65, 40, 15, 30, 60];
  const sampleMm = [18, 22, 14, 6, 2, 5, 12];
  const sampleCodes = [80, 80, 53, 2, 0, 2, 61];

  const forecast: DailyForecast[] = sampleRain.map((rainChance, idx) => {
    const date = new Date(now);
    date.setDate(now.getDate() + idx);
    const iso = date.toISOString().split('T')[0];
    const mapped = mapWeatherCode(sampleCodes[idx]);
    return {
      date: iso,
      dayLabel: getDayShortLabel(iso, idx, lang),
      rainChance,
      rainMm: sampleMm[idx],
      tempMax: 22 + (idx % 3),
      tempMin: 14,
      weatherCode: sampleCodes[idx],
      condition: mapped.condition,
    };
  });

  return {
    district,
    sector,
    dateLabel: formatDateBadge(lang),
    temperature: 22,
    rainChance: 75,
    rainMm: 18,
    conditionLabel: dict.rainShowers,
    condition: 'rain',
    steadyRainDays: 4,
    forecast,
    lastUpdated: `Today, ${formatTimeNow()}`,
    isLive: false,
  };
}

export async function fetchWeatherForDistrict(
  district: string,
  sector: string,
  lang: LanguageCode
): Promise<WeatherData> {
  const dict = t(lang);
  const { lat, lon } = getDistrictCoordinates(district);

  try {
    const url =
      `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}` +
      `&current=temperature_2m,weather_code` +
      `&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum,precipitation_probability_max` +
      `&timezone=Africa%2FKigali&forecast_days=7`;

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 7000);
    const res = await fetch(url, { signal: controller.signal });
    clearTimeout(timer);

    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }

    const json = await res.json();
    const daily = json.daily;
    const currentTemp = Math.round(json.current?.temperature_2m ?? 22);
    const currentCode = Number(json.current?.weather_code ?? daily?.weather_code?.[0] ?? 80);
    const currentMapped = mapWeatherCode(currentCode);

    const forecast: DailyForecast[] = (daily.time as string[]).map((dateStr: string, idx: number) => {
      const code = Number(daily.weather_code[idx] ?? 2);
      const mapped = mapWeatherCode(code);
      return {
        date: dateStr,
        dayLabel: getDayShortLabel(dateStr, idx, lang),
        rainChance: Math.round(Number(daily.precipitation_probability_max[idx] ?? 0)),
        rainMm: Math.round(Number(daily.precipitation_sum[idx] ?? 0)),
        tempMax: Math.round(Number(daily.temperature_2m_max[idx] ?? 23)),
        tempMin: Math.round(Number(daily.temperature_2m_min[idx] ?? 14)),
        weatherCode: code,
        condition: mapped.condition,
      };
    });

    const todayForecast = forecast[0];
    const steadyRainDays = forecast.filter((d) => d.rainChance >= 40).length;

    const weather: WeatherData = {
      district,
      sector,
      dateLabel: formatDateBadge(lang),
      temperature: currentTemp,
      rainChance: todayForecast?.rainChance ?? 65,
      rainMm: Math.max(todayForecast?.rainMm ?? 0, todayForecast?.rainChance >= 60 ? 12 : 2),
      conditionLabel: dict[currentMapped.labelKey],
      condition: currentMapped.condition,
      steadyRainDays: Math.max(1, steadyRainDays),
      forecast,
      lastUpdated: `${dict.today}, ${formatTimeNow()}`,
      isLive: true,
    };

    await AsyncStorage.setItem(`${WEATHER_CACHE_KEY}_${district}`, JSON.stringify(weather));
    return weather;
  } catch {
    try {
      const cached = await AsyncStorage.getItem(`${WEATHER_CACHE_KEY}_${district}`);
      if (cached) {
        return JSON.parse(cached) as WeatherData;
      }
    } catch {
      // ignore cache errors
    }
    return getFallbackWeather(district, sector, lang);
  }
}

export function buildLocalWeatherAlerts(
  weather: WeatherData,
  lang: LanguageCode
): AlertItem[] {
  const { district, sector, rainMm } = weather;
  const stormMm = Math.max(rainMm + 12, 25);

  if (lang === 'rw') {
    return [
      {
        id: `storm-${district}`,
        title: 'Umuburo w’Imvura Nyinshi',
        message: `Umuyaga mwinshi n’imvura ya ${stormMm}mm biteganyijwe nijoro muri ${district}. Rinda ingemwe zikiri nto.`,
        timeLabel: 'Uyu munsi, 7:30 AM',
        severity: 'danger',
        district,
        rainMm: stormMm,
        createdAt: new Date().toISOString(),
      },
      {
        id: `steady-${district}`,
        title: 'Amakuru y’Imvura Iringaniye',
        message: `Ubuhehere bw’ubutaka ni bwiza cyane ku gutera ibishyimbo bishisha muri ${sector} no mu nkengero.`,
        timeLabel: 'Ejo hashize',
        severity: 'info',
        district,
        createdAt: new Date(Date.now() - 86400000).toISOString(),
      },
      {
        id: `maize-${district}`,
        title: 'Tegereza Gutera Ibigori',
        message: `Tegereza iminsi 2 ahantu hahanamye kugeza amazi y’isuri akamye neza.`,
        timeLabel: 'Iminsi 3 ishize',
        severity: 'warning',
        district,
        createdAt: new Date(Date.now() - 3 * 86400000).toISOString(),
      },
    ];
  }

  if (lang === 'fr') {
    return [
      {
        id: `storm-${district}`,
        title: 'Alerte Orage Violent',
        message: `Vents forts et ${stormMm}mm de pluie prévus ce soir à ${district}. Protégez les jeunes pousses.`,
        timeLabel: "Aujourd'hui, 7:30",
        severity: 'danger',
        district,
        rainMm: stormMm,
        createdAt: new Date().toISOString(),
      },
      {
        id: `steady-${district}`,
        title: 'Pluies Régulières',
        message: `Bonne humidité du sol pour planter les haricots grimpants à ${sector} et alentours.`,
        timeLabel: 'Hier',
        severity: 'info',
        district,
        createdAt: new Date(Date.now() - 86400000).toISOString(),
      },
      {
        id: `maize-${district}`,
        title: 'Attendre pour le Maïs',
        message: `Attendez 2 jours sur les pentes raides jusqu’au drainage complet du ruissellement.`,
        timeLabel: 'Il y a 3 jours',
        severity: 'warning',
        district,
        createdAt: new Date(Date.now() - 3 * 86400000).toISOString(),
      },
    ];
  }

  return [
    {
      id: `storm-${district}`,
      title: 'Heavy Storm Warning',
      message: `Strong winds and ${stormMm}mm rain expected tonight in ${district}. Secure young seedlings.`,
      timeLabel: 'Today, 7:30 AM',
      severity: 'danger',
      district,
      rainMm: stormMm,
      createdAt: new Date().toISOString(),
    },
    {
      id: `steady-${district}`,
      title: 'Steady Rain Update',
      message: `Good soil moisture for planting climbing beans across ${sector} and neighboring sectors.`,
      timeLabel: 'Yesterday',
      severity: 'info',
      district,
      createdAt: new Date(Date.now() - 86400000).toISOString(),
    },
    {
      id: `maize-${district}`,
      title: 'Wait to Plant Maize',
      message: `Wait 2 days on steep slopes until excess runoff drains.`,
      timeLabel: 'Nov 20',
      severity: 'warning',
      district,
      createdAt: new Date(Date.now() - 3 * 86400000).toISOString(),
    },
  ];
}
