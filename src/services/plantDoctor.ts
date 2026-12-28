/**
 * AI plant doctor: photo → resized JPEG → ImgBB (via backend) + Gemini vision diagnosis
 * → saved to Firestore `plantScans` with the image URL.
 */
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';
import { addDoc, collection, serverTimestamp } from 'firebase/firestore';
import { Platform } from 'react-native';

import { getCropDisplayName } from '@/constants/i18n';
import { backendJson } from '@/services/backend';
import { computeFarmTelemetry } from '@/services/climateIntelligence';
import { farmerIdOf, getDb } from '@/services/firebase';
import { requestGemini } from '@/services/gemini';
import { outbreakKey, weekId } from '@/services/weeks';
import { FarmProfile, PlantDiagnosis, WeatherData } from '@/types/app';

export interface PlantPhoto {
  uri: string;
  base64: string;
  /** image/jpeg after resizing; the original type (e.g. image/heic) when resizing wasn't possible */
  mimeType: string;
  width: number;
  height: number;
}

// Original photos sent without resizing must stay reasonably small for upload + AI.
const MAX_ORIGINAL_BYTES = 7 * 1024 * 1024;
const AI_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/heic', 'image/heif'];

export interface UploadedImage {
  url: string;
  displayUrl: string;
  thumbUrl: string;
  mediumUrl: string;
}

const MAX_SIDE = 1024;

// Vision models in order: the lighter model answers fastest under load; fall back to the others.
const VISION_MODELS = ['gemini-3.1-flash-lite', 'gemini-flash-latest', 'gemini-flash-lite-latest', 'gemini-3.8-flash'];
const VISION_TIMEOUT_MS = 80000;

/** Takes a photo or picks one from the gallery, then resizes + compresses it. Null if cancelled. */
export async function pickPlantPhoto(source: 'camera' | 'library'): Promise<PlantPhoto | null | 'denied'> {
  if (source === 'camera') {
    const perm = await ImagePicker.requestCameraPermissionsAsync();
    if (!perm.granted) return 'denied';
  }
  const options: ImagePicker.ImagePickerOptions = {
    mediaTypes: ['images'],
    quality: 0.9,
    allowsEditing: false,
    // Keep the original's data too, as a fallback when it can't be resized (e.g. HEIC in Chrome)
    base64: true,
  };
  const result =
    source === 'camera' ? await ImagePicker.launchCameraAsync(options) : await ImagePicker.launchImageLibraryAsync(options);
  if (result.canceled || !result.assets?.[0]) return null;

  const asset = result.assets[0];

  // 1) Normal path: resize to ~1024px JPEG (fast upload, small AI request)
  try {
    const landscape = asset.width >= asset.height;
    const ctx = ImageManipulator.manipulate(asset.uri);
    if (Math.max(asset.width, asset.height) > MAX_SIDE) {
      ctx.resize(landscape ? { width: MAX_SIDE, height: null } : { width: null, height: MAX_SIDE });
    }
    const rendered = await ctx.renderAsync();
    const saved = await rendered.saveAsync({ compress: 0.72, format: SaveFormat.JPEG, base64: true });
    const base64 = (saved.base64 ?? '').replace(/^data:image\/[\w.+-]+;base64,/, '');
    if (base64) {
      // On web the manipulator returns a temporary blob: URL that it revokes when the image is
      // released, so the chat would show a broken image. A data: URI never expires.
      const uri = Platform.OS === 'web' ? `data:image/jpeg;base64,${base64}` : saved.uri;
      return { uri, base64, mimeType: 'image/jpeg', width: saved.width, height: saved.height };
    }
  } catch (err) {
    // Browsers can't decode some formats (iPhone HEIC photos in Chrome, very large images…)
    console.warn('[PlantDoctor] resize failed, using the original photo', err);
  }

  // 2) Fallback: send the original photo as it is (Gemini reads JPEG, PNG, WebP and HEIC)
  const fromUri = asset.uri.startsWith('data:') ? asset.uri.slice(asset.uri.indexOf(',') + 1) : '';
  const base64 = (asset.base64 ?? fromUri).replace(/^data:image\/[\w.+-]+;base64,/, '');
  const mimeType = (
    asset.mimeType ||
    asset.uri.match(/^data:(image\/[\w.+-]+);/)?.[1] ||
    (asset.fileName?.toLowerCase().match(/\.hei[cf]$/) ? 'image/heic' : 'image/jpeg')
  ).toLowerCase();
  if (!base64) throw new Error('could not read the photo');
  if ((base64.length * 3) / 4 > MAX_ORIGINAL_BYTES) throw new Error('photo too large');
  if (!AI_IMAGE_TYPES.includes(mimeType)) throw new Error(`unsupported photo type ${mimeType}`);
  const uri = Platform.OS === 'web' ? `data:${mimeType};base64,${base64}` : asset.uri;
  return { uri, base64, mimeType, width: asset.width, height: asset.height };
}

