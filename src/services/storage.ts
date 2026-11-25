import AsyncStorage from '@react-native-async-storage/async-storage';

import { AppSettings, ChatMessage, FarmProfile, FarmTask } from '@/types/app';

export const STORAGE_KEYS = {
  profile: 'muhinzi_farm_profile_v1',
  tasks: 'muhinzi_farm_tasks_v1',
  settings: 'muhinzi_settings_v1',
  seenAlerts: 'muhinzi_seen_alerts_v1',
  notifiedAlerts: 'muhinzi_notified_alerts_v1',
  chat: 'muhinzi_ai_chat_v1',
} as const;

export const DEFAULT_SETTINGS: AppSettings = {
  weatherAlerts: true,
  taskReminders: true,
  dailyBriefing: true,
  briefingHour: 6,
  backgroundRefresh: true,
  aiDetail: 'short',
  aiAutoSpeak: false,
  theme: 'system',
};

async function readJson<T>(key: string, fallback: T): Promise<T> {
  try {
    const raw = await AsyncStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

async function writeJson(key: string, value: unknown): Promise<void> {
  try {
    await AsyncStorage.setItem(key, JSON.stringify(value));
  } catch {
    // storage full or unavailable — keep running in memory
  }
}

export const loadProfile = () => readJson<Partial<FarmProfile> | null>(STORAGE_KEYS.profile, null);

export const loadTasks = () => readJson<FarmTask[]>(STORAGE_KEYS.tasks, []);
export const saveTasks = (tasks: FarmTask[]) => writeJson(STORAGE_KEYS.tasks, tasks);

export async function loadSettings(): Promise<AppSettings> {
  const stored = await readJson<Partial<AppSettings>>(STORAGE_KEYS.settings, {});
  return { ...DEFAULT_SETTINGS, ...stored };
}
export const saveSettings = (settings: AppSettings) => writeJson(STORAGE_KEYS.settings, settings);

/** Alert ids the farmer has already looked at in the Alerts tab (drives the badge). */
export const loadSeenAlertIds = () => readJson<string[]>(STORAGE_KEYS.seenAlerts, []);
export const saveSeenAlertIds = (ids: string[]) =>
  writeJson(STORAGE_KEYS.seenAlerts, ids.slice(-200));

/** Alert ids already pushed as a phone notification (so each event notifies once). */
export const loadNotifiedAlertIds = () => readJson<string[]>(STORAGE_KEYS.notifiedAlerts, []);
export const saveNotifiedAlertIds = (ids: string[]) =>
  writeJson(STORAGE_KEYS.notifiedAlerts, ids.slice(-200));

export const loadChat = () => readJson<ChatMessage[]>(STORAGE_KEYS.chat, []);
export const saveChat = (messages: ChatMessage[]) =>
  writeJson(STORAGE_KEYS.chat, messages.slice(-40));
export const clearChat = () => AsyncStorage.removeItem(STORAGE_KEYS.chat).catch(() => undefined);

// ---------- Long-term notes the assistant keeps about the farmer ----------

export interface FarmerNote {
  id: string;
  text: string;
  createdAt: string;
}

const NOTES_KEY = 'muhinzi_ai_notes_v1';

export const loadNotes = () => readJson<FarmerNote[]>(NOTES_KEY, []);

export async function addNote(text: string): Promise<FarmerNote> {
  const notes = await loadNotes();
  const note: FarmerNote = {
    id: `note-${Date.now().toString(36)}`,
    text: text.trim().slice(0, 200),
    createdAt: new Date().toISOString(),
  };
  await writeJson(NOTES_KEY, [...notes, note].slice(-40));
  return note;
}

export async function removeNote(idOrText: string): Promise<FarmerNote | null> {
  const notes = await loadNotes();
  const q = idOrText.toLowerCase();
  const hit = notes.find((n) => n.id === idOrText) ?? notes.find((n) => n.text.toLowerCase().includes(q));
  if (!hit) return null;
  await writeJson(NOTES_KEY, notes.filter((n) => n.id !== hit.id));
  return hit;
}

export const clearNotes = () => AsyncStorage.removeItem(NOTES_KEY).catch(() => undefined);
