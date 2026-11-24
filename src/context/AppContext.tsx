import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Speech from 'expo-speech';
import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';

import {
  fetchFirebaseAlerts,
  isFirebaseConfigured,
  registerUssdFarmerInFirebase,
  saveFarmerToFirebase,
} from '@/services/firebase';
import {
  buildLocalWeatherAlerts,
  fetchWeatherForDistrict,
  getFallbackWeather,
} from '@/services/weather';
import { AlertItem, CropId, FarmProfile, LanguageCode, WeatherData } from '@/types/app';

const PROFILE_STORAGE_KEY = 'muhinzi_farm_profile_v1';

const DEFAULT_PROFILE: FarmProfile = {
  id: 'farmer-local-default',
  language: 'en',
  province: 'North',
  district: 'Musanze',
  sector: 'Muhoza',
  cell: 'Cyabararika',
  village: 'Buhuye',
  crops: ['maize', 'beans'],
  phoneNumber: '+250 788 412 090',
  smsEnabled: true,
  source: 'mobile',
  onboardingCompleted: false,
  updatedAt: new Date().toISOString(),
};

interface AppContextValue {
  profile: FarmProfile;
  isHydrated: boolean;
  weather: WeatherData;
  isLoadingWeather: boolean;
  alerts: AlertItem[];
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
  updateProfile: (patch: Partial<FarmProfile>) => Promise<{ synced: boolean; error?: string }>;
  completeOnboarding: (patch?: Partial<FarmProfile>) => Promise<{ synced: boolean; error?: string }>;
  syncUssdRegistration: (phoneNumber: string) => Promise<{ synced: boolean; docId: string; error?: string }>;
  refreshWeatherAndAlerts: () => Promise<void>;
  firebaseReady: boolean;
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
  const [alerts, setAlerts] = useState<AlertItem[]>(() =>
    buildLocalWeatherAlerts(
      getFallbackWeather(DEFAULT_PROFILE.district, DEFAULT_PROFILE.sector, DEFAULT_PROFILE.language),
      DEFAULT_PROFILE.language
    )
  );
  const [activeNotification, setActiveNotification] = useState<AlertItem | null>(null);
  const [notchVisible, setNotchVisible] = useState(false);
  const [notchExpanded, setNotchExpanded] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);

  // Hydrate saved profile on startup
  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const raw = await AsyncStorage.getItem(PROFILE_STORAGE_KEY);
        if (raw && mounted) {
          const parsed = JSON.parse(raw) as Partial<FarmProfile>;
          setProfile((prev) => ({ ...prev, ...parsed }));
        }
      } catch {
        // use defaults
      } finally {
        if (mounted) {
          setIsHydrated(true);
        }
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);

  const refreshWeatherAndAlerts = useCallback(async () => {
    setIsLoadingWeather(true);
    try {
      const nextWeather = await fetchWeatherForDistrict(
        profile.district,
        profile.sector,
        profile.language
      );
      setWeather(nextWeather);

      const [remoteAlerts] = await Promise.all([fetchFirebaseAlerts(profile.district)]);
      const localAlerts = buildLocalWeatherAlerts(nextWeather, profile.language);
      setAlerts(remoteAlerts.length > 0 ? [...remoteAlerts, ...localAlerts] : localAlerts);
    } finally {
      setIsLoadingWeather(false);
    }
  }, [profile.district, profile.sector, profile.language]);

  useEffect(() => {
    if (isHydrated) {
      refreshWeatherAndAlerts();
    }
  }, [isHydrated, refreshWeatherAndAlerts]);

  const persistProfile = useCallback(async (next: FarmProfile) => {
    setProfile(next);
    await AsyncStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(next));
    return saveFarmerToFirebase(next);
  }, []);

  const updateProfile = useCallback(
    async (patch: Partial<FarmProfile>) => {
      const next: FarmProfile = {
        ...profile,
        ...patch,
        updatedAt: new Date().toISOString(),
      };
      return persistProfile(next);
    },
    [profile, persistProfile]
  );

  const completeOnboarding = useCallback(
    async (patch?: Partial<FarmProfile>) => {
      const next: FarmProfile = {
        ...profile,
        ...patch,
        onboardingCompleted: true,
        updatedAt: new Date().toISOString(),
      };
      return persistProfile(next);
    },
    [profile, persistProfile]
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

  const dismissNotification = useCallback(() => {
    setActiveNotification(null);
  }, []);

  const showWeatherNotification = useCallback(() => {
    const storm = alerts.find((a) => a.severity === 'danger') ?? alerts[0];
    if (storm) {
      setActiveNotification({
        ...storm,
        title:
          profile.language === 'rw'
            ? `Imvura Nyinshi Nijoro — ${profile.district}`
            : profile.language === 'fr'
              ? `Forte Pluie Ce Soir — ${profile.district}`
              : `Heavy Rain Tonight — ${profile.district}`,
        message:
          profile.language === 'rw'
            ? `Imvura ya ${storm.rainMm ?? 25}mm iteganyijwe nyuma ya saa mbiri z'ijoro. Rinda ingemwe z'ibishyimbo kandi usibe imiringoti.`
            : profile.language === 'fr'
              ? `${storm.rainMm ?? 25}mm de pluie attendus après 20h00. Couvrez les jeunes pousses de haricots et dégagez les drains.`
              : `${storm.rainMm ?? 25}mm rainfall expected after 8:00 PM. Cover young bean seedlings and clear field drainage channels.`,
      });
    }
  }, [alerts, profile.district, profile.language]);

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
    Speech.stop();
    setIsSpeaking(false);
  }, []);

  const speakText = useCallback(
    (text: string) => {
      if (isSpeaking) {
        Speech.stop();
        setIsSpeaking(false);
        return;
      }
      const speechLang =
        profile.language === 'fr' ? 'fr-FR' : profile.language === 'rw' ? 'rw-RW' : 'en-US';
      setIsSpeaking(true);
      Speech.speak(text, {
        language: speechLang,
        rate: 0.94,
        onDone: () => setIsSpeaking(false),
        onStopped: () => setIsSpeaking(false),
        onError: () => setIsSpeaking(false),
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
