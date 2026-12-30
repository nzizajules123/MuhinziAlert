import AsyncStorage from '@react-native-async-storage/async-storage';
import { AppState } from 'react-native';
import { flushProfile, queueProfile } from '@/services/profileSync';
import { isOnline, onReconnect } from '@/services/connectivity';
import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';

import { subscribeToSms } from '@/services/backend';
import { setBackgroundSyncEnabled } from '@/services/backgroundSync';
import { countDueTasks, newTaskId, sortTasks } from '@/services/farmTasks';
import {
  fetchFirebaseAlerts,
  isFirebaseConfigured,
  registerUssdFarmerInFirebase,
} from '@/services/firebase';
import { buildForecastAlerts } from '@/services/forecastAlerts';
import { resetToolData } from '@/services/toolData';
import { fetchOutbreaks, OutbreakReport, outbreakAlerts } from '@/services/outbreaks';
import { announcementAlerts, fetchAnnouncements } from '@/services/community';
import {
  cancelDailyBriefing,
  cancelNotification,
  configureNotifications,
  getNotificationPermission,
  NotificationPermission,
  registerFcmPushToken,
  requestNotificationPermission,
  scheduleDailyBriefing,
  scheduleTaskReminder,
  setAppBadge,
} from '@/services/notifications';
import {
  clearChat,
  DEFAULT_SETTINGS,
  loadNotifiedAlertIds,
  loadSeenAlertIds,
  loadSettings,
  loadTasks,
  saveNotifiedAlertIds,
  saveSeenAlertIds,
  saveSettings,
  saveTasks,
  STORAGE_KEYS,
} from '@/services/storage';
import { speakAloud, stopAloud } from '@/services/voicePlayer';
import { fetchWeatherForDistrict, getFallbackWeather } from '@/services/weather';
import {
  AlertItem,
  AppSettings,
  CropId,
  FarmProfile,
  FarmTask,
  LanguageCode,
  WeatherData,
} from '@/types/app';

const DEFAULT_PROFILE: FarmProfile = {
  id: 'farmer-local-default',
  language: 'en',
  province: 'North',
  district: 'Musanze',
  sector: 'Muhoza',
  cell: 'Cyabararika',
  village: 'Buhuye',
  crops: ['maize', 'beans'],
  phoneNumber: '',
  smsEnabled: true,
  source: 'mobile',
  onboardingCompleted: false,
  updatedAt: new Date().toISOString(),
};

export type TaskDraft = Omit<FarmTask, 'id' | 'done' | 'createdAt' | 'source' | 'notificationId'> & {
  source?: FarmTask['source'];
};

interface AppContextValue {
  profile: FarmProfile;
  isHydrated: boolean;
  weather: WeatherData;
  isLoadingWeather: boolean;
  alerts: AlertItem[];
  /** Diseases reported by neighbours in the farmer's district (last 3 weeks) */
  outbreaks: OutbreakReport | null;
  activeNotification: AlertItem | null;
  dismissNotification: () => void;
  showWeatherNotification: () => void;
  notchVisible: boolean;
  notchExpanded: boolean;
  setNotchExpanded: (expanded: boolean) => void;
  toggleNotchVisible: () => void;
  isSpeaking: boolean;
  speakText: (text: string) => void;
  stopSpeaking: () => void;
  updateProfile: (patch: Partial<FarmProfile>, options?: { deferSync?: boolean }) => Promise<{ synced: boolean; error?: string }>;
  completeOnboarding: (patch?: Partial<FarmProfile>) => Promise<{ synced: boolean; error?: string }>;
  syncUssdRegistration: (phoneNumber: string) => Promise<{ synced: boolean; docId: string; error?: string }>;
  refreshWeatherAndAlerts: () => Promise<void>;
  firebaseReady: boolean;

  // Farm calendar
  tasks: FarmTask[];
  getTasks: () => FarmTask[];
  addTasks: (drafts: TaskDraft[]) => Promise<FarmTask[]>;
  updateTask: (id: string, patch: Partial<TaskDraft>) => Promise<FarmTask | null>;
  toggleTaskDone: (id: string, done?: boolean) => Promise<FarmTask | null>;
  deleteTask: (id: string) => Promise<FarmTask | null>;
  clearCompletedTasks: () => Promise<number>;

