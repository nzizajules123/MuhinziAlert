import { useEffect, useRef } from 'react';

import { t } from '@/constants/i18n';
import { useApp } from '@/context/AppContext';
import { ChatContext } from '@/services/chatPipeline';
import { useOnline } from '@/services/connectivity';
import { processQueue, useQueue } from '@/services/offlineQueue';

/** Invisible helper: when the phone is back online, sends chat messages and photos that were waiting. */
export function OfflineQueueRunner() {
  const online = useOnline();
  const queue = useQueue();
  const { isHydrated, profile, weather, alerts, settings, getTasks, addTasks, toggleTaskDone, deleteTask, updateTask } = useApp();

  const ctx = useRef<ChatContext | null>(null);
  useEffect(() => {
    ctx.current = {
      profile,
      weather,
      alerts,
      detail: settings.aiDetail,
      tools: { getTasks, addTasks, toggleTaskDone, deleteTask, updateTask },
    };
  });

  useEffect(() => {
    if (!online || !isHydrated || queue.length === 0 || !ctx.current) return;
    processQueue(ctx.current, t(profile.language).newChat).catch(() => undefined);
  }, [online, isHydrated, queue.length, profile.language]);

  return null;
}
