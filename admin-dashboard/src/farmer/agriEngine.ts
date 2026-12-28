import { getDistrictCoordinates } from './rwandaData'
import type {
  AlertItem,
  AreaUnit,
  ClimateZoneProfile,
  CropId,
  DailyForecast,
  FarmClimateTelemetry,
  FarmTask,
  LanguageCode,
  PresetCropId,
  WeatherData,
} from './types'

const L = (lang: LanguageCode, en: string, rw: string, fr: string) =>
  lang === 'rw' ? rw : lang === 'fr' ? fr : en

export const todayISO = () => {
  const d = new Date()
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

export const addDaysISO = (days: number) => {
  const d = new Date()
  d.setDate(d.getDate() + days)
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

export const formatDayLabel = (iso: string, lang: LanguageCode) => {
  if (iso === todayISO()) return L(lang, 'Today', 'Uyu munsi', "Aujourd'hui")
  if (iso === addDaysISO(1)) return L(lang, 'Tomorrow', 'Ejo', 'Demain')
  const d = new Date(`${iso}T12:00:00`)
  const locale = lang === 'fr' ? 'fr-FR' : 'en-US'
  return d.toLocaleDateString(locale, { weekday: 'short', month: 'short', day: 'numeric' })
}

// ---------------- Live Open-Meteo weather ----------------

const WEATHER_CACHE_KEY = 'muhinzi_web_weather_v1'

function mapWeatherCode(code: number): { condition: DailyForecast['condition']; label: Record<LanguageCode, string> } {
  if (code >= 95) {
    return { condition: 'storm', label: { en: 'Thunderstorm', rw: 'Inkuba n’imvura', fr: 'Orage' } }
  }
  if (code >= 61 || (code >= 80 && code <= 82)) {
    return { condition: 'rain', label: { en: 'Rain showers', rw: 'Imvura', fr: 'Averses' } }
  }
  if (code >= 51 && code <= 57) {
    return { condition: 'drizzle', label: { en: 'Light rain', rw: 'Imvura yoroheje', fr: 'Bruine' } }
  }
  if (code >= 1 && code <= 48) {
    return { condition: 'partly_cloudy', label: { en: 'Partly cloudy', rw: 'Ibicu bike', fr: 'Partiellement nuageux' } }
  }
  return { condition: 'sunny', label: { en: 'Sunny', rw: 'Izuba', fr: 'Ensoleillé' } }
}

function getDayShortLabel(dateStr: string, index: number, lang: LanguageCode): string {
  if (index === 0) return L(lang, 'Today', 'Uyu', 'Auj')
  const d = new Date(`${dateStr}T12:00:00`)
  const days: Record<LanguageCode, string[]> = {
    en: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
    rw: ['Cyu', 'Mbe', 'Kab', 'Gat', 'Kan', 'Gtn', 'Gtd'],
    fr: ['Dim', 'Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam'],
  }
  return days[lang][d.getDay()] ?? 'Day'
}

function formatDateBadge(lang: LanguageCode): string {
  const locale = lang === 'fr' ? 'fr-FR' : 'en-US'
  return new Date().toLocaleDateString(locale, { weekday: 'short', month: 'short', day: 'numeric' })
}

function formatTimeNow(): string {
  return new Date().toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })
}

export function getFallbackWeather(district: string, sector: string, lang: LanguageCode): WeatherData {
  const sampleRain = [75, 80, 65, 40, 15, 30, 60]
  const sampleMm = [18, 22, 14, 6, 2, 5, 12]
  const sampleCodes = [80, 80, 53, 2, 0, 2, 61]
  const forecast: DailyForecast[] = sampleRain.map((rainChance, idx) => {
    const iso = addDaysISO(idx)
    const mapped = mapWeatherCode(sampleCodes[idx])
    return {
      date: iso,
      dayLabel: getDayShortLabel(iso, idx, lang),
      rainChance,
      rainMm: sampleMm[idx],
      tempMax: 22 + (idx % 3),
      tempMin: 14,
      weatherCode: sampleCodes[idx],
      condition: mapped.condition,
    }
  })

  return {
    district,
    sector,
    dateLabel: formatDateBadge(lang),
    temperature: 22,
    rainChance: 75,
    rainMm: 18,
    conditionLabel: L(lang, 'Rain showers', 'Imvura', 'Averses'),
    condition: 'rain',
    steadyRainDays: 4,
    forecast,
    lastUpdated: `${L(lang, 'Cached', 'Yabitswe', 'En cache')}, ${formatTimeNow()}`,
    isLive: false,
  }
}