/** Uploads the photo to ImgBB through the backend. Null when the server has no ImgBB key or fails. */
export async function uploadPlantPhoto(photo: PlantPhoto): Promise<UploadedImage | null> {
  return backendJson<UploadedImage>('/images/upload', { imageBase64: photo.base64, name: `plant-${Date.now()}` }, 45000);
}

// ---------- Gemini vision diagnosis ----------

const DIAGNOSIS_SCHEMA = {
  type: 'OBJECT',
  properties: {
    plant: { type: 'STRING' },
    healthy: { type: 'BOOLEAN' },
    problem: { type: 'STRING' },
    kind: { type: 'STRING', enum: ['fungal', 'bacterial', 'viral', 'pest', 'nutrient', 'water', 'healthy', 'unknown'] },
    confidence: { type: 'STRING', enum: ['low', 'medium', 'high'] },
    severity: { type: 'STRING', enum: ['low', 'medium', 'high'] },
    summary: { type: 'STRING' },
    symptoms: { type: 'ARRAY', items: { type: 'STRING' } },
    causes: { type: 'ARRAY', items: { type: 'STRING' } },
    treatment: {
      type: 'OBJECT',
      properties: {
        now: { type: 'ARRAY', items: { type: 'STRING' } },
        organic: { type: 'ARRAY', items: { type: 'STRING' } },
        chemical: { type: 'ARRAY', items: { type: 'STRING' } },
        prevention: { type: 'ARRAY', items: { type: 'STRING' } },
      },
      required: ['now', 'organic', 'chemical', 'prevention'],
    },
    seekHelp: { type: 'STRING' },
    unclear: { type: 'BOOLEAN' },
    problemKey: { type: 'STRING' },
    progress: { type: 'STRING', enum: ['better', 'same', 'worse', 'unknown'] },
    progressNote: { type: 'STRING' },
  },
  required: ['plant', 'healthy', 'problem', 'problemKey', 'kind', 'confidence', 'severity', 'summary', 'symptoms', 'causes', 'treatment', 'seekHelp'],
};

const strList = (v: unknown, max = 5) =>
  (Array.isArray(v) ? v : []).filter((x) => typeof x === 'string' && x.trim()).map((x) => String(x).trim()).slice(0, max);

function normalize(raw: Record<string, unknown>): PlantDiagnosis | null {
  if (!raw || typeof raw.summary !== 'string') return null;
  const t = (raw.treatment ?? {}) as Record<string, unknown>;
  const pick = <T extends string>(v: unknown, allowed: readonly T[], fallback: T): T =>
    allowed.includes(v as T) ? (v as T) : fallback;
  return {
    plant: String(raw.plant || '').trim() || '—',
    healthy: Boolean(raw.healthy),
    problem: String(raw.problem || '').trim() || '—',
    kind: pick(raw.kind, ['fungal', 'bacterial', 'viral', 'pest', 'nutrient', 'water', 'healthy', 'unknown'] as const, 'unknown'),
    confidence: pick(raw.confidence, ['low', 'medium', 'high'] as const, 'low'),
    severity: pick(raw.severity, ['low', 'medium', 'high'] as const, 'medium'),
    summary: String(raw.summary).trim(),
    symptoms: strList(raw.symptoms),
    causes: strList(raw.causes),
    treatment: {
      now: strList(t.now),
      organic: strList(t.organic),
      chemical: strList(t.chemical, 4),
      prevention: strList(t.prevention),
    },
    seekHelp: String(raw.seekHelp || '').trim(),
    unclear: Boolean(raw.unclear),
    problemKey: String(raw.problemKey || '').trim().toLowerCase().slice(0, 60) || undefined,
    progress: pick(raw.progress, ['better', 'same', 'worse', 'unknown'] as const, 'unknown'),
    progressNote: String(raw.progressNote || '').trim() || undefined,
  };
}

