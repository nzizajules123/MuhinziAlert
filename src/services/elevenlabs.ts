/**
 * Spoken answers, through the MuhinziAlert backend (no keys in the app).
 * The backend uses ElevenLabs when configured, otherwise Gemini's prebuilt "Kore"
 * voice. The phone's built-in voice is never used.
 *  - synthesizeSpeech(): text -> playable audio URI
 *  - transcribeSpeech(): recorded audio -> text (ElevenLabs Scribe), a fallback to Gemini
 */
import { File, Paths } from 'expo-file-system';
import { Platform } from 'react-native';

import { backendFetch, backendJson, cachedBackendStatus, getBackendStatus } from '@/services/backend';
import { LanguageCode } from '@/types/app';

/** True when the backend reads answers with ElevenLabs (else Gemini's voice). */
export function isElevenLabsConfigured(): boolean {
  return cachedBackendStatus().elevenlabs;
}

export async function checkElevenLabs(): Promise<boolean> {
  return (await getBackendStatus()).elevenlabs;
}

/** Name of the voice that reads answers aloud ("ElevenLabs", "Kore", …). */
export async function voiceName(): Promise<string> {
  const status = await getBackendStatus();
  return status.voice ? status.voiceName : '';
}

/** Removes markdown/bullets so the voice reads naturally. */
export function cleanForSpeech(text: string): string {
  return text
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/[*_#`>]+/g, '')
    .replace(/^\s*[-•]\s+/gm, '')
    .replace(/\[(.*?)\]\(.*?\)/g, '$1')
    .replace(/\s+\n/g, '\n')
    .trim()
    .slice(0, 2400);
}

let lastWebUrl: string | null = null;
let fileCounter = 0;

/** Converts text to speech with the server's voice. Returns a playable URI, or null. */
export async function synthesizeSpeech(text: string, lang: LanguageCode): Promise<string | null> {
  const clean = cleanForSpeech(text);
  if (!clean) return null;

  try {
    const res = await backendFetch('/ai/tts', {
      method: 'POST',
      body: JSON.stringify({ text: clean, lang }),
      timeoutMs: 30000,
    });
    if (!res.ok) return null;
    const isWav = (res.headers.get('content-type') || '').includes('wav');

    if (Platform.OS === 'web') {
      if (lastWebUrl) URL.revokeObjectURL(lastWebUrl);
      lastWebUrl = URL.createObjectURL(await res.blob());
      return lastWebUrl;
    }

    const bytes = new Uint8Array(await res.arrayBuffer());
    // Rotate a few file names so a playing file is never overwritten.
    const file = new File(Paths.cache, `muhinzi-voice-${fileCounter++ % 4}.${isWav ? 'wav' : 'mp3'}`);
    if (file.exists) file.delete();
    file.create();
    await file.write(bytes);
    return file.uri;
  } catch {
    return null;
  }
}

/** Transcribes a recording (base64) with ElevenLabs Scribe via the backend. */
export async function transcribeSpeech(
  audioBase64: string,
  mimeType: string,
  lang: LanguageCode
): Promise<string | null> {
  if (!audioBase64 || !(await checkElevenLabs())) return null;
  const res = await backendJson<{ text?: string }>('/ai/stt', { audioBase64, mimeType, lang }, 30000);
  const text = res?.text?.trim();
  return text ? text : null;
}