export async function fetchWeatherForDistrict(
  district: string,
  sector: string,
  lang: LanguageCode,
): Promise<WeatherData> {
  const { lat, lon } = getDistrictCoordinates(district)
  try {
    const url =
      `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}` +
      `&current=temperature_2m,weather_code` +
      `&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum,precipitation_probability_max` +
      `&timezone=Africa%2FKigali&forecast_days=7`

    const controller = new AbortController()
    const timer = window.setTimeout(() => controller.abort(), 7000)
    const res = await fetch(url, { signal: controller.signal })
    window.clearTimeout(timer)
    if (!res.ok) throw new Error(`HTTP ${res.status}`)

    const json = (await res.json()) as {
      current?: { temperature_2m?: number; weather_code?: number }
      daily: {
        time: string[]
        weather_code: number[]
        temperature_2m_max: number[]
        temperature_2m_min: number[]
        precipitation_sum: number[]
        precipitation_probability_max: number[]
      }
    }
    const daily = json.daily
    const currentTemp = Math.round(json.current?.temperature_2m ?? 22)
    const currentCode = Number(json.current?.weather_code ?? daily.weather_code[0] ?? 80)
    const currentMapped = mapWeatherCode(currentCode)

    const forecast: DailyForecast[] = daily.time.map((dateStr, idx) => {
      const code = Number(daily.weather_code[idx] ?? 2)
      const mapped = mapWeatherCode(code)
      return {
        date: dateStr,
        dayLabel: getDayShortLabel(dateStr, idx, lang),
        rainChance: Math.round(Number(daily.precipitation_probability_max[idx] ?? 0)),
        rainMm: Math.round(Number(daily.precipitation_sum[idx] ?? 0)),
        tempMax: Math.round(Number(daily.temperature_2m_max[idx] ?? 23)),
        tempMin: Math.round(Number(daily.temperature_2m_min[idx] ?? 14)),
        weatherCode: code,
        condition: mapped.condition,
      }
    })

    const todayForecast = forecast[0]
    const steadyRainDays = forecast.filter((d) => d.rainChance >= 40).length
    const weather: WeatherData = {
      district,
      sector,
      dateLabel: formatDateBadge(lang),
      temperature: currentTemp,
      rainChance: todayForecast?.rainChance ?? 0,
      rainMm: todayForecast?.rainMm ?? 0,
      conditionLabel: currentMapped.label[lang],
      condition: currentMapped.condition,
      steadyRainDays,
      forecast,
      lastUpdated: `${L(lang, 'Today', 'Uyu munsi', "Aujourd'hui")}, ${formatTimeNow()}`,
      isLive: true,
    }
    try {
      localStorage.setItem(`${WEATHER_CACHE_KEY}_${district}`, JSON.stringify(weather))
    } catch {
      // ignore storage quota
    }
    return weather
  } catch {
    try {
      const cached = localStorage.getItem(`${WEATHER_CACHE_KEY}_${district}`)
      if (cached) return { ...(JSON.parse(cached) as WeatherData), isLive: false }
    } catch {
      // ignore parse errors
    }
    return getFallbackWeather(district, sector, lang)
  }
}

// ---------------- Rwanda climate intelligence ----------------