/** Sends the photo to Gemini (through the backend) and returns a structured diagnosis. */
export async function diagnosePlant(params: {
  photo: PlantPhoto;
  profile: FarmProfile;
  weather: WeatherData;
  note?: string;
  domain?: 'crop' | 'livestock' | 'tree';
  /** Follow-up check: the earlier diagnosis of the same plant/animal/tree, to say if it is getting better */
  previous?: { diagnosis: PlantDiagnosis; date: string };
}): Promise<PlantDiagnosis | null> {
  const { photo, profile, weather, note, previous, domain = 'crop' } = params;
  const telemetry = computeFarmTelemetry(profile.district, weather, profile.language);
  const languageName = profile.language === 'rw' ? 'Kinyarwanda' : profile.language === 'fr' ? 'French' : 'English';
  const crops = profile.crops.map((c) => getCropDisplayName(c, 'en')).join(', ');

  const domainSystem =
    domain === 'livestock'
      ? `You are a veterinary first-aid assistant helping livestock farmers (aborozi) in Rwanda. ` +
        `SAFETY RULES: Provide preliminary first-aid, hygiene, isolation, and hydration steps ONLY. ` +
        `NEVER prescribe restricted drugs, antibiotics, or exact medication dosages, and NEVER claim to replace a licensed veterinarian. ` +
        `Always recommend contacting the local Sector Veterinary Officer urgently for severe signs (fever, sudden death, lesions, breathing trouble, abortion). ` +
        `Consider diseases common in Rwanda (Foot-and-Mouth Disease, Rift Valley Fever, Newcastle disease, African swine fever, mastitis, ticks, worms). ` +
        `Put the animal species in the "plant" field. `
      : domain === 'tree'
        ? `You are an agroforestry and tree health specialist helping farmers in Rwanda. ` +
          `Examine leaves, bark, trunk/stem, roots, or fruit in the photo for fungal rot, borers, nutrient deficiencies, drought stress, or slope erosion damage. ` +
          `Put the tree species in the "plant" field. `
        : `You are an expert plant pathologist and agronomist helping smallholder farmers in Rwanda. ` +
          `Crops grown: ${crops}. ` +
          `Consider diseases common in Rwanda (e.g. bean anthracnose, angular leaf spot, maize streak virus, maize lethal necrosis, ` +
          `fall armyworm, northern leaf blight, potato late blight, bacterial wilt, cassava mosaic and brown streak disease). `;

  const system =
    domainSystem +
    `Farm: ${profile.district} district (${telemetry.zone.name.en}, ${telemetry.zone.altitude}). ` +
    `Current weather: ${weather.temperature}°C, ${weather.rainChance}% rain chance, ${telemetry.cumulativeRainMm}mm over 7 days, ` +
    `season: ${telemetry.seasonName}, disease pressure: ${telemetry.diseaseRiskLabel}. ` +
    `Be honest about uncertainty: if the photo is blurry or unclear, set unclear=true and confidence=low, and explain what photo to take instead. ` +
    `Also set problemKey to the short common English name of the problem in lowercase ("healthy" if healthy, "unknown" if unclear), always in English. ` +
    (previous
      ? `FOLLOW-UP CHECK: on ${previous.date} this was diagnosed with "${previous.diagnosis.problem}" ` +
        `(severity ${previous.diagnosis.severity}; symptoms: ${previous.diagnosis.symptoms.join('; ')}). ` +
        `Compare the new photo with that: set progress to better, same or worse (unknown if you can't tell), ` +
        `and progressNote to one or two sentences on what changed and what to do next. `
      : 'Set progress to unknown and leave progressNote empty. ') +
    `Short, clear sentences. Write every text field in ${languageName}, except problemKey.`;

  const payload = {
    system_instruction: { parts: [{ text: system }] },
    contents: [
      {
        role: 'user',
        parts: [
          { inline_data: { mime_type: photo.mimeType, data: photo.base64 } },
          {
            text:
              note?.trim() ||
              (domain === 'livestock'
                ? 'What first-aid steps should I take for this animal and should I call a vet?'
                : domain === 'tree'
                  ? 'What is affecting this tree and how can I care for it?'
                  : 'What is wrong with this plant and how do I cure it?'),
          },
        ],
      },
    ],
    generationConfig: {
      temperature: 0.2,
      maxOutputTokens: 1800,
      responseMimeType: 'application/json',
      responseSchema: DIAGNOSIS_SCHEMA,
    },
  };

  for (const model of VISION_MODELS) {
    const data = await requestGemini(model, payload, VISION_TIMEOUT_MS);
    const text = (data?.candidates?.[0]?.content?.parts ?? [])
      .map((p: { text?: string; thought?: boolean }) => (typeof p.text === 'string' && !p.thought ? p.text : ''))
      .join('')
      .trim();
    if (!text) continue;
    try {
      const parsed = normalize(JSON.parse(text.replace(/^```json\s*/i, '').replace(/```$/i, '').trim()));
      if (parsed) return parsed;
    } catch {
      // try the next model
    }
  }
  return null;
}

