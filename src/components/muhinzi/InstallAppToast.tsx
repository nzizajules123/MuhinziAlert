import { CheckCircle2, Download, Smartphone, X } from 'lucide-react-native';
import React, { useState } from 'react';
import { Linking, Platform, Pressable, StyleSheet, Text, View } from 'react-native';

import { useApp } from '@/context/AppContext';
import { makeStyles, useColors } from '@/context/ThemeContext';
import { LanguageCode } from '@/types/app';

export const APK_VERSION = '1.0.1';
const APK_FILENAME = `MuhinziAlert-${APK_VERSION}.apk`;
const DEFAULT_APK_URL =
  'https://expo.dev/artifacts/eas/HJUfVF2s_fAMll20wawI-mkjV1Y44-2tmMBcgECGm8s.apk';
export const APK_DOWNLOAD_URL =
  (process.env.EXPO_PUBLIC_APK_DOWNLOAD_URL || '').trim() || DEFAULT_APK_URL;

const DISMISS_KEY = `muhinzi_web_apk_toast_top_dismissed_${APK_VERSION}`;
const SNOOZE_MS = 7 * 24 * 60 * 60 * 1000;

export const INSTALL_APK_COPY: Record<
  LanguageCode,
  { title: string; subtitle: string; install: string; shortInstall: string; downloading: string; dismissLabel: string }
> = {
  en: {
    title: 'Install MuhinziAlert App',
    subtitle: `Get the Android app (v${APK_VERSION}) for offline access and alerts.`,
    install: 'Install APK',
    shortInstall: 'Install APK',
    downloading: 'Downloading APK… Open the file to install.',
    dismissLabel: 'Dismiss install prompt',
  },
  rw: {
    title: 'Shyira MuhinziAlert kuri telefoni',
    subtitle: `Kuramo porogaramu ya Android (v${APK_VERSION}) ikore nta murandasi.`,
    install: 'Kuramo APK',
    shortInstall: 'APK',
    downloading: 'Iri gukuramo APK… Fungura dosiye uyishyiremo.',
    dismissLabel: 'Funga ubutumwa',
  },
  fr: {
    title: "Installer l'app MuhinziAlert",
    subtitle: `Téléchargez l'app Android (v${APK_VERSION}) pour le mode hors-ligne.`,
    install: "Installer l'APK",
    shortInstall: 'APK',
    downloading: 'Téléchargement… Ouvrez le fichier pour installer.',
    dismissLabel: 'Fermer',
  },
};

/** True when running on native or inside an installed PWA / Android WebView / TWA. */
export function isRunningAsInstalledApp(): boolean {
  if (Platform.OS !== 'web') return true;
  if (typeof window === 'undefined') return true;
  try {
    return (
      window.matchMedia('(display-mode: standalone)').matches ||
      window.matchMedia('(display-mode: window-controls-overlay)').matches ||
      window.matchMedia('(display-mode: fullscreen)').matches ||
      (window.navigator as Navigator & { standalone?: boolean }).standalone === true ||
      document.referrer.startsWith('android-app://') ||
      /; wv\)/i.test(window.navigator.userAgent)
    );
  } catch {
    return false;
  }
}

function isSnoozed(): boolean {
  if (isRunningAsInstalledApp()) return true;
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

export function triggerApkDownload(url: string = APK_DOWNLOAD_URL) {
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
 * Web-only floating toast pinned at the top of the screen prompting visitors
 * to download and install the MuhinziAlert Android APK. Hidden on native builds.
 */
export function InstallAppToast() {
  const Colors = useColors();
  const styles = useStyles();
  const { profile } = useApp();
  const [hidden, setHidden] = useState<boolean>(isSnoozed);
  const [started, setStarted] = useState(false);

  if (hidden || isRunningAsInstalledApp()) {
    return null;
  }

  const copy = INSTALL_APK_COPY[profile.language] || INSTALL_APK_COPY.en;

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
    <View
      style={[
        styles.wrapper,
        Platform.OS === 'web' ? ({ position: 'fixed' } as unknown as object) : null,
      ]}
      pointerEvents="box-none">
      <View style={styles.toast} accessibilityRole="alert">
        <View style={styles.iconBox}>
          {started ? (
            <CheckCircle2 size={20} color={Colors.textWhite} strokeWidth={2.2} />
          ) : (
            <Smartphone size={20} color={Colors.textWhite} strokeWidth={2.2} />
          )}
        </View>

        <View style={styles.textCol}>
          <Text style={styles.title} numberOfLines={1}>
            {copy.title}
          </Text>
          <Text style={styles.subtitle} numberOfLines={2}>
            {started ? copy.downloading : copy.subtitle}
          </Text>
        </View>

        {!started && (
          <Pressable
            style={({ pressed }) => [styles.installBtn, pressed && styles.pressed]}
            onPress={handleInstall}
            accessibilityRole="button"
            accessibilityLabel={copy.install}>
            <Download size={15} color={Colors.textWhite} strokeWidth={2.4} />
            <Text style={styles.installBtnText}>{copy.install}</Text>
          </Pressable>
        )}

        <Pressable
          style={({ pressed }) => [styles.closeBtn, pressed && styles.pressed]}
          onPress={handleDismiss}
          accessibilityRole="button"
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
      top: 12,
      left: 12,
      right: 12,
      alignItems: 'center',
      zIndex: 9999,
    },
    toast: {
      width: '100%',
      maxWidth: 520,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
      backgroundColor: Colors.card,
      borderRadius: 16,
      paddingVertical: 10,
      paddingHorizontal: 12,
      borderWidth: 1.5,
      borderColor: Colors.primary,
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 8 },
      shadowOpacity: 0.18,
      shadowRadius: 18,
      elevation: 14,
    },
    iconBox: {
      width: 38,
      height: 38,
      borderRadius: 11,
      backgroundColor: Colors.primary,
      alignItems: 'center',
      justifyContent: 'center',
      flexShrink: 0,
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
      marginTop: 1,
      lineHeight: 16,
    },
    installBtn: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      backgroundColor: Colors.primary,
      paddingVertical: 8,
      paddingHorizontal: 12,
      borderRadius: 11,
      flexShrink: 0,
    },
    installBtnText: {
      color: Colors.textWhite,
      fontSize: 12,
      fontWeight: '800',
    },
    closeBtn: {
      padding: 6,
      borderRadius: 10,
      flexShrink: 0,
    },
    pressed: {
      opacity: 0.8,
    },
  })
);
