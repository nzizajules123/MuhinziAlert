/**
 * Client for the MuhinziAlert Railway backend. AI (Gemini), voice (ElevenLabs),
 * Live voice tokens and SMS go through it so no secret keys ship in the app.
 */

const DEFAULT_BACKEND = 'https://muhinzialert-ussd-production.up.railway.app';

export const BACKEND_URL = (process.env.EXPO_PUBLIC_BACKEND_URL?.trim() || DEFAULT_BACKEND).replace(/\/+$/, '');
const APP_KEY = process.env.EXPO_PUBLIC_APP_KEY?.trim() ?? '';

export function isBackendConfigured(): boolean {
  return BACKEND_URL.startsWith('http');
}

/** fetch() against the backend with the app key and a timeout. */
export async function backendFetch(
  path: string,
  init: RequestInit & { timeoutMs?: number } = {}
): Promise<Response> {
  const { timeoutMs = 20000, headers, ...rest } = init;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(`${BACKEND_URL}${path}`, {
      ...rest,
      headers: {
        ...(rest.body && typeof rest.body === 'string' ? { 'Content-Type': 'application/json' } : {}),
        ...(APP_KEY ? { 'x-app-key': APP_KEY } : {}),
        ...(headers as Record<string, string> | undefined),
      },
      signal: controller.signal,
    });
  } finally {
    clearTimeout(timer);
  }
}

export async function backendJson<T>(path: string, body?: unknown, timeoutMs?: number): Promise<T | null> {
  try {
    const res = await backendFetch(path, {
      method: body === undefined ? 'GET' : 'POST',
      body: body === undefined ? undefined : JSON.stringify(body),
      timeoutMs,
    });
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  }
}

export interface BackendStatus {
  online: boolean;
  gemini: boolean;
  elevenlabs: boolean;
  live: boolean;
  /** Voice that reads answers aloud: ElevenLabs, else Gemini's prebuilt voice (e.g. Kore) */
  voice: 'elevenlabs' | 'gemini' | null;
  voiceName: string;
}

let statusCache: BackendStatus | null = null;
let statusPromise: Promise<BackendStatus> | null = null;

/** Which services the backend has keys for (cached for the session). */
export function getBackendStatus(refresh = false): Promise<BackendStatus> {
  if (statusCache && !refresh) return Promise.resolve(statusCache);
  if (statusPromise && !refresh) return statusPromise;
  statusPromise = backendJson<Omit<BackendStatus, 'online'>>('/ai/status', undefined, 8000).then((s) => {
    statusCache = s
      ? {
          online: true,
          gemini: !!s.gemini,
          elevenlabs: !!s.elevenlabs,
          live: !!s.live,
          voice: s.voice ?? (s.elevenlabs ? 'elevenlabs' : s.gemini ? 'gemini' : null),
          voiceName: s.voiceName || (s.elevenlabs ? 'ElevenLabs' : 'Kore'),
        }
      : { online: false, gemini: false, elevenlabs: false, live: false, voice: null, voiceName: '' };
    statusPromise = null;
    return statusCache;
  });
  return statusPromise;
}

/** Last known status without waiting (optimistic until checked). */
export function cachedBackendStatus(): BackendStatus {
  return statusCache ?? { online: true, gemini: true, elevenlabs: false, live: true, voice: 'gemini', voiceName: 'Kore' };
}

/** Ask the backend to send the welcome SMS (it writes the text and checks the farmer). */
export async function subscribeToSms(phone: string): Promise<boolean> {
  const res = await backendJson<{ ok: boolean }>('/sms/subscribe', { phone }, 15000);
  return Boolean(res?.ok);
}