/** Saves the scan (image URL + diagnosis) to Firestore `plantScans`. Returns the doc id or null. */
export async function savePlantScan(params: {
  profile: FarmProfile;
  image: UploadedImage;
  diagnosis: PlantDiagnosis;
  chatId: string;
  domain?: 'crop' | 'livestock' | 'tree';
}): Promise<string | null> {
  const db = getDb();
  if (!db) return null;
  const { profile, image, diagnosis, chatId, domain = 'crop' } = params;
  try {
    const now = new Date();
    const ref = await addDoc(collection(db, 'plantScans'), {
      domain,
      farmerId: farmerIdOf(profile),
      district: profile.district,
      sector: profile.sector,
      crops: profile.crops,
      language: profile.language,
      chatId,
      imageUrl: image.url,
      displayUrl: image.displayUrl,
      thumbUrl: image.thumbUrl,
      plant: diagnosis.plant,
      subject: diagnosis.plant,
      problem: diagnosis.problem,
      // Groups reports from neighbours for disease alerts ("<district>|<week>")
      problemKey: diagnosis.problemKey || diagnosis.problem.toLowerCase(),
      weekId: weekId(now),
      outbreakKey: outbreakKey(profile.district, now),
      createdAtIso: now.toISOString(),
      unclear: Boolean(diagnosis.unclear),
      kind: diagnosis.kind,
      healthy: diagnosis.healthy,
      confidence: diagnosis.confidence,
      severity: diagnosis.severity,
      diagnosis,
      createdAt: serverTimestamp(),
    });
    return ref.id;
  } catch {
    return null;
  }
}

/** Plain-text version of a diagnosis (chat history for follow-up questions, read aloud). */
export function diagnosisToText(d: PlantDiagnosis, lang: FarmProfile['language']): string {
  const L = (en: string, rw: string, fr: string) => (lang === 'rw' ? rw : lang === 'fr' ? fr : en);
  const lines = [
    `${L('Plant', 'Igihingwa', 'Plante')}: ${d.plant}. ${L('Problem', 'Ikibazo', 'Problème')}: ${d.problem}.`,
    d.summary,
  ];
  if (d.progress && d.progress !== 'unknown') {
    const word =
      d.progress === 'better' ? L('Getting better', 'Biragenda bikira', "En voie d'amélioration") : d.progress === 'worse' ? L('Getting worse', 'Birarushaho kuba bibi', "S'aggrave") : L('No change yet', 'Nta cyahindutse', 'Pas de changement');
    lines.splice(1, 0, `${L('Since the last check', 'Kuva ubushize', 'Depuis le dernier contrôle')}: ${word}. ${d.progressNote ?? ''}`.trim());
  }
  if (d.treatment.now.length) lines.push(`${L('Do today', 'Kora uyu munsi', "Aujourd'hui")}: ${d.treatment.now.join('; ')}.`);
  if (d.treatment.organic.length) lines.push(`${L('Organic', 'Bitarimo imiti', 'Bio')}: ${d.treatment.organic.join('; ')}.`);
  if (d.treatment.chemical.length) lines.push(`${L('Chemical', 'Imiti', 'Chimique')}: ${d.treatment.chemical.join('; ')}.`);
  if (d.treatment.prevention.length) lines.push(`${L('Prevention', 'Kwirinda', 'Prévention')}: ${d.treatment.prevention.join('; ')}.`);
  return lines.join('\n');
}
