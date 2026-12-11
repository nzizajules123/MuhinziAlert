/**
 * Messages and plant photos sent without internet wait here (saved on the phone) and are
 * answered automatically once the phone is back online.
 */
import { answerPhoto, answerQuestion, ChatContext } from '@/services/chatPipeline';
import { isOnline } from '@/services/connectivity';
import { followUpStore } from '@/services/followUps';
import { createPersistedStore } from '@/services/persistedStore';
import { PlantPhoto } from '@/services/plantDoctor';
import { chatTitle, loadSessions, saveSession } from '@/services/storage';
import { ChatMessage } from '@/types/app';

export interface QueueItem {
  id: string;
  chatId: string;
  kind: 'question' | 'photo';
  /** The farmer's message as shown in the chat (pending: true) */
  userMessage: ChatMessage;
  photo?: PlantPhoto;
  note?: string;
  followUpId?: string;
  createdAt: string;
}

export const queueStore = createPersistedStore<QueueItem[]>('muhinzi_offline_queue_v1', []);
export const useQueue = queueStore.useStore;

export async function enqueue(item: Omit<QueueItem, 'id' | 'createdAt'>): Promise<void> {
  const full: QueueItem = {
    ...item,
    // The preview copy of the photo is already in the chat; keep only what's needed to send it
    photo: item.photo ? { ...item.photo, uri: '' } : undefined,
    id: `q-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    createdAt: new Date().toISOString(),
  };
  await queueStore.set((q) => [...q, full].slice(-20));
}

export interface QueueResult {
  chatId: string;
  userMessageId: string;
  userPatch: Partial<ChatMessage>;
  replies: ChatMessage[];
}

const handlers = new Set<(r: QueueResult) => boolean>();

/** The open chat screen applies results for its conversation itself (return true = handled). */
export function onQueueResult(handler: (r: QueueResult) => boolean): () => void {
  handlers.add(handler);
  return () => {
    handlers.delete(handler);
  };
}

async function applyToSavedChat(r: QueueResult, fallbackTitle: string) {
  const sessions = await loadSessions();
  const now = new Date().toISOString();
  const session = sessions.find((s) => s.id === r.chatId);
  const messages = session ? [...session.messages] : [];
  const idx = messages.findIndex((m) => m.id === r.userMessageId);
  if (idx >= 0) messages[idx] = { ...messages[idx], ...r.userPatch };
  messages.push(...r.replies);
  await saveSession({
    id: r.chatId,
    title: chatTitle(messages, fallbackTitle),
    createdAt: session?.createdAt ?? now,
    updatedAt: now,
    messages,
  });
}

let running = false;

/** Sends everything that is waiting, oldest first. Stops if the internet drops again. */
export async function processQueue(ctx: ChatContext, fallbackTitle = 'Chat'): Promise<number> {
  if (running) return 0;
  running = true;
  let done = 0;
  const answeredByChat = new Map<string, ChatMessage[]>();
  try {
    while (isOnline()) {
      const [item] = await queueStore.load();
      if (!item) break;

      let result: QueueResult | null = null;
      if (item.kind === 'question') {
        const sessions = await loadSessions();
        const saved = sessions.find((s) => s.id === item.chatId)?.messages ?? [];
        const at = saved.findIndex((m) => m.id === item.userMessage.id);
        const before = at >= 0 ? saved.slice(0, at) : saved;
        const history = [...before, ...(answeredByChat.get(item.chatId) ?? [])];
        const reply = await answerQuestion(item.userMessage.text, history, ctx);
        if (!isOnline()) break; // answered by the offline helper: try again when online
        result = { chatId: item.chatId, userMessageId: item.userMessage.id, userPatch: { pending: false }, replies: [reply] };
      } else if (item.photo) {
        const followUp = item.followUpId ? followUpStore.get().find((f) => f.id === item.followUpId) : null;
        const answer = await answerPhoto({ photo: item.photo, note: item.note, chatId: item.chatId, ctx, followUp });
        if (!answer.diagnosis && !isOnline()) break;
        result = {
          chatId: item.chatId,
          userMessageId: item.userMessage.id,
          userPatch: { pending: false, ...(answer.imageUrl ? { imageUrl: answer.imageUrl } : {}) },
          replies: [answer.reply],
        };
      }

      if (result) {
        answeredByChat.set(item.chatId, [...(answeredByChat.get(item.chatId) ?? []), item.userMessage, ...result.replies]);
        const handled = [...handlers].some((h) => h(result));
        if (!handled) await applyToSavedChat(result, fallbackTitle);
        done += 1;
      }
      await queueStore.set((q) => q.filter((x) => x.id !== item.id));
    }
  } finally {
    running = false;
  }
  return done;
}