  // Settings, notifications, badge
  settings: AppSettings;
  updateSettings: (patch: Partial<AppSettings>) => Promise<void>;
  notificationPermission: NotificationPermission;
  requestNotifications: () => Promise<NotificationPermission>;
  unseenAlertCount: number;
  dueTaskCount: number;
  badgeCount: number;
  markAlertsSeen: () => void;
  clearChatHistory: () => Promise<void>;
  resetApp: () => Promise<void>;
}

// Preserve Context identity across Expo Web / Metro Fast Refresh
const globalForContext = globalThis as typeof globalThis & {
  __MUHINZI_APP_CONTEXT__?: React.Context<AppContextValue | null>;
};

const AppContext =
  globalForContext.__MUHINZI_APP_CONTEXT__ ??
  (globalForContext.__MUHINZI_APP_CONTEXT__ = createContext<AppContextValue | null>(null));

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [profile, setProfile] = useState<FarmProfile>(DEFAULT_PROFILE);
  const [isHydrated, setIsHydrated] = useState(false);
  const [weather, setWeather] = useState<WeatherData>(() =>
    getFallbackWeather(DEFAULT_PROFILE.district, DEFAULT_PROFILE.sector, DEFAULT_PROFILE.language)
  );
  const [isLoadingWeather, setIsLoadingWeather] = useState(false);
  const [alerts, setAlerts] = useState<AlertItem[]>([]);
  const [outbreaks, setOutbreaks] = useState<OutbreakReport | null>(null);
  const [activeNotification, setActiveNotification] = useState<AlertItem | null>(null);
  const [notchVisible, setNotchVisible] = useState(false);
  const [notchExpanded, setNotchExpanded] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);

  const [tasks, setTasks] = useState<FarmTask[]>([]);
  const tasksRef = useRef<FarmTask[]>([]);
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);
  const settingsRef = useRef<AppSettings>(DEFAULT_SETTINGS);
  const profileRef = useRef<FarmProfile>(DEFAULT_PROFILE);
  const [seenAlertIds, setSeenAlertIds] = useState<string[]>([]);
  const [notificationPermission, setNotificationPermission] =
    useState<NotificationPermission>('undetermined');

  useEffect(() => {
    profileRef.current = profile;
  }, [profile]);

  // Hydrate everything saved on the device
  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const [raw, storedTasks, storedSettings, seen] = await Promise.all([
          AsyncStorage.getItem(STORAGE_KEYS.profile),
          loadTasks(),
          loadSettings(),
          loadSeenAlertIds(),
        ]);
        if (!mounted) return;
        if (raw) {
          const parsed = JSON.parse(raw) as Partial<FarmProfile>;
          setProfile((prev) => ({ ...prev, ...parsed }));
        }
        tasksRef.current = sortTasks(storedTasks);
        setTasks(tasksRef.current);
        settingsRef.current = storedSettings;
        setSettings(storedSettings);
        setSeenAlertIds(seen);

        await configureNotifications();
        const permission = await getNotificationPermission();
        if (mounted) setNotificationPermission(permission);
      } catch {
        // use defaults
      } finally {
        if (mounted) setIsHydrated(true);
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);

  // ---------- Weather + alerts ----------

  const refreshWeatherAndAlerts = useCallback(async () => {
    setIsLoadingWeather(true);
    try {
      const nextWeather = await fetchWeatherForDistrict(
        profile.district,
        profile.sector,
        profile.language
      );
      setWeather(nextWeather);

      const [remoteAlerts, outbreak, announcements] = await Promise.all([
        fetchFirebaseAlerts(profile.district),
        fetchOutbreaks({ ...profileRef.current, district: profile.district, sector: profile.sector }).catch(() => ({
          report: null,
        })),
        fetchAnnouncements({ ...profileRef.current, district: profile.district }).catch(() => []),
      ]);
      setOutbreaks(outbreak.report);
      const localAlerts = buildForecastAlerts(nextWeather, profile.language, profile.district);
      const nextAlerts = [
        ...announcementAlerts(announcements, profile.language, profile.district),
        ...remoteAlerts,
        ...outbreakAlerts(outbreak.report, profile.language),
        ...localAlerts,
      ];
      setAlerts(nextAlerts);

      // App is open: surface a brand-new danger alert in-app and mark everything as
      // notified so the background task does not push it again.
      const notified = await loadNotifiedAlertIds();
      // Weather danger or a new announcement from the MuhinziAlert team
      const freshDanger = nextAlerts.find(
        (a) => (a.severity === 'danger' || a.id.startsWith('ann-')) && !notified.includes(a.id)
      );
      if (freshDanger && settingsRef.current.weatherAlerts) {
        setActiveNotification(freshDanger);
      }
      await saveNotifiedAlertIds([...notified, ...nextAlerts.map((a) => a.id)]);
    } finally {
      setIsLoadingWeather(false);
    }
  }, [profile.district, profile.sector, profile.language]);

  useEffect(() => {
    if (isHydrated) {
      void Promise.resolve().then(refreshWeatherAndAlerts).catch(() => undefined);
    }
  }, [isHydrated, refreshWeatherAndAlerts]);

  // ---------- Profile ----------

  const persistProfile = useCallback(async (next: FarmProfile, deferSync = false) => {
    setProfile(next);
    await AsyncStorage.setItem(STORAGE_KEYS.profile, JSON.stringify(next));
    await queueProfile(next);
    if (deferSync || !isOnline()) {
      if (isOnline()) flushProfile().catch(() => undefined);
      return { synced: false, docId: next.id };
    }
    return { synced: await flushProfile(), docId: next.id };
  }, []);

  useEffect(() => {
    if (!isHydrated) return;
    const retry = () => { if (isOnline()) flushProfile().catch(() => undefined); };
    retry();
    const unsubscribe = onReconnect(retry);
    const subscription = AppState.addEventListener('change', state => { if (state === 'active') retry(); });
    const timer = setInterval(retry, 60000);
    return () => { unsubscribe(); subscription.remove(); clearInterval(timer); };
  }, [isHydrated]);

  const updateProfile = useCallback(
    async (patch: Partial<FarmProfile>, options?: { deferSync?: boolean }) => {
      const next: FarmProfile = {
        ...profile,
        ...patch,
        updatedAt: new Date().toISOString(),
      };
      const res = await persistProfile(next, options?.deferSync);
      // SMS just turned on (or number changed while on): the backend sends a welcome SMS.
      const smsTurnedOn = patch.smsEnabled === true && !profile.smsEnabled;
      const numberChanged = patch.phoneNumber !== undefined && patch.phoneNumber !== profile.phoneNumber;
      if (res.synced && next.smsEnabled && next.phoneNumber && (smsTurnedOn || numberChanged)) {
        subscribeToSms(next.phoneNumber).catch(() => undefined);
      }
      return res;
    },
    [profile, persistProfile]
  );

  const requestNotifications = useCallback(async () => {
    const result = await requestNotificationPermission();
    setNotificationPermission(result);
    if (result === 'granted') {
      registerFcmPushToken(profileRef.current).catch(() => undefined);
    }
    return result;
  }, []);

  // Keep this Android device's FCM push token synced with its district, crops, and language.
  useEffect(() => {
    if (!isHydrated || notificationPermission !== 'granted') return;
    registerFcmPushToken(profile).catch(() => undefined);
  }, [isHydrated, notificationPermission, profile]);

  const completeOnboarding = useCallback(
    async (patch?: Partial<FarmProfile>) => {
      const next: FarmProfile = {
        ...profile,
        ...patch,
        onboardingCompleted: true,
        updatedAt: new Date().toISOString(),
      };
      const res = await persistProfile(next);
      // Ask once, right after setup, so alerts and reminders can reach the farmer.
      if (notificationPermission === 'undetermined') {
        requestNotifications();
      }
      return res;
    },
    [profile, persistProfile, notificationPermission, requestNotifications]
  );

  const syncUssdRegistration = useCallback(
    async (phoneNumber: string) => {
      const res = await registerUssdFarmerInFirebase({
        phoneNumber,
        province: profile.province,
        district: profile.district,
        sector: profile.sector,
        cell: profile.cell,
        village: profile.village,
        crops: profile.crops as CropId[],
        language: profile.language as LanguageCode,
      });
      await updateProfile({ phoneNumber, smsEnabled: true });
      return res;
    },
    [profile, updateProfile]
  );

  // ---------- Farm tasks ----------

  const commitTasks = useCallback((next: FarmTask[]) => {
    tasksRef.current = sortTasks(next);
    setTasks(tasksRef.current);
    saveTasks(tasksRef.current);
  }, []);

  const withReminder = useCallback(async (task: FarmTask): Promise<FarmTask> => {
    if (!settingsRef.current.taskReminders || task.done) return { ...task, notificationId: undefined };
    const notificationId = await scheduleTaskReminder(task, profileRef.current.language);
    return { ...task, notificationId };
  }, []);

  const getTasks = useCallback(() => tasksRef.current, []);

  const addTasks = useCallback(
    async (drafts: TaskDraft[]) => {
      const created: FarmTask[] = [];
      for (const draft of drafts) {
        const base: FarmTask = {
          ...draft,
          id: newTaskId(),
          source: draft.source ?? 'user',
          done: false,
          createdAt: new Date().toISOString(),
        };
        created.push(await withReminder(base));
      }
      commitTasks([...tasksRef.current, ...created]);
      return created;
    },
    [commitTasks, withReminder]
  );

  const updateTask = useCallback(
    async (id: string, patch: Partial<TaskDraft>) => {
      const current = tasksRef.current.find((t) => t.id === id);
      if (!current) return null;
      await cancelNotification(current.notificationId);
      const next = await withReminder({ ...current, ...patch });
      commitTasks(tasksRef.current.map((t) => (t.id === id ? next : t)));
      return next;
    },
    [commitTasks, withReminder]
  );

  const toggleTaskDone = useCallback(
    async (id: string, done?: boolean) => {
      const current = tasksRef.current.find((t) => t.id === id);
      if (!current) return null;
      const nextDone = done ?? !current.done;
      await cancelNotification(current.notificationId);
      const next = await withReminder({ ...current, done: nextDone });
      commitTasks(tasksRef.current.map((t) => (t.id === id ? next : t)));
      return next;
    },
    [commitTasks, withReminder]
  );

  const deleteTask = useCallback(
    async (id: string) => {
      const current = tasksRef.current.find((t) => t.id === id);
      if (!current) return null;
      await cancelNotification(current.notificationId);
      commitTasks(tasksRef.current.filter((t) => t.id !== id));
      return current;
    },
    [commitTasks]
  );

  const clearCompletedTasks = useCallback(async () => {
    const done = tasksRef.current.filter((t) => t.done);
    commitTasks(tasksRef.current.filter((t) => !t.done));
    return done.length;
  }, [commitTasks]);

  // ---------- Settings ----------

  const applySideEffects = useCallback(
    async (next: AppSettings, prev: AppSettings | null) => {
      const lang = profileRef.current.language;
      if (!prev || prev.dailyBriefing !== next.dailyBriefing || prev.briefingHour !== next.briefingHour) {
        if (next.dailyBriefing) await scheduleDailyBriefing(next.briefingHour, lang);
        else await cancelDailyBriefing();
      }
      if (!prev || prev.backgroundRefresh !== next.backgroundRefresh) {
        await setBackgroundSyncEnabled(next.backgroundRefresh);
      }
      if (prev && prev.taskReminders !== next.taskReminders) {
        const updated: FarmTask[] = [];
        for (const task of tasksRef.current) {
          await cancelNotification(task.notificationId);
          updated.push(
            next.taskReminders && !task.done
              ? { ...task, notificationId: await scheduleTaskReminder(task, lang) }
              : { ...task, notificationId: undefined }
          );
        }
        commitTasks(updated);
      }
    },
    [commitTasks]
  );

  const updateSettings = useCallback(
    async (patch: Partial<AppSettings>) => {
      const prev = settingsRef.current;
      const next = { ...prev, ...patch };
      settingsRef.current = next;
      setSettings(next);
      await saveSettings(next);
      await applySideEffects(next, prev);
    },
    [applySideEffects]
  );

  // Apply schedules once after hydration (e.g. register the background task on first run)
  useEffect(() => {
    if (isHydrated && profile.onboardingCompleted) {
      applySideEffects(settingsRef.current, null);
    }
  }, [isHydrated, profile.onboardingCompleted, profile.language, applySideEffects]);

  // ---------- Badge ----------

  const unseenAlertCount = useMemo(
    () => alerts.filter((a) => !seenAlertIds.includes(a.id)).length,
    [alerts, seenAlertIds]
  );
  const dueTaskCount = useMemo(() => countDueTasks(tasks), [tasks]);
  const badgeCount = unseenAlertCount + dueTaskCount;

  useEffect(() => {
    if (isHydrated) setAppBadge(badgeCount);
  }, [isHydrated, badgeCount]);

  const markAlertsSeen = useCallback(() => {
    setSeenAlertIds((prev) => {
      const missing = alerts.map((a) => a.id).filter((id) => !prev.includes(id));
      if (missing.length === 0) return prev;
      const next = [...prev, ...missing];
      saveSeenAlertIds(next);
      return next;
    });
  }, [alerts]);

  // ---------- Misc ----------

  const clearChatHistory = useCallback(async () => {
    await clearChat();
  }, []);

  const resetApp = useCallback(async () => {
    for (const task of tasksRef.current) await cancelNotification(task.notificationId);
    await cancelDailyBriefing();
    await setBackgroundSyncEnabled(false);
    await AsyncStorage.multiRemove(Object.values(STORAGE_KEYS));
    await resetToolData();
    commitTasks([]);
    settingsRef.current = DEFAULT_SETTINGS;
    setSettings(DEFAULT_SETTINGS);
    setSeenAlertIds([]);
    setProfile({ ...DEFAULT_PROFILE, updatedAt: new Date().toISOString() });
    await setAppBadge(0);
  }, [commitTasks]);

  const dismissNotification = useCallback(() => {
    setActiveNotification(null);
  }, []);

  const showWeatherNotification = useCallback(() => {
    const top = alerts.find((a) => a.severity === 'danger') ?? alerts[0];
    if (top) setActiveNotification(top);
  }, [alerts]);

  const toggleNotchVisible = useCallback(() => {
    setNotchVisible((v) => {
      const next = !v;
      if (!next) {
        setNotchExpanded(false);
      }
      return next;
    });
  }, []);

  const stopSpeaking = useCallback(() => {
    stopAloud();
    setIsSpeaking(false);
  }, []);

  // Reads text with the server voice (ElevenLabs or Gemini "Kore"), never the phone's voice.
  const speakText = useCallback(
    (text: string) => {
      if (isSpeaking) {
        stopAloud();
        setIsSpeaking(false);
        return;
      }
      setIsSpeaking(true);
      speakAloud(text, profile.language, () => setIsSpeaking(false)).then((ok) => {
        if (!ok) setIsSpeaking(false);
      });
    },
    [isSpeaking, profile.language]
  );

  return (
    <AppContext.Provider
      value={{
        profile,
        isHydrated,
        weather,
        isLoadingWeather,
        alerts,
        outbreaks,
        activeNotification,
        dismissNotification,
        showWeatherNotification,
        notchVisible,
        notchExpanded,
        setNotchExpanded,
        toggleNotchVisible,
        isSpeaking,
        speakText,
        stopSpeaking,
        updateProfile,
        completeOnboarding,
        syncUssdRegistration,
        refreshWeatherAndAlerts,
        firebaseReady: isFirebaseConfigured(),
        tasks,
        getTasks,
        addTasks,
        updateTask,
        toggleTaskDone,
        deleteTask,
        clearCompletedTasks,
        settings,
        updateSettings,
        notificationPermission,
        requestNotifications,
        unseenAlertCount,
        dueTaskCount,
        badgeCount,
        markAlertsSeen,
        clearChatHistory,
        resetApp,
      }}>
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) {
    throw new Error('useApp must be used inside AppProvider');
  }
  return ctx;
}
