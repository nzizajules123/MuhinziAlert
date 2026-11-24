import { computeFarmTelemetry } from '@/services/climateIntelligence';
import { formatDayLabel, todayISO } from '@/services/farmTasks';
import { AlertItem, LanguageCode, WeatherData } from '@/types/app';

const L = (lang: LanguageCode, en: string, rw: string, fr: string) =>
  lang === 'rw' ? rw : lang === 'fr' ? fr : en;

/**
 * Builds alerts from the actual 7-day forecast. Ids are stable per weather event
 * (e.g. `heavy-2026-11-26`) so each event notifies the farmer only once.
 */
export function buildForecastAlerts(
  weather: WeatherData,
  lang: LanguageCode,
  district: string
): AlertItem[] {
  const alerts: AlertItem[] = [];
  const now = new Date().toISOString();
  const today = todayISO();
  const upcoming = weather.forecast.filter((d) => d.date >= today).slice(0, 3);

  // Heavy rain / storm within the next 3 days
  for (const day of upcoming) {
    if (day.condition === 'storm' || day.rainMm >= 20) {
      const when = formatDayLabel(day.date, lang);
      alerts.push({
        id: `heavy-${district}-${day.date}`,
        title: L(
          lang,
          `Heavy rain ${when.toLowerCase()} — ${day.rainMm}mm`,
          `Imvura nyinshi ${when.toLowerCase()} — ${day.rainMm}mm`,
          `Forte pluie ${when.toLowerCase()} — ${day.rainMm}mm`
        ),
        message: L(
          lang,
          `${day.rainChance}% chance of ${day.condition === 'storm' ? 'thunderstorms' : 'heavy showers'} in ${district}. Clear drainage channels and protect young seedlings.`,
          `Amahirwe ${day.rainChance}% y'imvura nyinshi muri ${district}. Siba imiringoti kandi urinde ingemwe nto.`,
          `${day.rainChance}% de risque de fortes pluies à ${district}. Dégagez les rigoles et protégez les jeunes plants.`
        ),
        timeLabel: when,
        severity: 'danger',
        district,
        rainMm: day.rainMm,
        createdAt: now,
      });
      break; // one heavy-rain alert is enough
    }
  }

  // Dry spell: next 3 days with little rain
  if (upcoming.length >= 3 && upcoming.every((d) => d.rainChance < 25)) {
    alerts.push({
      id: `dry-${district}-${upcoming[0].date}`,
      title: L(lang, 'Dry spell ahead', 'Izuba ryinshi riraje', 'Période sèche à venir'),
      message: L(
        lang,
        'Little rain for the next 3 days. Mulch around plants and water seedlings in the evening.',
        "Imvura nke mu minsi 3 iri imbere. Shyira isaso kandi wuhire ingemwe nimugoroba.",
        'Peu de pluie dans les 3 prochains jours. Paillez et arrosez les jeunes plants le soir.'
      ),
      timeLabel: formatDayLabel(upcoming[0].date, lang),
      severity: 'warning',
      district,
      createdAt: now,
    });
  }

  const telemetry = computeFarmTelemetry(district, weather, lang);

  // Disease pressure from humid weather
  if (telemetry.diseaseRiskTone !== 'good') {
    alerts.push({
      id: `disease-${district}-${today}`,
      title: L(lang, `Disease risk: ${telemetry.diseaseRiskLabel}`, `Ibyago by'indwara: ${telemetry.diseaseRiskLabel}`, `Risque de maladie : ${telemetry.diseaseRiskLabel}`),
      message: L(
        lang,
        `Humid weather (${telemetry.cumulativeRainMm}mm this week) favors blight and leaf spots. Inspect lower leaves each morning.`,
        `Ubuhehere (${telemetry.cumulativeRainMm}mm muri iki cyumweru) butera mubabaro. Genzura amababi yo hasi buri gitondo.`,
        `L'humidité (${telemetry.cumulativeRainMm}mm cette semaine) favorise le mildiou. Inspectez les feuilles basses chaque matin.`
      ),
      timeLabel: formatDayLabel(today, lang),
      severity: 'warning',
      district,
      createdAt: now,
    });
  }

  // Good planting window
  if (telemetry.plantingScore >= 75) {
    alerts.push({
      id: `plant-${district}-${today}`,
      title: L(lang, `Good planting window (${telemetry.plantingScore}/100)`, `Igihe cyiza cyo gutera (${telemetry.plantingScore}/100)`, `Bonne fenêtre de semis (${telemetry.plantingScore}/100)`),
      message: L(
        lang,
        `Soil moisture is ${telemetry.soilMoistureLabel.toLowerCase()} with ${weather.steadyRainDays} rainy days ahead.`,
        `Ubuhehere bw'ubutaka ni ${telemetry.soilMoistureLabel.toLowerCase()}, iminsi ${weather.steadyRainDays} y'imvura iri imbere.`,
        `Humidité du sol ${telemetry.soilMoistureLabel.toLowerCase()}, ${weather.steadyRainDays} jours de pluie à venir.`
      ),
      timeLabel: formatDayLabel(today, lang),
      severity: 'info',
      district,
      createdAt: now,
    });
  }

  return alerts;
}