const ZONES: Record<ClimateZoneProfile['id'], ClimateZoneProfile> = {
  virunga: {
    id: 'virunga',
    name: { en: 'Virunga Volcanic Highlands', rw: 'Imisozi y’Ibirunga', fr: 'Hauts Plateaux Volcaniques' },
    altitude: '1,800 – 2,500m',
    soilType: { en: 'Rich volcanic loam', rw: 'Ubutaka bw’ibirunga burumbuka', fr: 'Limon volcanique fertile' },
    climateSummary: {
      en: 'Cool highland climate with frequent gentle rains; ideal for Irish potatoes, climbing beans & maize.',
      rw: 'Ikirere gikonje n’imvura nyinshi yoroheje; bibereye ibirayi, ibishyimbo bishisha n’ibigori.',
      fr: 'Climat frais d’altitude avec pluies fréquentes ; idéal pour pommes de terre, haricots et maïs.',
    },
    idealCrops: ['Irish Potatoes', 'Climbing Beans', 'Maize', 'Pyrethrum', 'Cabbage'],
  },
  congo_nile: {
    id: 'congo_nile',
    name: { en: 'Congo-Nile Crest Highlands', rw: 'Isunzu rya Kongo-Nili', fr: 'Crête Congo-Nil' },
    altitude: '1,900 – 2,400m',
    soilType: { en: 'Highland acidic clay-loam (terraced)', rw: 'Ubutaka bw’imisozi miremire (amaterasi)', fr: 'Sol argilo-limoneux acide en terrasses' },
    climateSummary: {
      en: 'Cool, humid slopes with high runoff risk; prioritize erosion trenches, lime/compost & blight monitoring.',
      rw: 'Imisozi ikonje kandi itose; siba imiringoti irwanya isuri kandi urinde mubabaro.',
      fr: 'Pentes fraîches et humides ; priorisez le drainage anti-érosion et le compost.',
    },
    idealCrops: ['Tea', 'Irish Potatoes', 'Wheat', 'Climbing Beans', 'Peas'],
  },
  central_plateau: {
    id: 'central_plateau',
    name: { en: 'Central Plateau Sub-Humid', rw: 'Ubutumburuke bwo Hagati', fr: 'Plateau Central Sub-Humide' },
    altitude: '1,400 – 1,800m',
    soilType: { en: 'Moderately fertile sandy-clay loam', rw: 'Ubutaka buvanze bw’ibumba n’umucanga', fr: 'Sol sablo-argileux fertile' },
    climateSummary: {
      en: 'Balanced warm days and cool nights; well suited for intercropping beans, maize, coffee & bananas.',
      rw: 'Ubushyuhe buri mu rugero; bibereye kuvanga ibishyimbo, ibigori, ikawa n’ibitoki.',
      fr: 'Températures équilibrées ; idéal pour associer haricots, maïs, café et bananes.',
    },
    idealCrops: ['Beans', 'Maize', 'Coffee', 'Bananas', 'Cassava', 'Sweet Potatoes'],
  },
  eastern_savanna: {
    id: 'eastern_savanna',
    name: { en: 'Eastern Savanna Lowlands', rw: 'Imirambi y’Iburasirazuba', fr: 'Savanes Basses de l’Est' },
    altitude: '1,200 – 1,500m',
    soilType: { en: 'Warm sandy-loam savanna soil', rw: 'Ubutaka bw’imirambi bushyuha', fr: 'Sol sablo-limoneux chaud' },
    climateSummary: {
      en: 'Warmer & drier lowland belt; mulching, rainwater harvesting and drought-tolerant varieties boost yields.',
      rw: 'Harashyuha kandi imvura iba nke; gukoresha isaso no gufata amazi y’imvura bitanga umusaruro mwiza.',
      fr: 'Zone plus chaude et sèche ; le paillage et les variétés résistantes à la sécheresse sont clés.',
    },
    idealCrops: ['Maize', 'Sorghum', 'Cassava', 'Bananas', 'Rice', 'Groundnuts'],
  },
  kivu_imbo: {
    id: 'kivu_imbo',
    name: { en: 'Lake Kivu & Imbo Belt', rw: 'Inkengero za Kivu n’Ikibaya cya Imbo', fr: 'Bassin du Lac Kivu & Imbo' },
    altitude: '1,000 – 1,600m',
    soilType: { en: 'Deep alluvial & lakeside volcanic loam', rw: 'Ubutaka bw’inkengero za Kivu burumbuka', fr: 'Sol alluvial profond du lac Kivu' },
    climateSummary: {
      en: 'Warm, humid lakeside microclimate; prime zone for specialty coffee, rice, bananas, tomatoes & beans.',
      rw: 'Ikirere gishyushye kandi gitose hafi ya Kivu; bibereye ikawa, umuceri, inyanya n’ibishyimbo.',
      fr: 'Microclimat chaud et humide ; zone idéale pour café, riz, tomates, bananes et haricots.',
    },
    idealCrops: ['Coffee', 'Rice', 'Bananas', 'Tomatoes', 'Beans', 'Cassava'],
  },
}

