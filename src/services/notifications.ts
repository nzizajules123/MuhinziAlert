import * as Notifications from 'expo-notifications';
import { AndroidImportance } from 'expo-notifications';
import { Platform } from 'react-native';

import { backendJson } from '@/services/backend';
import { getInstallId } from '@/services/community';
import { categoryLabel, formatDayLabel, taskReminderDate } from '@/services/farmTasks';
import { AlertItem, FarmProfile, FarmTask, LanguageCode } from '@/types/app';

/** Phone notifications and the app-icon badge exist only on Android/iOS. */
export const notificationsSupported = Platform.OS === 'android' || Platform.OS === 'ios';

export type NotificationPermission = 'granted' | 'denied' | 'undetermined' | 'unsupported';

const CHANNELS = {
  alerts: 'weather-alerts',
  tasks: 'task-reminders',
  briefing: 'daily-briefing',
} as const;

const BRIEFING_ID = 'muhinzi-daily-briefing';

const L = (lang: LanguageCode, en: string, rw: string, fr: string) =>
  lang === 'rw' ? rw : lang === 'fr' ? fr : en;

let configured = false;

/** Call once at startup (and inside the background task) before showing anything. */
export async function configureNotifications(): Promise<void> {
  if (!notificationsSupported || configured) return;
  configured = true;

  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: true,
    }),
  });

  if (Platform.OS === 'android') {
    try {
      await Notifications.setNotificationChannelAsync(CHANNELS.alerts, {
        name: 'Weather alerts',
        importance: AndroidImportance.HIGH,
        lightColor: '#1F5E24',
        vibrationPattern: [0, 250, 150, 250],
      });
      await Notifications.setNotificationChannelAsync(CHANNELS.tasks, {
        name: 'Farm task reminders',
        importance: AndroidImportance.DEFAULT,
      });
      await Notifications.setNotificationChannelAsync(CHANNELS.briefing, {
        name: 'Daily farm briefing',
        importance: AndroidImportance.DEFAULT,
      });
    } catch {
      // channels are best-effort
    }
  }
}

export async function getNotificationPermission(): Promise<NotificationPermission> {
  if (!notificationsSupported) return 'unsupported';
  try {
    const res = await Notifications.getPermissionsAsync();
    return res.granted ? 'granted' : res.canAskAgain === false ? 'denied' : res.status === 'denied' ? 'denied' : 'undetermined';
  } catch {
    return 'unsupported';
  }
}

export async function requestNotificationPermission(): Promise<NotificationPermission> {
  if (!notificationsSupported) return 'unsupported';
  try {
    await configureNotifications();
    const res = await Notifications.requestPermissionsAsync({
      ios: { allowAlert: true, allowBadge: true, allowSound: true },
    });
    return res.granted ? 'granted' : 'denied';
  } catch {
    return 'unsupported';
  }
}

/** Schedules a reminder at the task's time (or the morning of its day). Returns the id. */
export async function scheduleTaskReminder(
  task: FarmTask,
  lang: LanguageCode,
  defaultHour = 7
): Promise<string | undefined> {
  if (!notificationsSupported || task.done) return undefined;
  const when = taskReminderDate(task, defaultHour);
  if (when.getTime() <= Date.now() + 30_000) return undefined;
  try {
    return await Notifications.scheduleNotificationAsync({
      content: {
        title: `${categoryLabel(task.category, lang)}: ${task.title}`,
        body:
          task.notes ||
          L(
            lang,
            `Scheduled for ${formatDayLabel(task.date, lang)}${task.time ? ` at ${task.time}` : ''}. Tap to open your farm calendar.`,
            `Byateganyijwe ${formatDayLabel(task.date, lang)}${task.time ? ` saa ${task.time}` : ''}. Kanda urebe kalendari y'umurima.`,
            `Prévu ${formatDayLabel(task.date, lang)}${task.time ? ` à ${task.time}` : ''}. Touchez pour ouvrir le calendrier.`
          ),
        data: { url: task.link ?? '/calendar', taskId: task.id },
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date: when,
        channelId: CHANNELS.tasks,
      },
    });
  } catch {
    return undefined;
  }
}

