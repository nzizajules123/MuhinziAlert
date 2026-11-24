// Must load first so the background task is defined in global scope.
import '@/services/backgroundSync';

import * as Notifications from 'expo-notifications';
import { Stack, useRouter } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import React, { useEffect } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { WeatherNotificationCard } from '@/components/muhinzi/WeatherNotificationCard';
import { Colors } from '@/constants/colors';
import { AppProvider } from '@/context/AppContext';
import { notificationsSupported } from '@/services/notifications';

SplashScreen.preventAutoHideAsync();

/** Opens the screen a tapped notification points to (data.url). */
function useNotificationNavigation() {
  const router = useRouter();

  useEffect(() => {
    if (!notificationsSupported) return;
    let active = true;

    const open = (response: Notifications.NotificationResponse | null) => {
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

export default function RootLayout() {
  useEffect(() => {
    SplashScreen.hideAsync();
  }, []);

  useNotificationNavigation();

  return (
    <SafeAreaProvider>
      <AppProvider>
        <StatusBar style="dark" />
        <Stack
          screenOptions={{
            headerShown: false,
            contentStyle: { backgroundColor: Colors.background },
          }}>
          <Stack.Screen name="index" />
          <Stack.Screen name="farm-setup" />
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="advisor" options={{ animation: 'slide_from_bottom' }} />
        </Stack>
        <WeatherNotificationCard />
      </AppProvider>
    </SafeAreaProvider>
  );
}
