import AsyncStorage from '@react-native-async-storage/async-storage';

import { AppSettings, ChatMessage, ChatSession, FarmProfile, FarmTask } from '@/types/app';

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
/** Deletes every saved AI conversation. */
export const clearChat = () =>
  AsyncStorage.multiRemove([STORAGE_KEYS.chat, SESSIONS_KEY, ACTIVE_CHAT_KEY]).catch(() => undefined);

// ---------- Multiple AI conversations ----------

const SESSIONS_KEY = 'muhinzi_ai_chats_v2';
const ACTIVE_CHAT_KEY = 'muhinzi_ai_active_chat_v2';
const MAX_SESSIONS = 30;
const MAX_MESSAGES_PER_SESSION = 80;

export function newChatId(): string {
  return `chat-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

/** Short title from the first farmer message (or the plant problem for a photo chat). */
export function chatTitle(messages: ChatMessage[], fallback: string): string {
  const firstScan = messages.find((m) => m.diagnosis);
  if (firstScan?.diagnosis) return `📷 ${firstScan.diagnosis.problem}`.slice(0, 48);
  const firstUser = messages.find((m) => m.role === 'user' && m.text.trim());
  if (!firstUser) return fallback;
  const t = firstUser.text.trim().replace(/s+/g, ' ');
  return t.length > 44 ? `${t.slice(0, 44)}…` : t;
}

/** All conversations, newest first. Moves the old single chat into the first conversation once. */
export async function loadSessions(): Promise<ChatSession[]> {
  const sessions = await readJson<ChatSession[]>(SESSIONS_KEY, []);
  if (sessions.length === 0) {
    const legacy = await readJson<ChatMessage[]>(STORAGE_KEYS.chat, []);
    if (legacy.length > 0) {
      const now = new Date().toISOString();
      const migrated: ChatSession = {
        id: newChatId(),
        title: chatTitle(legacy, 'Chat'),
        createdAt: now,
        updatedAt: now,
        messages: legacy,
      };
      await writeJson(SESSIONS_KEY, [migrated]);
      await AsyncStorage.removeItem(STORAGE_KEYS.chat).catch(() => undefined);
      return [migrated];
    }
  }
  return [...sessions].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}

/** Creates or updates a conversation (empty ones aren't stored). */
export async function saveSession(session: ChatSession): Promise<void> {
  if (session.messages.length === 0) return;
  const sessions = await readJson<ChatSession[]>(SESSIONS_KEY, []);
  const trimmed: ChatSession = {
    ...session,
    messages: session.messages.slice(-MAX_MESSAGES_PER_SESSION).map((m) =>
      // Temporary photo links (web data:/blob: URIs) are large or expire; keep only the hosted ImgBB URL
      m.imageUri && /^(data|blob):/.test(m.imageUri) ? { ...m, imageUri: undefined } : m
    ),
  };
  const next = [trimmed, ...sessions.filter((s) => s.id !== session.id)]
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
    .slice(0, MAX_SESSIONS);
  await writeJson(SESSIONS_KEY, next);
}

export async function deleteSession(id: string): Promise<void> {
  const sessions = await readJson<ChatSession[]>(SESSIONS_KEY, []);
  await writeJson(SESSIONS_KEY, sessions.filter((s) => s.id !== id));
}

export const loadActiveChatId = () => readJson<string | null>(ACTIVE_CHAT_KEY, null);
export const saveActiveChatId = (id: string | null) => writeJson(ACTIVE_CHAT_KEY, id);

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
