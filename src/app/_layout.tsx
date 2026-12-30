// Must load first so the background task is defined in global scope.
import '@/services/backgroundSync';

import * as Notifications from '@/services/nativeNotifications';
import type { NotificationResponse } from 'expo-notifications';
import { Stack, useRouter } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import React, { useEffect } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { InstallAppToast } from '@/components/muhinzi/InstallAppToast';
import { WelcomeBack } from '@/components/muhinzi/WelcomeBack';
import { OfflineQueueRunner } from '@/components/muhinzi/OfflineQueueRunner';
import { WeatherNotificationCard } from '@/components/muhinzi/WeatherNotificationCard';
import { AppProvider, useApp } from '@/context/AppContext';
import { ThemeProvider, useColors, useIsDark } from '@/context/ThemeContext';
import { notificationsSupported } from '@/services/notifications';

SplashScreen.preventAutoHideAsync();

/** Opens the screen a tapped notification points to (data.url). */
function useNotificationNavigation() {
  const router = useRouter();

  useEffect(() => {
    if (!notificationsSupported) return;
    let active = true;

    const open = (response: NotificationResponse | null) => {
      const url = response?.notification.request.content.data?.url;
      if (active && typeof url === 'string') {
        router.push(url as never);
      }
    };

    Notifications.getLastNotificationResponseAsync()
      .then((response) => {
        open(response);
        return Notifications.clearLastNotificationResponseAsync();
      })
      .catch(() => undefined);

    const sub = Notifications.addNotificationResponseReceivedListener(open);
    return () => {
      active = false;
      sub.remove();
    };
  }, [router]);
}

/** Applies the light/dark theme chosen in Settings (or the phone's setting). */
function ThemedApp() {
  const { settings } = useApp();
  return (
    <ThemeProvider mode={settings.theme}>
      <ThemedStack />
    </ThemeProvider>
  );
}

function ThemedStack() {
  const Colors = useColors();
  const isDark = useIsDark();
  return (
    <>
      <StatusBar style={isDark ? 'light' : 'dark'} />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: Colors.background },
        }}>
        <Stack.Screen name="index" />
        <Stack.Screen name="farm-setup" />
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="advisor" options={{ animation: 'slide_from_bottom' }} />
        <Stack.Screen name="diary" />
        <Stack.Screen name="plot/[id]" />
        <Stack.Screen name="market" />
        <Stack.Screen name="calculator" />
        <Stack.Screen name="outbreaks" />
        <Stack.Screen name="livestock" />
        <Stack.Screen name="trees" />
        <Stack.Screen name="expert" />
        <Stack.Screen name="feedback" />
      </Stack>
      <WeatherNotificationCard />
      <OfflineQueueRunner />
      <InstallAppToast />
      <WelcomeBack />
    </>
  );
}

export default function RootLayout() {
  useEffect(() => {
    SplashScreen.hideAsync();
  }, []);

  useNotificationNavigation();

  return (
    <SafeAreaProvider>
      <AppProvider>
        <ThemedApp />
      </AppProvider>
    </SafeAreaProvider>
  );
}
