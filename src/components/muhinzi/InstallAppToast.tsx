import { CheckCircle2, Download, Smartphone, X } from 'lucide-react-native';
import React, { useState } from 'react';
import { Linking, Platform, Pressable, StyleSheet, Text, View } from 'react-native';

import { useApp } from '@/context/AppContext';
import { makeStyles, useColors } from '@/context/ThemeContext';
import { LanguageCode } from '@/types/app';

const APK_VERSION = '1.0.1';
const APK_FILENAME = `MuhinziAlert-${APK_VERSION}.apk`;
const DEFAULT_APK_URL =
  'https://expo.dev/artifacts/eas/HJUfVF2s_fAMll20wawI-mkjV1Y44-2tmMBcgECGm8s.apk';
const APK_DOWNLOAD_URL =
  (process.env.EXPO_PUBLIC_APK_DOWNLOAD_URL || '').trim() || DEFAULT_APK_URL;

const DISMISS_KEY = `muhinzi_web_apk_toast_dismissed_${APK_VERSION}`;
const SNOOZE_MS = 7 * 24 * 60 * 60 * 1000;

const COPY: Record<
  LanguageCode,
  { title: string; subtitle: string; install: string; downloading: string; dismissLabel: string }
> = {
  en: {
    title: 'Install MuhinziAlert App',
    subtitle: `Get the Android app (v${APK_VERSION}) for offline access and weather alerts.`,
    install: 'Install APK',
    downloading: 'Downloading APK… Tap the downloaded file to install.',
    dismissLabel: 'Dismiss install prompt',
  },
  rw: {
    title: 'Shyira MuhinziAlert kuri telefoni',
    subtitle: `Kuramo porogaramu ya Android (v${APK_VERSION}) ikore nta murandasi n'integuza z'ikirere.`,
    install: 'Kuramo APK',
    downloading: 'Iri gukuramo APK… Fungura dosiye uyishyiremo.',
    dismissLabel: 'Funga ubutumwa',
  },
  fr: {
    title: "Installer l'app MuhinziAlert",
    subtitle: `Téléchargez l'app Android (v${APK_VERSION}) pour le mode hors-ligne et les alertes.`,
    install: "Installer l'APK",
    downloading: 'Téléchargement… Ouvrez le fichier téléchargé pour installer.',
    dismissLabel: 'Fermer',
  },
};

function isSnoozed(): boolean {
  if (Platform.OS !== 'web' || typeof window === 'undefined') return true;
  try {
    const raw = window.localStorage.getItem(DISMISS_KEY);
    if (!raw) return false;
    return Date.now() - Number(raw) < SNOOZE_MS;
  } catch {
    return false;
  }
}

function saveSnooze() {
  if (Platform.OS !== 'web' || typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(DISMISS_KEY, String(Date.now()));
  } catch {
    // ignore storage errors in private browsing
  }
}

function triggerApkDownload(url: string) {
  if (Platform.OS === 'web' && typeof document !== 'undefined') {
    const link = document.createElement('a');
    link.href = url;
    link.download = APK_FILENAME;
    link.rel = 'noopener noreferrer';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    return;
  }
  Linking.openURL(url).catch(() => undefined);
}

/**
 * Web-only floating toast prompting visitors to download and install the
 * MuhinziAlert Android APK. Hidden on native builds and snoozed for 7 days
 * when dismissed.
 */
export function InstallAppToast() {
  const Colors = useColors();
  const styles = useStyles();
  const { profile } = useApp();
  const [hidden, setHidden] = useState<boolean>(isSnoozed);
  const [started, setStarted] = useState(false);

  if (Platform.OS !== 'web' || hidden) {
    return null;
  }

  const copy = COPY[profile.language] || COPY.en;

  const handleInstall = () => {
    triggerApkDownload(APK_DOWNLOAD_URL);
    setStarted(true);
    saveSnooze();
  };

  const handleDismiss = () => {
    saveSnooze();
    setHidden(true);
  };

  return (
    <View style={styles.wrapper} pointerEvents="box-none">
      <View style={styles.toast} accessibilityRole="alert">
        <View style={styles.iconBox}>
          {started ? (
            <CheckCircle2 size={20} color={Colors.textWhite} strokeWidth={2.2} />
          ) : (
            <Smartphone size={20} color={Colors.textWhite} strokeWidth={2.2} />
          )}
        </View>

        <View style={styles.textCol}>
          <Text style={styles.title}>{copy.title}</Text>
          <Text style={styles.subtitle}>{started ? copy.downloading : copy.subtitle}</Text>
        </View>

        {!started && (
          <Pressable
            style={({ pressed }) => [styles.installBtn, pressed && styles.pressed]}
            onPress={handleInstall}>
            <Download size={15} color={Colors.textWhite} strokeWidth={2.4} />
            <Text style={styles.installBtnText}>{copy.install}</Text>
          </Pressable>
        )}

        <Pressable
          style={({ pressed }) => [styles.closeBtn, pressed && styles.pressed]}
          onPress={handleDismiss}
          accessibilityLabel={copy.dismissLabel}>
          <X size={16} color={Colors.textSecondary} strokeWidth={2.2} />
        </Pressable>
      </View>
    </View>
  );
}

const useStyles = makeStyles((Colors) =>
  StyleSheet.create({
    wrapper: {
      position: 'absolute',
      left: 12,
      right: 12,
      bottom: 92,
      alignItems: 'center',
      zIndex: 50,
    },
    toast: {
      width: '100%',
      maxWidth: 480,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      backgroundColor: Colors.card,
      borderRadius: 18,
      paddingVertical: 12,
      paddingHorizontal: 14,
      borderWidth: 1,
      borderColor: Colors.border,
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 8 },
      shadowOpacity: 0.16,
      shadowRadius: 18,
      elevation: 10,
    },
    iconBox: {
      width: 40,
      height: 40,
      borderRadius: 12,
      backgroundColor: Colors.primary,
      alignItems: 'center',
      justifyContent: 'center',
    },
    textCol: {
      flex: 1,
      minWidth: 0,
    },
    title: {
      fontSize: 13,
      fontWeight: '800',
      color: Colors.textPrimary,
    },
    subtitle: {
      fontSize: 12,
      color: Colors.textSecondary,
      marginTop: 2,
      lineHeight: 16,
    },
    installBtn: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      backgroundColor: Colors.primary,
      paddingVertical: 8,
      paddingHorizontal: 12,
      borderRadius: 12,
    },
    installBtnText: {
      color: Colors.textWhite,
      fontSize: 12,
      fontWeight: '800',
    },
    closeBtn: {
      padding: 6,
      borderRadius: 10,
    },
    pressed: {
      opacity: 0.8,
    },
  })
);