export async function cancelNotification(id?: string): Promise<void> {
  if (!notificationsSupported || !id) return;
  try {
    await Notifications.cancelScheduledNotificationAsync(id);
  } catch {
    // already fired or removed
  }
}

export async function scheduleDailyBriefing(hour: number, lang: LanguageCode): Promise<void> {
  if (!notificationsSupported) return;
  await cancelDailyBriefing();
  try {
    await Notifications.scheduleNotificationAsync({
      identifier: BRIEFING_ID,
      content: {
        title: L(lang, 'Your farm briefing', "Amakuru y'umurima wawe", 'Votre point du matin'),
        body: L(
          lang,
          "Check today's rain forecast, alerts and the tasks on your farm calendar.",
          "Reba iteganyagihe ry'uyu munsi, imiburo n'imirimo iri kuri kalendari yawe.",
          "Consultez la météo du jour, les alertes et les tâches de votre calendrier."
        ),
        data: { url: '/' },
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DAILY,
        hour,
        minute: 0,
        channelId: CHANNELS.briefing,
      },
    });
  } catch {
    // ignore
  }
}

export async function cancelDailyBriefing(): Promise<void> {
  await cancelNotification(BRIEFING_ID);
}

/** Shows a weather alert right now (used by the background task and on refresh). */
export async function presentAlertNotification(alert: AlertItem, badge?: number): Promise<void> {
  if (!notificationsSupported) return;
  try {
    await Notifications.scheduleNotificationAsync({
      content: {
        title: alert.title,
        body: alert.message,
        data: { url: alert.link ?? '/alerts', alertId: alert.id },
        ...(typeof badge === 'number' ? { badge } : {}),
      },
      trigger: Platform.OS === 'android' ? { channelId: CHANNELS.alerts } : null,
    });
  } catch {
    // ignore
  }
}

/** Sets the number shown on the app icon (0 clears it). */
export async function setAppBadge(count: number): Promise<void> {
  if (!notificationsSupported) return;
  try {
    await Notifications.setBadgeCountAsync(Math.max(0, count));
  } catch {
    // some Android launchers do not support badges
  }
}

export async function sendTestNotification(lang: LanguageCode): Promise<boolean> {
  if (!notificationsSupported) return false;
  try {
    await configureNotifications();
    await Notifications.scheduleNotificationAsync({
      content: {
        title: 'MuhinziAlert',
        body: L(
          lang,
          'Notifications are working. You will get weather alerts and task reminders here.',
          "Ubutumwa burakora. Uzajya ubona imiburo y'ikirere n'ibyibutsa hano.",
          'Les notifications fonctionnent. Vous recevrez ici alertes et rappels.'
        ),
        data: { url: '/settings' },
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
        seconds: 3,
        channelId: CHANNELS.alerts,
      },
    });
    return true;
  } catch {
    return false;
  }
}

let lastRegisteredPushKey = '';

/**
 * Registers this Android device's native Firebase Cloud Messaging (FCM) push token
 * with the MuhinziAlert backend so heavy-rain alerts and admin announcements arrive
 * instantly as free push notifications even when the app is closed.
 */
export async function registerFcmPushToken(profile: Pick<FarmProfile, 'district' | 'crops' | 'language'>): Promise<boolean> {
  if (Platform.OS !== 'android') return false;
  try {
    const permission = await getNotificationPermission();
    if (permission !== 'granted') return false;

    await configureNotifications();
    const tokenObj = await Notifications.getDevicePushTokenAsync();
    const token = typeof tokenObj?.data === 'string' ? tokenObj.data.trim() : '';
    if (!token) return false;

    const key = `${token}|${profile.district}|${profile.crops.join(',')}|${profile.language}`;
    if (key === lastRegisteredPushKey) return true;

    const device = await getInstallId();
    const res = await backendJson<{ ok?: boolean }>(
      '/push/register',
      {
        method: 'POST',
        body: JSON.stringify({
          device,
          token,
          district: profile.district,
          crops: profile.crops,
          language: profile.language,
          platform: Platform.OS,
        }),
      },
      12000
    );
    if (res?.ok) {
      lastRegisteredPushKey = key;
      return true;
    }
    return false;
  } catch {
    // Fails silently in Expo Go or if google-services.json isn't bundled yet
    return false;
  }
}
