/**
 * Plant doctor follow-ups: 3 days after a diagnosis the farmer is reminded to take a new photo
 * of the same plant, and the AI says whether the treatment is working.
 */
import { addDaysISO, todayISO } from '@/services/farmTasks';
import { createPersistedStore } from '@/services/persistedStore';
import { PlantDiagnosis } from '@/types/app';

export const FOLLOW_UP_DAYS = 3;

export interface FollowUp {
  id: string;
  chatId: string;
  /** Calendar task that carries the reminder */
  taskId?: string;
  plant: string;
  problem: string;
  imageUrl?: string;
  /** YYYY-MM-DD of the diagnosis */
  diagnosedOn: string;
  /** YYYY-MM-DD when to take the new photo */
  dueDate: string;
  status: 'open' | 'done';
  result?: PlantDiagnosis['progress'];
  previous: PlantDiagnosis;
}

export const followUpStore = createPersistedStore<FollowUp[]>('muhinzi_followups_v1', []);
export const useFollowUps = followUpStore.useStore;

export function needsFollowUp(d: PlantDiagnosis): boolean {
  return !d.healthy && !d.unclear;
}

export async function createFollowUp(input: {
  chatId: string;
  diagnosis: PlantDiagnosis;
  imageUrl?: string;
}): Promise<FollowUp> {
  const today = todayISO();
  const item: FollowUp = {
    id: `fu-${Date.now().toString(36)}`,
    chatId: input.chatId,
    plant: input.diagnosis.plant,
    problem: input.diagnosis.problem,
    imageUrl: input.imageUrl,
    diagnosedOn: today,
    dueDate: addDaysISO(today, FOLLOW_UP_DAYS),
    status: 'open',
    previous: input.diagnosis,
  };
  // One open follow-up per chat: a new diagnosis replaces the old one
  await followUpStore.set((list) => [item, ...list.filter((f) => !(f.chatId === input.chatId && f.status === 'open'))].slice(0, 30));
  return item;
}

export const setFollowUpTask = (id: string, taskId: string) =>
  followUpStore.set((list) => list.map((f) => (f.id === id ? { ...f, taskId } : f)));

export const completeFollowUp = (id: string, result: FollowUp['result']) =>
  followUpStore.set((list) => list.map((f) => (f.id === id ? { ...f, status: 'done', result } : f)));

export const dismissFollowUp = (id: string) => followUpStore.set((list) => list.filter((f) => f.id !== id));

/** Open follow-ups whose day has come. */
export function dueFollowUps(list: FollowUp[], today = todayISO()): FollowUp[] {
  return list.filter((f) => f.status === 'open' && f.dueDate <= today);
}
