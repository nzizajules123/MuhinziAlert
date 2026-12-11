/**
 * Background weather check. Runs while the app is closed (development/production
 * builds only; the OS decides the exact timing, roughly every 30+ minutes).
 *
 * It fetches the forecast, raises a phone notification for each NEW weather event,
 * and keeps the app-icon badge equal to: unseen alerts + farm tasks due today/overdue.
 *
 * This module must be imported at app start (root layout) so `defineTask`
 * runs in global scope, as expo-task-manager requires.
 */
import * as BackgroundTask from 'expo-background-task';
import * as TaskManager from 'expo-task-manager';
import { Platform } from 'react-native';

import { countDueTasks } from '@/services/farmTasks';
import { fetchFirebaseAlerts } from '@/services/firebase';
import { buildForecastAlerts } from '@/services/forecastAlerts';
import { fetchOutbreaks, outbreakAlerts } from '@/services/outbreaks';
import { announcementAlerts, fetchAnnouncements } from '@/services/community';
import {
  configureNotifications,
  presentAlertNotification,
  setAppBadge,
} from '@/services/notifications';
import {
  loadNotifiedAlertIds,
  loadProfile,
  loadSeenAlertIds,
  loadSettings,
  loadTasks,
  saveNotifiedAlertIds,
} from '@/services/storage';
import { fetchWeatherForDistrict } from '@/services/weather';
import { AlertItem, FarmProfile } from '@/types/app';

export const BACKGROUND_SYNC_TASK = 'muhinzi-background-weather-sync';

const supported = Platform.OS === 'android' || Platform.OS === 'ios';

/** Shared by the background task; returns the alerts it found. */
export async function runAlertSync(): Promise<AlertItem[]> {
  const stored = await loadProfile();
  if (!stored?.onboardingCompleted || !stored.district) return [];
  const profile = stored as FarmProfile;
  const settings = await loadSettings();

  const weather = await fetchWeatherForDistrict(
    profile.district,
    profile.sector ?? '',
    profile.language ?? 'en'
  );
  const [remote, outbreaks, announcements] = await Promise.all([
    fetchFirebaseAlerts(profile.district),
    fetchOutbreaks(profile).catch(() => ({ report: null })),
    fetchAnnouncements(profile).catch(() => []),
  ]);
  const alerts = [
    ...announcementAlerts(announcements, profile.language ?? 'en', profile.district),
    ...remote,
    ...outbreakAlerts(outbreaks.report, profile.language ?? 'en'),
    ...buildForecastAlerts(weather, profile.language ?? 'en', profile.district),
  ];

  const [notified, seen, tasks] = await Promise.all([
    loadNotifiedAlertIds(),
    loadSeenAlertIds(),
    loadTasks(),
  ]);

  const badge =
    alerts.filter((a) => !seen.includes(a.id)).length + countDueTasks(tasks);

  if (settings.weatherAlerts) {
    await configureNotifications();
    const fresh = alerts.filter(
      (a) =>
        !notified.includes(a.id) && (a.severity === 'danger' || a.severity === 'warning' || a.id.startsWith('ann-'))
    );
    for (const alert of fresh) {
      await presentAlertNotification(alert, badge);
    }
    await saveNotifiedAlertIds([...notified, ...alerts.map((a) => a.id)]);
  }

  await setAppBadge(badge);
  return alerts;
}

if (supported && !TaskManager.isTaskDefined(BACKGROUND_SYNC_TASK)) {
  TaskManager.defineTask(BACKGROUND_SYNC_TASK, async () => {
    try {
      await runAlertSync();
      return BackgroundTask.BackgroundTaskResult.Success;
    } catch {
      return BackgroundTask.BackgroundTaskResult.Failed;
    }
  });
}

/** Turns the periodic background check on or off. Safe to call repeatedly. */
export async function setBackgroundSyncEnabled(enabled: boolean): Promise<boolean> {
  if (!supported) return false;
  try {
    const status = await BackgroundTask.getStatusAsync();
    if (status !== BackgroundTask.BackgroundTaskStatus.Available) return false;
    const registered = await TaskManager.isTaskRegisteredAsync(BACKGROUND_SYNC_TASK);
    if (enabled && !registered) {
      await BackgroundTask.registerTaskAsync(BACKGROUND_SYNC_TASK, { minimumInterval: 30 });
    } else if (!enabled && registered) {
      await BackgroundTask.unregisterTaskAsync(BACKGROUND_SYNC_TASK);
    }
    return enabled;
  } catch {
    return false;
  }
}

export async function isBackgroundSyncAvailable(): Promise<boolean> {
  if (!supported) return false;
  try {
    return (await BackgroundTask.getStatusAsync()) === BackgroundTask.BackgroundTaskStatus.Available;
  } catch {
    return false;
  }
}
