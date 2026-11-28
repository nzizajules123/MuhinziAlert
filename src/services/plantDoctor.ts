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
import { getDb, normalizeRwandaPhone } from '@/services/firebase';
import { requestGemini } from '@/services/gemini';
import { FarmProfile, PlantDiagnosis, WeatherData } from '@/types/app';

export interface PlantPhoto {
  uri: string;
  base64: string;
  width: number;
  height: number;
}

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
  const options: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], quality: 0.9, allowsEditing: false };
  const result =
    source === 'camera' ? await ImagePicker.launchCameraAsync(options) : await ImagePicker.launchImageLibraryAsync(options);
  if (result.canceled || !result.assets?.[0]) return null;

  const asset = result.assets[0];
  const landscape = asset.width >= asset.height;
  const ctx = ImageManipulator.manipulate(asset.uri);
  if (Math.max(asset.width, asset.height) > MAX_SIDE) {
    ctx.resize(landscape ? { width: MAX_SIDE, height: null } : { width: null, height: MAX_SIDE });
  }
  const rendered = await ctx.renderAsync();
  const saved = await rendered.saveAsync({ compress: 0.72, format: SaveFormat.JPEG, base64: true });
  const base64 = (saved.base64 ?? '').replace(/^data:image\/\w+;base64,/, '');
  if (!base64) throw new Error('could not read the photo');
  // On web the manipulator returns a temporary blob: URL that it revokes when the image is
  // released, so the chat would show a broken image. A data: URI never expires.
  const uri = Platform.OS === 'web' ? `data:image/jpeg;base64,${base64}` : saved.uri;
  return { uri, base64, width: saved.width, height: saved.height };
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
  },
  required: ['plant', 'healthy', 'problem', 'kind', 'confidence', 'severity', 'summary', 'symptoms', 'causes', 'treatment', 'seekHelp'],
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
  };
}

/** Sends the photo to Gemini (through the backend) and returns a structured diagnosis. */
export async function diagnosePlant(params: {
  photo: PlantPhoto;
  profile: FarmProfile;
  weather: WeatherData;
  note?: string;
}): Promise<PlantDiagnosis | null> {
  const { photo, profile, weather, note } = params;
  const telemetry = computeFarmTelemetry(profile.district, weather, profile.language);
  const languageName = profile.language === 'rw' ? 'Kinyarwanda' : profile.language === 'fr' ? 'French' : 'English';
  const crops = profile.crops.map((c) => getCropDisplayName(c, 'en')).join(', ');

  const system =
    `You are an expert plant pathologist and agronomist helping smallholder farmers in Rwanda. ` +
    `Farm: ${profile.district} district (${telemetry.zone.name.en}, ${telemetry.zone.altitude}), crops grown: ${crops}. ` +
    `Current weather: ${weather.temperature}°C, ${weather.rainChance}% rain chance, ${telemetry.cumulativeRainMm}mm over 7 days, ` +
    `season: ${telemetry.seasonName}, disease pressure: ${telemetry.diseaseRiskLabel}. ` +
    `Look carefully at the photo and identify the plant and any disease, pest damage, nutrient deficiency or water stress. ` +
    `Consider diseases common in Rwanda (e.g. bean anthracnose, angular leaf spot, maize streak virus, maize lethal necrosis, ` +
    `fall armyworm, northern leaf blight, potato late blight, bacterial wilt, cassava mosaic and brown streak disease). ` +
    `Be honest about uncertainty: if the photo is blurry, not a plant, or the cause is unclear, set unclear=true and confidence=low, and explain what photo to take instead. ` +
    `Give practical, affordable steps a Rwandan smallholder can do: what to do today, organic/cultural options, and chemical options ` +
    `with the active ingredient, a safety note (protective gear, follow the label, pre-harvest interval) and no exact brand claims. ` +
    `Short, clear sentences. Write every text field in ${languageName}.`;

  const payload = {
    system_instruction: { parts: [{ text: system }] },
    contents: [
      {
        role: 'user',
        parts: [
          { inline_data: { mime_type: 'image/jpeg', data: photo.base64 } },
          { text: note?.trim() ? `Farmer's note: ${note.trim()}` : 'What is wrong with this plant and how do I cure it?' },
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
}): Promise<string | null> {
  const db = getDb();
  if (!db) return null;
  const { profile, image, diagnosis, chatId } = params;
  const phone = normalizeRwandaPhone(profile.phoneNumber || '');
  try {
    const ref = await addDoc(collection(db, 'plantScans'), {
      farmerId: phone && phone.length >= 12 ? phone : profile.id,
      district: profile.district,
      sector: profile.sector,
      crops: profile.crops,
      language: profile.language,
      chatId,
      imageUrl: image.url,
      displayUrl: image.displayUrl,
      thumbUrl: image.thumbUrl,
      plant: diagnosis.plant,
      problem: diagnosis.problem,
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
  if (d.treatment.now.length) lines.push(`${L('Do today', 'Kora uyu munsi', "Aujourd'hui")}: ${d.treatment.now.join('; ')}.`);
  if (d.treatment.organic.length) lines.push(`${L('Organic', 'Bitarimo imiti', 'Bio')}: ${d.treatment.organic.join('; ')}.`);
  if (d.treatment.chemical.length) lines.push(`${L('Chemical', 'Imiti', 'Chimique')}: ${d.treatment.chemical.join('; ')}.`);
  if (d.treatment.prevention.length) lines.push(`${L('Prevention', 'Kwirinda', 'Prévention')}: ${d.treatment.prevention.join('; ')}.`);
  return lines.join('\n');
}