const DISTRICT_TO_ZONE: Record<string, ClimateZoneProfile['id']> = {
  Musanze: 'virunga', Burera: 'virunga', Nyabihu: 'virunga', Rubavu: 'virunga',
  Gakenke: 'congo_nile', Gicumbi: 'congo_nile', Rulindo: 'congo_nile', Nyamagabe: 'congo_nile',
  Nyaruguru: 'congo_nile', Rutsiro: 'congo_nile', Ngororero: 'congo_nile',
  Nyagatare: 'eastern_savanna', Gatsibo: 'eastern_savanna', Kayonza: 'eastern_savanna',
  Rwamagana: 'eastern_savanna', Bugesera: 'eastern_savanna', Ngoma: 'eastern_savanna', Kirehe: 'eastern_savanna',
  Karongi: 'kivu_imbo', Nyamasheke: 'kivu_imbo', Rusizi: 'kivu_imbo',
  Gasabo: 'central_plateau', Kicukiro: 'central_plateau', Nyarugenge: 'central_plateau',
  Muhanga: 'central_plateau', Kamonyi: 'central_plateau', Ruhango: 'central_plateau',
  Nyanza: 'central_plateau', Huye: 'central_plateau', Gisagara: 'central_plateau',
}

export function getRwandaSeason(lang: LanguageCode): string {
  const month = new Date().getMonth() + 1
  if (month >= 9 || month <= 1) return L(lang, 'Season A (Main Rains)', 'Igihembwe A (Umuhindo)', 'Saison A (Pluies)')
  if (month >= 2 && month <= 6) return L(lang, 'Season B (Long Rains)', 'Igihembwe B (Itumba)', 'Saison B (Grandes Pluies)')
  return L(lang, 'Dry Season (Season C)', 'Icyi (Igihembwe C)', 'Saison Sèche (C)')
}

export function computeFarmTelemetry(district: string, weather: WeatherData, lang: LanguageCode): FarmClimateTelemetry {
  const zone = ZONES[DISTRICT_TO_ZONE[district] ?? 'central_plateau']
  const seasonName = getRwandaSeason(lang)
  const cumulativeRainMm = weather.forecast.reduce((sum, d) => sum + d.rainMm, 0)

  let soilMoistureLabel = L(lang, 'Optimal', 'Buringaniye', 'Optimal')
  let soilMoistureTone: 'good' | 'warn' | 'danger' = 'good'
  if (cumulativeRainMm >= 95) {
    soilMoistureLabel = L(lang, 'Very Wet', 'Amazi Menshi', 'Saturé')
    soilMoistureTone = 'warn'
  } else if (cumulativeRainMm < 15) {
    soilMoistureLabel = L(lang, 'Dry', 'Byumye', 'Sec')
    soilMoistureTone = 'warn'
  }

  let diseaseRiskLabel = L(lang, 'Low', 'Buke', 'Faible')
  let diseaseRiskTone: 'good' | 'warn' | 'danger' = 'good'
  if (weather.rainChance >= 70 && weather.temperature >= 15 && weather.temperature <= 24) {
    diseaseRiskLabel = L(lang, 'Moderate', 'Buringaniye', 'Modéré')
    diseaseRiskTone = 'warn'
  }
  if (cumulativeRainMm >= 110) {
    diseaseRiskLabel = L(lang, 'High (Blight)', 'Bwinshi (Blight)', 'Élevé (Mildiou)')
    diseaseRiskTone = 'danger'
  }

  let score = 84
  if (cumulativeRainMm < 15) score -= 24
  if (cumulativeRainMm > 110) score -= 18
  if (weather.rainMm >= 30) score -= 14
  if (weather.steadyRainDays >= 3 && weather.steadyRainDays <= 5) score += 8
  score = Math.max(35, Math.min(96, score))

  const plantingVerdict =
    score >= 75
      ? L(lang, 'Ideal Window', 'Igihe Cyiza', 'Favorable')
      : score >= 55
        ? L(lang, 'Use Caution', 'Witonde', 'Prudence')
        : L(lang, 'Wait', 'Tegereza', 'Attendre')

  return {
    zone,
    seasonName,
    cumulativeRainMm,
    soilMoistureLabel,
    soilMoistureTone,
    diseaseRiskLabel,
    diseaseRiskTone,
    plantingScore: score,
    plantingVerdict,
  }
}

