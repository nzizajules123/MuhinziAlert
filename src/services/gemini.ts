import { getCropDisplayName } from '@/constants/i18n';
import { backendFetch, isBackendConfigured } from '@/services/backend';
import { computeFarmTelemetry } from '@/services/climateIntelligence';
import {
  calculateInputs,
  estimateCropEconomics,
  formatFarmSizeLabel,
  priceStore,
} from '@/services/inputCalculator';
import { getCachedCropMarketPrice } from '@/services/market';
import { ChatMessage, FarmProfile, WeatherData } from '@/types/app';

// Verified live Gemini models with automatic failover on transient 503 spikes
export const GEMINI_MODELS = [
  'gemini-flash-latest',
  'gemini-3.1-flash-lite',
  'gemini-flash-lite-latest',
  'gemini-3.8-flash',
];

/** Gemini runs on the backend (the key never ships in the app). */
export function isGeminiConfigured(): boolean {
  return isBackendConfigured();
}

/** Calls Gemini generateContent through the backend proxy. Returns the JSON or null. */
export async function requestGemini(model: string, payload: unknown, timeoutMs = 20000): Promise<any | null> {
  try {
    const res = await backendFetch('/ai/generate', {
      method: 'POST',
      body: JSON.stringify({ model, body: payload }),
      timeoutMs,
    });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

function formatForecastForAi(weather: WeatherData): string {
  return weather.forecast
    .map(
      (d) =>
        `${d.dayLabel} (${d.date}): ${d.rainChance}% rain (${d.rainMm}mm), ${d.tempMin}-${d.tempMax}°C`
    )
    .join('; ');
}

export function buildRichSystemContext(profile: FarmProfile, weather: WeatherData): string {
  const telemetry = computeFarmTelemetry(profile.district, weather, profile.language);
  const languageName =
    profile.language === 'rw'
      ? 'Kinyarwanda'
      : profile.language === 'fr'
        ? 'French'
        : 'English';
  const readableCrops = profile.crops
    .map((c) => getCropDisplayName(c, profile.language))
    .join(', ');
  const roles = profile.modes ?? ['crops'];
  const livestock = (profile.livestockProfiles ?? []).filter(g => !g.archivedAt)
    .map(g => `${g.species}: ${g.headcount} animals, purpose=${g.purpose}, housing=${g.housing}`).join(' | ');

  const farmSizeLabel = formatFarmSizeLabel(profile.farmSize, profile.farmSizeUnit);
  const inputPrices = priceStore.get();
  const cropFinanceLines =
    profile.farmSize && profile.farmSize > 0
      ? profile.crops
          .slice(0, 4)
          .map((cropId) => {
            const unit = profile.farmSizeUnit || 'are';
            const inputs = calculateInputs(cropId, profile.farmSize!, unit, inputPrices);
            const live = getCachedCropMarketPrice(cropId);
            const econ = estimateCropEconomics(cropId, profile.farmSize!, unit, inputPrices, live?.price);
            if (!inputs || !econ) return null;
            const inputSummary = inputs.lines
              .map((l) => `${l.id}=${l.quantity}${l.unit === 'kg' ? 'kg' : ' cuttings'} (${l.cost} RWF)`)
              .join(', ');
            const marketTag = live?.market ? `${econ.marketPricePerKg} RWF/kg at ${live.market}` : `~${econ.marketPricePerKg} RWF/kg`;
            return (
              `${getCropDisplayName(cropId, 'en')}: inputs[${inputSummary}], ` +
              `plantingBudget=${econ.plantingCost} RWF, expectedHarvest=${econ.expectedYieldKg}kg, ` +
              `marketPrice=${marketTag}, estRevenue=${econ.estimatedRevenue} RWF, estProfit=${econ.estimatedProfit} RWF`
            );
          })
          .filter(Boolean)
          .join(' | ')
      : '';

  return (
    `You are MuhinziAlert AI, an advanced, friendly agronomy, climate, and smart-farming advisor for Rwandan farmers. ` +
    `Always respond in ${languageName}. Give clear, practical, structured advice tailored to the farmer's exact microclimate, farm size, and crops. ` +
    `Keep answers concise (3–5 sentences or short bullet points) and easy to understand or listen to aloud. ` +
    `FARMER PROFILE: Province=${profile.province}, District=${profile.district}, Sector=${profile.sector}, Cell=${profile.cell || ''}, Village=${profile.village || ''}. ` +
    `Crops grown=${readableCrops}. ` +
    `Active farming roles=${roles.join(', ')}. Livestock groups=${livestock || 'none recorded'}. ` +
    `Tailor advice to the active roles and the question. For livestock questions prioritize animal care, feeding, breeding and production. Recommend a veterinarian for serious symptoms and avoid prescribing drug doses. For crop questions prioritize the recorded crops. Do not invent market prices. ` +
    (farmSizeLabel ? `Farm size=${farmSizeLabel}. ` : '') +
    (cropFinanceLines
      ? `FARM BUDGET & MARKET ESTIMATES (for ${farmSizeLabel}): ${cropFinanceLines}. ` +
        `Use these exact RWF figures when helping the farmer plan tasks, estimate planting money needed, input quantities, expected harvest, or market revenue. `
      : '') +
    `CLIMATE & AGRO-ECOLOGICAL ZONE: ${telemetry.zone.name.en} (${telemetry.zone.altitude}), Soil=${telemetry.zone.soilType.en}, ` +
    `Current Rwanda Season=${telemetry.seasonName}, Soil Moisture=${telemetry.soilMoistureLabel} (${telemetry.cumulativeRainMm}mm 7-day rain), ` +
    `Disease/Blight Risk=${telemetry.diseaseRiskLabel}, Planting Readiness Score=${telemetry.plantingScore}/100. ` +
    `LIVE METEO DATA: Today ${weather.temperature}°C, ${weather.rainChance}% rain (${weather.rainMm}mm), ${weather.conditionLabel}. ` +
    `7-day forecast: ${formatForecastForAi(weather)}.`
  );
}

interface GeminiContentTurn {
  role: 'user' | 'model';
  parts: ({ text: string } | { inline_data: { mime_type: string; data: string } })[];
}

async function callGeminiContents(
  systemInstruction: string,
  contents: GeminiContentTurn[],
  maxOutputTokens = 420
): Promise<{ text: string; model: string } | null> {
  if (!isGeminiConfigured()) {
    return null;
  }

  const payload = {
    system_instruction: {
      parts: [{ text: systemInstruction }],
    },
    contents,
    generationConfig: {
      temperature: 0.5,
      maxOutputTokens,
    },
  };

  for (const model of GEMINI_MODELS) {
    try {
      const data = await requestGemini(model, payload, 16000);
      if (!data) {
        continue;
      }
      // Join every text part (Gemini may split a reply; skip thinking parts)
      const parts: { text?: string; thought?: boolean }[] = data?.candidates?.[0]?.content?.parts ?? [];
      const reply = parts
        .map((p) => (typeof p.text === 'string' && !p.thought ? p.text : ''))
        .join('')
        .trim();
      if (reply) {
        return { text: reply, model };
      }
    } catch {
      // try next model in waterfall
    }
  }

  return null;
}

export function buildMeteoExplanation(profile: FarmProfile, weather: WeatherData): {
  headline: string;
  body: string;
  fullText: string;
} {
  const { district, language } = profile;
  const { rainChance, rainMm, steadyRainDays } = weather;
  const primaryCrop = getCropDisplayName(profile.crops[0] ?? 'beans', language);

  if (language === 'rw') {
    const headline = `Icyo imvura ya ${rainChance}% (${rainMm}mm) isobanuye:`;
    const body = `Hateganyijwe imvura yoroheje kandi iringaniye muri ${district} mu minsi ${steadyRainDays} iri imbere. Ubuhehere bw'ubutaka ni bwiza ku gutera ${primaryCrop.toLowerCase()} nta mbuto zitwawe n'amazi.`;
    return { headline, body, fullText: `${headline} ${body}` };
  }

  if (language === 'fr') {
    const headline = `Ce que signifie ${rainChance}% de pluie (${rainMm}mm) :`;
    const body = `Attendez-vous à des averses régulières à ${district} pendant les ${steadyRainDays} prochains jours. L'humidité du sol est idéale pour planter ${primaryCrop.toLowerCase()} sans lessivage des graines.`;
    return { headline, body, fullText: `${headline} ${body}` };
  }

  const headline = `What ${rainChance}% Rain (${rainMm}mm) means:`;
  const body = `Expect steady, gentle showers in ${district} over the next ${steadyRainDays} days. Soil moisture is ideal for planting ${primaryCrop.toLowerCase()} without seed washout.`;
  return { headline, body, fullText: `${headline} ${body}` };
}

export function getSmartFallbackReply(
  question: string,
  profile: FarmProfile,
  weather: WeatherData
): string {
  const q = question.toLowerCase();
  const livestockQuestion = /livestock|animal|cattle|cow|goat|sheep|pig|poultry|rabbit|milk|egg|veterin|amatungo|inka|ihene|amata|inkoko|bétail|élevage|vache|chèvre|lait|œuf/.test(q);
  if (livestockQuestion || (profile.modes?.includes('livestock') && !profile.modes.includes('crops'))) {
    const groups = (profile.livestockProfiles ?? []).filter(g => !g.archivedAt);
    const count = groups.reduce((n, g) => n + g.headcount, 0);
    if (profile.language === 'rw') return `Ufite amatungo ${count} mu matsinda yanditswe. Jya uha amatungo amazi meza n’ibiryo bihagije, ukurikirane ubuzima bwayo. Iyo arwaye cyane hamagara veterineri.`;
    if (profile.language === 'fr') return `Vos groupes comptent ${count} animaux. Vérifiez chaque jour l’eau, la nourriture et les signes de maladie. Contactez un vétérinaire en cas de symptômes graves.`;
    return `Your recorded groups contain ${count} animals. Check clean water, feed and signs of illness daily. Isolate sick animals and contact a veterinarian for severe symptoms.`;
  }
  const { district, sector, language } = profile;
  const { temperature, rainChance, rainMm, steadyRainDays } = weather;
  const telemetry = computeFarmTelemetry(district, weather, language);
  const cropList = profile.crops.map((c) => getCropDisplayName(c, language)).join(', ');

  // Weather questions ("will it rain tomorrow?", "weather on Friday", "this week") → real forecast
  const forecastAnswer = answerForecastQuestion(q, profile, weather);
  if (forecastAnswer) return forecastAnswer;

  if (language === 'rw') {
    if (q.includes('idea') || q.includes('ibitekerezo') || q.includes('inyungu') || q.includes('vanga')) {
      return `Ibitekerezo 3 by'ubuhinzi muri ${district} (${telemetry.zone.name.rw}): 1) Vanga ibishyimbo bishisha n'ibigori kugira ngo ubutaka burusheho kurumbuka. 2) Koresha isaso y'ibyatsi ku ${cropList} irinda ubuhehere. 3) Siba imiringoti ikikije umurima ifata amazi y'imvura (${telemetry.cumulativeRainMm}mm mu minsi 7).`;
    }
    if (q.includes('climate') || q.includes('ikirere') || q.includes('ubutaka') || q.includes('soil')) {
      return `${district} iri mu gace ka ${telemetry.zone.name.rw} (${telemetry.zone.altitude}) gafite ${telemetry.zone.soilType.rw}. Muri iki gihembwe (${telemetry.seasonName}), ubuhehere ni ${telemetry.soilMoistureLabel} (${telemetry.cumulativeRainMm}mm mu minsi 7) kandi igipimo cyo gutera ni ${telemetry.plantingScore}/100.`;
    }
    if (q.includes('indwara') || q.includes('pest') || q.includes('blight') || q.includes('ibyonnyi')) {
      return `Ibyago by'indwara muri ${sector} ubu ni ${telemetry.diseaseRiskLabel}. Kubera imvura ya ${rainChance}% na ${temperature}°C, genzura amababi buri gitondo wirinde mubabaro kandi ubagare kare.`;
    }
    return `Muri ${sector} (${telemetry.zone.name.rw}), uyu munsi ni mwiza ku ${cropList}. Iteganyagihe ryerekana iminsi ${steadyRainDays} y'imvura (${rainMm}mm, ${rainChance}%) na ${temperature}°C. Igipimo cyo gutera ni ${telemetry.plantingScore}/100.`;
  }

  if (language === 'fr') {
    if (q.includes('idée') || q.includes('idea') || q.includes('rendement')) {
      return `3 idées agricoles pour ${district} (${telemetry.zone.name.fr}) : 1) Associez haricots grimpants et maïs pour enrichir l'azote du sol. 2) Appliquez du paillage organique sur ${cropList}. 3) Creusez des rigoles de rétention pour capter les ${telemetry.cumulativeRainMm}mm prévus cette semaine.`;
    }
    if (q.includes('climat') || q.includes('sol')) {
      return `${district} appartient à la zone ${telemetry.zone.name.fr} (${telemetry.zone.altitude}), sol : ${telemetry.zone.soilType.fr}. Saison actuelle : ${telemetry.seasonName}, humidité ${telemetry.soilMoistureLabel}, score de semis ${telemetry.plantingScore}/100.`;
    }
    return `À ${sector} (${telemetry.zone.name.fr}), les conditions sont bonnes pour ${cropList} : ${steadyRainDays} jours de pluie (${rainMm}mm) et ${temperature}°C.`;
  }

  if (q.includes('idea') || q.includes('income') || q.includes('intercrop') || q.includes('rotation')) {
    return `3 high-impact farm ideas for ${sector} (${telemetry.zone.name.en}): 1) Intercrop climbing beans with maize to naturally fix nitrogen and double land output. 2) Add mulch around ${cropList} to conserve soil moisture and block splash erosion. 3) Dig contour trenches to harvest the ${telemetry.cumulativeRainMm}mm of rain expected this week.`;
  }
  if (q.includes('climate') || q.includes('zone') || q.includes('soil')) {
    return `${district} is in Rwanda's ${telemetry.zone.name.en} (${telemetry.zone.altitude}) with ${telemetry.zone.soilType.en}. Current season: ${telemetry.seasonName}. 7-day rainfall is ${telemetry.cumulativeRainMm}mm (${telemetry.soilMoistureLabel} soil moisture) with a ${telemetry.plantingScore}/100 planting readiness score.`;
  }
  if (q.includes('pest') || q.includes('disease') || q.includes('blight')) {
    return `Current disease & pest risk in ${sector} is ${telemetry.diseaseRiskLabel} (${temperature}°C, ${rainChance}% rain). Inspect lower leaves early after humid mornings for late blight or leaf spots, space rows for airflow, and clear standing water.`;
  }
  if (q.includes('fertilizer') || q.includes('compost')) {
    return `In ${sector} (${district}), apply organic compost or basal NPK for ${cropList} right before gentle showers (${rainMm}mm). Avoid applying before heavy storms (>25mm) so nutrients stay in the root zone.`;
  }

  return `In ${sector} (${telemetry.zone.name.en}), planting conditions today: ${telemetry.plantingVerdict.toLowerCase()} (${telemetry.plantingScore}/100) for ${cropList}. Live Meteo shows ${steadyRainDays} rainy days (${rainMm}mm today, ${rainChance}% chance) and ${temperature}°C.`;
}

export async function askGeminiFarmAdvisor(
  question: string,
  profile: FarmProfile,
  weather: WeatherData,
  history: ChatMessage[] = []
): Promise<{ text: string; poweredByGemini: boolean }> {
  const systemInstruction = buildRichSystemContext(profile, weather);

  // Include up to last 6 turns of conversation memory so Gemini tracks context naturally
  const recentTurns: GeminiContentTurn[] = history.slice(-6).map((m) => ({
    role: m.role === 'user' ? 'user' : 'model',
    parts: [{ text: m.text }],
  }));

  recentTurns.push({
    role: 'user',
    parts: [{ text: question }],
  });

  const result = await callGeminiContents(systemInstruction, recentTurns, 420);
  if (result) {
    return { text: result.text, poweredByGemini: true };
  }

  return {
    text: getSmartFallbackReply(question, profile, weather),
    poweredByGemini: false,
  };
}

export interface SmartFarmIdea {
  id: string;
  title: string;
  tag: string;
  description: string;
  prompt: string;
}

export function getClimateSmartIdeas(
  profile: FarmProfile,
  weather: WeatherData
): SmartFarmIdea[] {
  const telemetry = computeFarmTelemetry(profile.district, weather, profile.language);
  const primaryCrop = getCropDisplayName(profile.crops[0] ?? 'beans', profile.language);

  if (profile.language === 'rw') {
    return [
      {
        id: 'climate-brief',
        title: `Isesengura ry'Ikirere (${telemetry.zone.name.rw})`,
        tag: telemetry.seasonName,
        description: `Ubuhehere: ${telemetry.soilMoistureLabel} • Igipimo: ${telemetry.plantingScore}/100`,
        prompt: `Sobanura neza ikirere n'ubutaka bya ${profile.sector} muri ${profile.district} n'icyo nakora ku bihingwa byanjye muri iki cyumweru.`,
      },
      {
        id: 'smart-ideas',
        title: `Ibitekerezo 3 byongera umusaruro wa ${primaryCrop}`,
        tag: 'AI Ideas',
        description: `Uko wavanga ibihingwa, ukabika amazi kandi ukongera inyungu.`,
        prompt: `Mpa ibitekerezo 3 bishya kandi byizewe byakongera umusaruro n'inyungu ku murima wanjye muri ${profile.district}.`,
      },
      {
        id: 'pest-radar',
        title: `Isuzuma ry'Indwara n'Ibyonnyi`,
        tag: telemetry.diseaseRiskLabel,
        description: `Reba indwara ziterwa n'imvura ya ${weather.rainChance}% n'uko wazirinda.`,
        prompt: `Ni izihe ndwara cyangwa ibyonnyi bishobora gufata ibihingwa byanjye muri ${profile.sector} bitewe n'imvura iriho, kandi nabirinda nte?`,
      },
    ];
  }

  if (profile.language === 'fr') {
    return [
      {
        id: 'climate-brief',
        title: `Diagnostic Climat (${telemetry.zone.name.fr})`,
        tag: telemetry.seasonName,
        description: `Humidité : ${telemetry.soilMoistureLabel} • Score : ${telemetry.plantingScore}/100`,
        prompt: `Identifie le microclimat et le sol de ${profile.sector} (${profile.district}) et conseille mes actions de la semaine.`,
      },
      {
        id: 'smart-ideas',
        title: `3 Idées Rentables pour ${primaryCrop}`,
        tag: 'Idées IA',
        description: `Associations culturales, paillage et gestion de l'eau adaptés à votre zone.`,
        prompt: `Donne-moi 3 idées agricoles innovantes et pratiques pour augmenter le rendement de ma ferme à ${profile.district}.`,
      },
      {
        id: 'pest-radar',
        title: `Radar Maladies & Ravageurs`,
        tag: telemetry.diseaseRiskLabel,
        description: `Évaluez les risques liés à ${weather.rainChance}% de pluie cette semaine.`,
        prompt: `Quels risques de maladies ou ravageurs menacent mes cultures à ${profile.sector} avec cette météo, et comment les prévenir ?`,
      },
    ];
  }

  return [
    {
      id: 'climate-brief',
      title: `Climate & Soil Diagnosis`,
      tag: telemetry.zone.name.en,
      description: `Soil: ${telemetry.soilMoistureLabel} • Score: ${telemetry.plantingScore}/100`,
      prompt: `Identify the exact climate zone, soil conditions, and best farming actions for ${profile.sector}, ${profile.district} this week.`,
    },
    {
      id: 'smart-ideas',
      title: `3 High-Yield Farm Ideas`,
      tag: 'Smart Ideas',
      description: `Intercropping, water harvesting & profit tips for ${primaryCrop}.`,
      prompt: `Give me 3 smart, practical farming ideas to boost yield and income for my crops in ${profile.district} right now.`,
    },
    {
      id: 'pest-radar',
      title: `Pest & Blight Risk Radar`,
      tag: `${telemetry.diseaseRiskLabel} Risk`,
      description: `Check weather-driven crop disease threats at ${weather.temperature}°C & ${weather.rainChance}% rain.`,
      prompt: `Analyze current pest and disease risks for my crops in ${profile.sector} based on today's ${weather.temperature}°C and ${weather.rainChance}% rain forecast, and how to prevent them.`,
    },
  ];
}

export interface AiCropMeteoAnalysis {
  summary: string;
  tips: string[];
  poweredByGemini: boolean;
}

export async function analyzeCropWithMeteo(
  cropId: string,
  profile: FarmProfile,
  weather: WeatherData
): Promise<AiCropMeteoAnalysis> {
  const cropName = getCropDisplayName(cropId, profile.language);
  const languageName =
    profile.language === 'rw'
      ? 'Kinyarwanda'
      : profile.language === 'fr'
        ? 'French'
        : 'English';

  const systemInstruction =
    buildRichSystemContext(profile, weather) +
    ` Respond ONLY in valid JSON with keys "summary" (1-2 short sentences) and "tips" (array of exactly 3 short actionable bullet strings) in ${languageName}. No markdown fences.`;

  const userPrompt = `Analyze growing "${cropName}" right now in ${profile.sector}, ${profile.district}. Tell the farmer what to do this week (planting depth/spacing, rain/drainage action, soil/pest care).`;

  const result = await callGeminiContents(
    systemInstruction,
    [{ role: 'user', parts: [{ text: userPrompt }] }],
    360
  );

  if (result?.text) {
    try {
      const cleaned = result.text.replace(/^```json\s*/i, '').replace(/```$/i, '').trim();
      const parsed = JSON.parse(cleaned) as { summary?: string; tips?: string[] };
      if (parsed.summary && Array.isArray(parsed.tips) && parsed.tips.length > 0) {
        return {
          summary: parsed.summary,
          tips: parsed.tips.slice(0, 3),
          poweredByGemini: true,
        };
      }
    } catch {
      // fall through
    }
  }

  if (profile.language === 'rw') {
    return {
      summary: `Muri ${profile.district}, ubushyuhe bwa ${weather.temperature}°C n'imvura ya ${weather.rainChance}% (${weather.rainMm}mm) birabereye kwita kuri ${cropName}.`,
      tips: [
        `Tegura ubutaka neza kandi usibe imiringoti irinda ${cropName} amazi menshi.`,
        `Shyiramo ifumbire y'imborera ubutaka bukiri buhehereye nyuma y'imvura.`,
        `Genzura ibibabi n'ibyonnyi buri gitondo mu minsi ${weather.steadyRainDays} y'imvura.`,
      ],
      poweredByGemini: false,
    };
  }

  if (profile.language === 'fr') {
    return {
      summary: `À ${profile.district}, ${weather.temperature}°C et ${weather.rainChance}% de pluie (${weather.rainMm}mm) offrent de bonnes conditions pour ${cropName}.`,
      tips: [
        `Dégagez les rigoles de drainage autour de vos plants de ${cropName}.`,
        `Appliquez du compost organique tant que le sol reste humide.`,
        `Surveillez les maladies fongiques après les ${weather.steadyRainDays} jours pluvieux.`,
      ],
      poweredByGemini: false,
    };
  }

  return {
    summary: `In ${profile.district}, ${weather.temperature}°C and ${weather.rainChance}% rain (${weather.rainMm}mm) create favorable soil moisture for ${cropName} over the next ${weather.steadyRainDays} days.`,
    tips: [
      `Prepare loose, well-drained soil beds for ${cropName} while moisture is steady.`,
      `Apply organic compost before the heaviest rain day to boost root growth.`,
      `Clear drainage channels and inspect leaves for fungal spots after humid mornings.`,
    ],
    poweredByGemini: false,
  };
}

export interface VoiceAiResult {
  transcript: string;
  reply: string;
  poweredByGemini: boolean;
}

export async function askGeminiWithVoice(
  audioBase64: string,
  mimeType: string,
  profile: FarmProfile,
  weather: WeatherData
): Promise<VoiceAiResult> {
  const languageName =
    profile.language === 'rw'
      ? 'Kinyarwanda'
      : profile.language === 'fr'
        ? 'French'
        : 'English';

  const systemInstruction =
    buildRichSystemContext(profile, weather) +
    ` Listen to the farmer's voice audio and respond ONLY in valid JSON with keys "transcript" (what the farmer said) ` +
    `and "reply" (a concise 2-3 sentence spoken answer in ${languageName}, plain text with no markdown or bullets).`;

  if (audioBase64) {
    const result = await callGeminiContents(
      systemInstruction,
      [
        {
          role: 'user',
          parts: [
            { inline_data: { mime_type: mimeType, data: audioBase64 } },
            {
              text: `Transcribe the farmer's voice and answer in ${languageName} as JSON {"transcript": "...", "reply": "..."}.`,
            },
          ],
        },
      ],
      340
    );

    if (result?.text) {
      try {
        const cleaned = result.text.replace(/^```json\s*/i, '').replace(/```$/i, '').trim();
        const parsed = JSON.parse(cleaned) as { transcript?: string; reply?: string };
        if (parsed.reply) {
          return {
            transcript: parsed.transcript || '🎤 Voice question',
            reply: parsed.reply,
            poweredByGemini: true,
          };
        }
      } catch {
        return {
          transcript: '🎤 Voice question',
          reply: result.text,
          poweredByGemini: true,
        };
      }
    }
  }

  return {
    transcript: '🎤 Voice question',
    reply: getSmartFallbackReply('planting advice today', profile, weather),
    poweredByGemini: false,
  };
}

/** Transcription only (the farm agent answers afterwards). Handles Kinyarwanda. */
export async function transcribeAudioWithGemini(
  audioBase64: string,
  mimeType: string,
  language: FarmProfile['language']
): Promise<string | null> {
  if (!audioBase64) return null;
  const languageName =
    language === 'rw' ? 'Kinyarwanda' : language === 'fr' ? 'French' : 'English';
  const result = await callGeminiContents(
    'You transcribe short voice questions from Rwandan farmers. ' +
      `They usually speak ${languageName}, but may mix Kinyarwanda, English and French. ` +
      'Return ONLY the exact words spoken, in the language spoken, with no translation, quotes or commentary. ' +
      'If the audio is silent or unintelligible, return an empty string.',
    [
      {
        role: 'user',
        parts: [
          { inline_data: { mime_type: mimeType, data: audioBase64 } },
          { text: 'Transcribe this recording.' },
        ],
      },
    ],
    300
  );
  const text = result?.text?.replace(/^["'“]|["'”]$/g, '').trim();
  return text ? text : null;
}

// ---------- Offline weather answers from the real 7-day forecast ----------

const DAY_ALIASES: string[][] = [
  ['sunday', 'dimanche', 'cyumweru'],
  ['monday', 'lundi', 'mbere'],
  ['tuesday', 'mardi', 'kabiri'],
  ['wednesday', 'mercredi', 'gatatu'],
  ['thursday', 'jeudi', 'kane'],
  ['friday', 'vendredi', 'gatanu'],
  ['saturday', 'samedi', 'gatandatu'],
];

/** Answers rain/weather questions for today, tomorrow, a named day or the week. Null if not a weather question. */
export function answerForecastQuestion(
  question: string,
  profile: FarmProfile,
  weather: WeatherData
): string | null {
  const q = question.toLowerCase();
  const isWeather =
    /(rain|weather|forecast|temperature|hot|cold|sun|storm|imvura|ikirere|iteganyagihe|ubushyuhe|izuba|pluie|météo|meteo|temps|pleuvoir|orage)/.test(q);
  if (!isWeather || weather.forecast.length === 0) return null;

  const lang = profile.language;
  const days = weather.forecast;
  const L = (en: string, rw: string, fr: string) => (lang === 'rw' ? rw : lang === 'fr' ? fr : en);

  const describe = (d: (typeof days)[number], label: string) => {
    const wet = d.rainChance >= 60 ? 'likely' : d.rainChance >= 30 ? 'possible' : 'unlikely';
    const tip =
      d.rainMm >= 20
        ? L(' Heavy rain: clear drainage channels and hold off on fertilizer.', ' Imvura nyinshi: siba imiringoti kandi utegereze gushyira ifumbire.', ' Forte pluie : dégagez les rigoles et reportez l’engrais.')
        : d.rainChance < 30
          ? L(' A good dry day for weeding.', ' Ni umunsi mwiza wo kubagara.', ' Bonne journée sèche pour désherber.')
          : '';
    return L(
      `${label} in ${profile.district}: rain is ${wet} (${d.rainChance}% chance, about ${d.rainMm}mm), ${d.tempMin}–${d.tempMax}°C.${tip}`,
      `${label} muri ${profile.district}: amahirwe y'imvura ni ${d.rainChance}% (hafi ${d.rainMm}mm), ubushyuhe ${d.tempMin}–${d.tempMax}°C.${tip}`,
      `${label} à ${profile.district} : ${d.rainChance}% de risque de pluie (environ ${d.rainMm}mm), ${d.tempMin}–${d.tempMax}°C.${tip}`
    );
  };

  // Which day is being asked about?
  if (/(tomorrow|ejo|demain)/.test(q) && days[1]) {
    return describe(days[1], L('Tomorrow', 'Ejo', 'Demain'));
  }
  const dayIdx = DAY_ALIASES.findIndex((aliases) => aliases.some((a) => q.includes(a)));
  if (dayIdx >= 0) {
    const hit = days.find((d) => new Date(`${d.date}T12:00:00`).getDay() === dayIdx);
    if (hit) return describe(hit, hit.dayLabel);
  }
  if (/(week|days|icyumweru|iminsi|semaine|jours)/.test(q)) {
    const wettest = [...days].sort((a, b) => b.rainMm - a.rainMm)[0];
    const driest = [...days].sort((a, b) => a.rainChance - b.rainChance)[0];
    const total = days.reduce((s, d) => s + d.rainMm, 0);
    return L(
      `This week in ${profile.district}: about ${total}mm of rain over ${weather.steadyRainDays} rainy days. Wettest: ${wettest.dayLabel} (${wettest.rainMm}mm). Driest: ${driest.dayLabel} (${driest.rainChance}%), best for weeding.`,
      `Iki cyumweru muri ${profile.district}: imvura ya hafi ${total}mm mu minsi ${weather.steadyRainDays}. Myinshi: ${wettest.dayLabel} (${wettest.rainMm}mm). Mike: ${driest.dayLabel} (${driest.rainChance}%), ni wo mwiza wo kubagara.`,
      `Cette semaine à ${profile.district} : environ ${total}mm de pluie sur ${weather.steadyRainDays} jours. Plus pluvieux : ${driest.dayLabel === wettest.dayLabel ? wettest.dayLabel : wettest.dayLabel} (${wettest.rainMm}mm). Plus sec : ${driest.dayLabel} (${driest.rainChance}%), idéal pour désherber.`
    );
  }
  return describe(days[0], L('Today', 'Uyu munsi', "Aujourd'hui"));
}