export function buildForecastAlerts(weather: WeatherData, lang: LanguageCode, district: string): AlertItem[] {
  const alerts: AlertItem[] = []
  const today = todayISO()
  const upcoming = weather.forecast.filter((d) => d.date >= today).slice(0, 3)

  for (const day of upcoming) {
    if (day.condition === 'storm' || day.rainMm >= 20) {
      const when = formatDayLabel(day.date, lang)
      alerts.push({
        id: `heavy-${district}-${day.date}`,
        title: L(
          lang,
          `Heavy rain ${when.toLowerCase()} — ${day.rainMm}mm`,
          `Imvura nyinshi ${when.toLowerCase()} — ${day.rainMm}mm`,
          `Forte pluie ${when.toLowerCase()} — ${day.rainMm}mm`,
        ),
        message: L(
          lang,
          `${day.rainChance}% chance of ${day.condition === 'storm' ? 'thunderstorms' : 'heavy showers'} in ${district}. Clear drainage channels and protect young seedlings.`,
          `Amahirwe ${day.rainChance}% y'imvura nyinshi muri ${district}. Siba imiringoti kandi urinde ingemwe nto.`,
          `${day.rainChance}% de risque de fortes pluies à ${district}. Dégagez les rigoles et protégez les jeunes plants.`,
        ),
        timeLabel: when,
        severity: 'danger',
        district,
        rainMm: day.rainMm,
      })
      break
    }
  }

  if (upcoming.length >= 3 && upcoming.every((d) => d.rainChance < 25)) {
    alerts.push({
      id: `dry-${district}-${upcoming[0].date}`,
      title: L(lang, 'Dry spell ahead', 'Izuba ryinshi riraje', 'Période sèche à venir'),
      message: L(
        lang,
        'Little rain for the next 3 days. Mulch around plants and water seedlings in the evening.',
        'Imvura nke mu minsi 3 iri imbere. Shyira isaso kandi wuhire ingemwe nimugoroba.',
        'Peu de pluie dans les 3 prochains jours. Paillez et arrosez les jeunes plants le soir.',
      ),
      timeLabel: formatDayLabel(upcoming[0].date, lang),
      severity: 'warning',
      district,
    })
  }

  const telemetry = computeFarmTelemetry(district, weather, lang)
  if (telemetry.diseaseRiskTone !== 'good') {
    alerts.push({
      id: `disease-${district}-${today}`,
      title: L(
        lang,
        `Disease risk: ${telemetry.diseaseRiskLabel}`,
        `Ibyago by'indwara: ${telemetry.diseaseRiskLabel}`,
        `Risque de maladie : ${telemetry.diseaseRiskLabel}`,
      ),
      message: L(
        lang,
        `Humid weather (${telemetry.cumulativeRainMm}mm this week) favors blight and leaf spots. Inspect lower leaves each morning.`,
        `Ubuhehere (${telemetry.cumulativeRainMm}mm muri iki cyumweru) butera mubabaro. Genzura amababi yo hasi buri gitondo.`,
        `L'humidité (${telemetry.cumulativeRainMm}mm cette semaine) favorise le mildiou. Inspectez les feuilles basses chaque matin.`,
      ),
      timeLabel: formatDayLabel(today, lang),
      severity: 'warning',
      district,
    })
  }

  if (telemetry.plantingScore >= 75) {
    alerts.push({
      id: `plant-${district}-${today}`,
      title: L(
        lang,
        `Good planting window (${telemetry.plantingScore}/100)`,
        `Igihe cyiza cyo gutera (${telemetry.plantingScore}/100)`,
        `Bonne fenêtre de semis (${telemetry.plantingScore}/100)`,
      ),
      message: L(
        lang,
        `Soil moisture is ${telemetry.soilMoistureLabel.toLowerCase()} with ${weather.steadyRainDays} rainy days ahead.`,
        `Ubuhehere bw'ubutaka ni ${telemetry.soilMoistureLabel.toLowerCase()}, iminsi ${weather.steadyRainDays} y'imvura iri imbere.`,
        `Humidité du sol ${telemetry.soilMoistureLabel.toLowerCase()}, ${weather.steadyRainDays} jours de pluie à venir.`,
      ),
      timeLabel: formatDayLabel(today, lang),
      severity: 'info',
      district,
    })
  }
  return alerts
}

// ---------------- Crop guides ----------------

const CROP_NAMES: Record<PresetCropId, Record<LanguageCode, string>> = {
  beans: { en: 'Beans (Ibishyimbo)', rw: 'Ibishyimbo', fr: 'Haricots' },
  maize: { en: 'Maize (Ibigori)', rw: 'Ibigori', fr: 'Maïs' },
  irish_potatoes: { en: 'Irish Potatoes (Ibirayi)', rw: 'Ibirayi', fr: 'Pommes de terre' },
  cassava: { en: 'Cassava (Imyumbati)', rw: 'Imyumbati', fr: 'Manioc' },
}

export function getCropLabel(cropId: CropId, lang: LanguageCode): string {
  if (cropId in CROP_NAMES) return CROP_NAMES[cropId as PresetCropId][lang]
  const clean = String(cropId).replace(/_/g, ' ')
  return clean.charAt(0).toUpperCase() + clean.slice(1)
}

const PRESET_CROP_TIPS: Record<LanguageCode, Record<PresetCropId, string[]>> = {
  en: {
    beans: [
      'Plant seeds 3 cm deep while soil is moist from morning showers.',
      'Keep 40 cm spacing between rows so rainwater drains cleanly.',
      'Apply organic compost before heavy rain arrives.',
    ],
    maize: [
      'Plant 2 seeds per hole at 5 cm depth with 75 cm between rows.',
      'Wait 24 hours on steep slopes after heavy rain before sowing.',
      'Apply basal organic manure or DAP mixed lightly with topsoil.',
    ],
    irish_potatoes: [
      'Use sprouted disease-free seed tubers planted 10 cm deep in ridges.',
      'Build 30 cm drainage ridges so excess rain does not rot tubers.',
      'Inspect leaves early for late blight after humid mornings.',
    ],
    cassava: [
      'Plant 25 cm healthy stem cuttings at a 45° angle in loose soil.',
      'Space cuttings 1 meter apart to ensure strong root development.',
      'Keep field weed-free during the first 6 weeks after planting.',
    ],
  },
  rw: {
    beans: [
      'Tera imbuto mu bujyakuzimu bwa cm 3 ubutaka bukiri buhehereye.',
      'Siga cm 40 hagati y’imirongo kugira ngo amazi y’imvura atareka.',
      'Shyiramo ifumbire y’imborera mbere y’imvura nyinshi.',
    ],
    maize: [
      'Tera impeke 2 mu mwobo wa cm 5, usige cm 75 hagati y’imirongo.',
      'Tegereza amasaha 24 ahantu hahanamye nyuma y’imvura nyinshi.',
      'Vanga ifumbire y’imborera n’ubutaka mbere yo gutera.',
    ],
    irish_potatoes: [
      'Koresha imbuto z’ibirayi zimeze neza utere mu bujyakuzimu bwa cm 10.',
      'Kora amayogi ya cm 30 kugira ngo amazi y’imvura ataboza imbuto.',
      'Genzura amababi buri gitondo wirinde indwara ya mubabaro.',
    ],
    cassava: [
      'Tera ingeri z’imyumbati za cm 25 zikomeye kandi zitagira indwara.',
      'Siga metero 1 hagati y’ingeri kugira ngo imizi ikure neza.',
      'Bagara umurima neza mu byumweru 6 bya mbere nyuma yo gutera.',
    ],
  },
  fr: {
    beans: [
      'Plantez les graines à 3 cm de profondeur tant que le sol est humide.',
      'Gardez 40 cm entre les rangs pour un bon drainage de la pluie.',
      'Appliquez du compost organique avant les fortes pluies.',
    ],
    maize: [
      'Semez 2 graines par poquet à 5 cm avec 75 cm entre les rangs.',
      'Attendez 24h sur les pentes raides après de fortes pluies.',
      'Incorporez du fumier organique dans le sol avant le semis.',
    ],
    irish_potatoes: [
      'Plantez des tubercules germés sains à 10 cm dans des buttes.',
      'Formez des billons de 30 cm pour éviter la pourriture due à la pluie.',
      'Surveillez les feuilles contre le mildiou après les matins humides.',
    ],
    cassava: [
      'Plantez des boutures saines de 25 cm inclinées à 45°.',
      'Espacez les boutures de 1 mètre pour favoriser les racines.',
      'Désherbez régulièrement durant les 6 premières semaines.',
    ],
  },
}

export function getCropGuide(cropId: CropId, lang: LanguageCode) {
  const name = getCropLabel(cropId, lang)
  const tipsMap = PRESET_CROP_TIPS[lang]
  const tips =
    cropId in tipsMap
      ? tipsMap[cropId as PresetCropId]
      : [
          L(lang, `Prepare loose, well-drained soil before planting ${name}.`, `Tegura ubutaka buhehereye neza mbere yo gutera ${name}.`, `Préparez un sol bien drainé pour planter ${name}.`),
          L(lang, 'Keep drainage channels clear before heavy showers.', 'Siba imiringoti ikikije umurima mbere y’imvura nyinshi.', 'Dégagez les canaux avant les fortes averses.'),
          L(lang, 'Apply organic compost and inspect leaves weekly for pests.', 'Shyiramo ifumbire y’imborera kandi ugenzure ibyonnyi buri cyumweru.', 'Ajoutez du compost et inspectez les feuilles chaque semaine.'),
        ]
  const timeline = [
    { id: 'prepare', title: L(lang, 'Prepare soil & compost', 'Tegura ubutaka n’ifumbire', 'Préparer le sol'), statusLabel: L(lang, 'Done', 'Byakozwe', 'Fait'), state: 'done' as const },
    { id: 'plant', title: L(lang, 'Best planting window', 'Igihe cyiza cyo gutera', 'Meilleure fenêtre'), statusLabel: L(lang, 'Now', 'Ubu', 'Maintenant'), state: 'active' as const },
    { id: 'weed', title: L(lang, 'First weeding & scouting', 'Ibagara rya mbere', 'Premier sarclage'), statusLabel: L(lang, 'In 3 weeks', 'Mu byumweru 3', 'Dans 3 semaines'), state: 'upcoming' as const },
  ]
  return { cropId, name, tips, timeline, narration: `${name}. ${tips.join(' ')}` }
}

// ---------------- Input calculator & economics ----------------

export interface CropRates {
  seed: number
  seedUnit: 'kg' | 'cuttings'
  dap?: number
  urea?: number
  npk?: number
  manure: number
  yieldKgPerHa: number
  spacing: string
}

export const CROP_RATES: Record<string, CropRates> = {
  maize: { seed: 25, seedUnit: 'kg', dap: 100, urea: 100, manure: 10000, yieldKgPerHa: 3500, spacing: '75 × 25 cm' },
  beans: { seed: 100, seedUnit: 'kg', dap: 100, manure: 5000, yieldKgPerHa: 1400, spacing: '40 × 10 cm' },
  irish_potatoes: { seed: 2000, seedUnit: 'kg', npk: 300, manure: 10000, yieldKgPerHa: 15000, spacing: '70 × 30 cm' },
  cassava: { seed: 10000, seedUnit: 'cuttings', npk: 100, manure: 5000, yieldKgPerHa: 14000, spacing: '1 × 1 m' },
  sorghum: { seed: 10, seedUnit: 'kg', dap: 50, urea: 50, manure: 5000, yieldKgPerHa: 1800, spacing: '60 × 20 cm' },
  soybean: { seed: 70, seedUnit: 'kg', dap: 100, manure: 5000, yieldKgPerHa: 1200, spacing: '40 × 5 cm' },
  wheat: { seed: 120, seedUnit: 'kg', dap: 100, urea: 50, manure: 5000, yieldKgPerHa: 2200, spacing: '20 cm rows' },
  rice: { seed: 40, seedUnit: 'kg', npk: 200, urea: 100, manure: 5000, yieldKgPerHa: 4500, spacing: '20 × 20 cm' },
}

export const DEFAULT_INPUT_PRICES: Record<string, number> = {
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
}

export const DEFAULT_MARKET_RWF: Record<string, number> = {
  maize: 450,
  beans: 950,
  irish_potatoes: 420,
  cassava: 350,
  sorghum: 500,
  soybean: 1100,
  wheat: 650,
  rice: 1200,
}

export const areaToHa = (size: number, unit: AreaUnit) =>
  unit === 'ha' ? size : unit === 'are' ? size / 100 : size / 10000

const roundQty = (q: number) => (q >= 100 ? Math.round(q) : Math.round(q * 10) / 10)

export type InputId = 'seed' | 'manure' | 'dap' | 'npk' | 'urea'

export function calculateInputs(crop: string, size: number, unit: AreaUnit, prices: Record<string, number>) {
  const rates = CROP_RATES[crop] ?? CROP_RATES.beans
  const ha = areaToHa(Math.max(0.01, size), unit)
  const lines: {
    id: InputId
    quantity: number
    unit: 'kg' | 'cuttings'
    bags?: number
    pricePerUnit: number
    cost: number
    timing: 'beforePlanting' | 'planting' | 'topDress'
  }[] = []

  const add = (
    id: InputId,
    perHa: number | undefined,
    timing: 'beforePlanting' | 'planting' | 'topDress',
    lineUnit: 'kg' | 'cuttings' = 'kg',
  ) => {
    if (!perHa) return
    const quantity = roundQty(perHa * ha)
    const key = id === 'seed' ? `seed:${crop}` : id
    const pricePerUnit = prices[key] ?? DEFAULT_INPUT_PRICES[key] ?? 0
    lines.push({
      id,
      quantity,
      unit: lineUnit,
      bags: id === 'dap' || id === 'urea' || id === 'npk' ? Math.round((quantity / 50) * 10) / 10 : undefined,
      pricePerUnit,
      cost: Math.round(quantity * pricePerUnit),
      timing,
    })
  }

  add('seed', rates.seed, 'planting', rates.seedUnit)
  add('manure', rates.manure, 'beforePlanting')
  add('dap', rates.dap, 'planting')
  add('npk', rates.npk, 'planting')
  add('urea', rates.urea, 'topDress')

  const total = lines.reduce((sum, l) => sum + l.cost, 0)
  const expectedYieldKg = Math.max(1, Math.round(rates.yieldKgPerHa * ha))
  const marketPrice = DEFAULT_MARKET_RWF[crop] ?? 500
  const estimatedRevenue = expectedYieldKg * marketPrice
  return {
    ha,
    rates,
    lines,
    total,
    expectedYieldKg,
    marketPrice,
    estimatedRevenue,
    estimatedProfit: estimatedRevenue - total,
  }
}

export function generateWeeklyPlan(weather: WeatherData, primaryCrop: string, lang: LanguageCode): FarmTask[] {
  const now = new Date().toISOString()
  const cropName = getCropLabel(primaryCrop, lang)
  const heavyDay = weather.forecast.find((d) => d.rainMm >= 20 || d.condition === 'storm')
  const dryDay = weather.forecast.find((d) => d.rainChance < 40) ?? weather.forecast[1] ?? weather.forecast[0]

  const tasks: FarmTask[] = []
  if (heavyDay) {
    tasks.push({
      id: `plan-drain-${heavyDay.date}`,
      title: L(lang, `Clear drainage channels before ${heavyDay.rainMm}mm rain`, `Siba imiringoti mbere y’imvura (${heavyDay.rainMm}mm)`, `Dégager les rigoles avant ${heavyDay.rainMm}mm`),
      date: heavyDay.date,
      time: '07:00',
      category: 'scouting',
      crop: primaryCrop,
      done: false,
      source: 'ai',
      createdAt: now,
    })
  }
  if (dryDay) {
    tasks.push({
      id: `plan-fert-${dryDay.date}`,
      title: L(lang, `Apply compost / basal fertilizer for ${cropName}`, `Shyiramo ifumbire kuri ${cropName}`, `Apporter du compost pour ${cropName}`),
      date: dryDay.date,
      time: '08:00',
      category: 'fertilizer',
      crop: primaryCrop,
      done: false,
      source: 'ai',
      createdAt: now,
    })
  }
  tasks.push({
    id: `plan-scout-${addDaysISO(2)}`,
    title: L(lang, `Inspect ${cropName} leaves for pests & blight`, `Genzura amababi ya ${cropName}`, `Inspecter les feuilles de ${cropName}`),
    date: addDaysISO(2),
    time: '07:30',
    category: 'scouting',
    crop: primaryCrop,
    done: false,
    source: 'ai',
    createdAt: now,
  })
  tasks.push({
    id: `plan-weed-${addDaysISO(4)}`,
    title: L(lang, `Weed between ${cropName} rows`, `Bagara hagati y’imirongo ya ${cropName}`, `Sarcler entre les rangs de ${cropName}`),
    date: addDaysISO(4),
    time: '08:30',
    category: 'weeding',
    crop: primaryCrop,
    done: false,
    source: 'ai',
    createdAt: now,
  })
  return tasks
}
