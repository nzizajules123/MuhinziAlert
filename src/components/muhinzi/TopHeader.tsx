import { useRouter } from 'expo-router';
import { Bell, ChevronDown, Download, MapPin } from 'lucide-react-native';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { INSTALL_APK_COPY, isRunningAsInstalledApp, triggerApkDownload } from '@/components/muhinzi/InstallAppToast';

import { Radius, Shadows, Spacing } from '@/constants/colors';
import { t } from '@/constants/i18n';
import { useApp } from '@/context/AppContext';
import { makeStyles, useColors } from '@/context/ThemeContext';
import { OfflineBanner } from '@/components/muhinzi/ToolKit';

function greetingKey(): 'greetingMorning' | 'greetingAfternoon' | 'greetingEvening' {
  const h = new Date().getHours();
  if (h < 12) return 'greetingMorning';
  if (h < 17) return 'greetingAfternoon';
  return 'greetingEvening';
}

export function TopHeader({ title }: { title?: string }) {
  const Colors = useColors();
  const styles = useStyles();
  const router = useRouter();
  const { profile, unseenAlertCount, showWeatherNotification } = useApp();
  const dict = t(profile.language);
  const urgentCount = unseenAlertCount;

  return (
    <>
    <View style={styles.container}>
      <View style={styles.left}>
        <Text style={styles.greeting} numberOfLines={1}>
          {title ?? dict[greetingKey()]}
        </Text>
        <Pressable
          style={({ pressed }) => [styles.locationRow, pressed && styles.pressed]}
          onPress={() => router.push('/farm-setup')}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel={dict.changeLocation}>
          <MapPin size={15} color={Colors.primary} strokeWidth={2.4} />
          <Text style={styles.locationText} numberOfLines={1}>
            {profile.district}
            <Text style={styles.locationSub}> · {profile.sector}</Text>
          </Text>
          <ChevronDown size={15} color={Colors.textMuted} strokeWidth={2.4} />
        </Pressable>
      </View>

      <View style={styles.rightActions}>
        {!isRunningAsInstalledApp() && (
          <Pressable
            style={({ pressed }) => [styles.apkButton, pressed && styles.pressed]}
            onPress={() => triggerApkDownload()}
            accessibilityRole="button"
            accessibilityLabel={(INSTALL_APK_COPY[profile.language] || INSTALL_APK_COPY.en).install}>
            <Download size={15} color={Colors.textWhite} strokeWidth={2.4} />
            <Text style={styles.apkButtonText}>
              {(INSTALL_APK_COPY[profile.language] || INSTALL_APK_COPY.en).shortInstall}
            </Text>
          </Pressable>
        )}

        <Pressable
          style={({ pressed }) => [styles.bellButton, pressed && styles.pressed]}
          onPress={showWeatherNotification}
          accessibilityRole="button"
          accessibilityLabel={dict.weatherAlert}>
          <Bell size={21} color={Colors.textPrimary} strokeWidth={2.1} />
          {urgentCount > 0 && (
            <View style={styles.badge}>
              <Text style={styles.badgeText}>{urgentCount > 9 ? '9+' : urgentCount}</Text>
            </View>
          )}
        </Pressable>
      </View>
    </View>
    <OfflineBanner />
    </>
  );
}

const useStyles = makeStyles((Colors) =>
  StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.screen,
    paddingTop: Spacing.sm,
    paddingBottom: Spacing.md,
    backgroundColor: Colors.background,
    gap: Spacing.md,
  },
  left: {
    flex: 1,
    gap: 2,
  },
  greeting: {
    fontSize: 22,
    fontWeight: '800',
    color: Colors.textPrimary,
    letterSpacing: -0.4,
  },
  locationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    alignSelf: 'flex-start',
    maxWidth: '100%',
  },
  locationText: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.textPrimary,
    flexShrink: 1,
  },
  locationSub: {
    fontWeight: '500',
    color: Colors.textSecondary,
  },
  rightActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flexShrink: 0,
  },
  apkButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    height: 40,
    paddingHorizontal: 12,
    borderRadius: Radius.pill,
    backgroundColor: Colors.primary,
    ...Shadows.sm,
  },
  apkButtonText: {
    color: Colors.textWhite,
    fontSize: 12,
    fontWeight: '800',
  },
  bellButton: {
    width: 46,
    height: 46,
    borderRadius: Radius.pill,
    backgroundColor: Colors.card,
    borderWidth: 1,
    borderColor: Colors.divider,
    alignItems: 'center',
    justifyContent: 'center',
    ...Shadows.sm,
  },
  badge: {
    position: 'absolute',
    top: 4,
    right: 3,
    minWidth: 18,
    height: 18,
    paddingHorizontal: 4,
    borderRadius: 9,
    backgroundColor: Colors.danger,
    borderWidth: 2,
    borderColor: Colors.card,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeText: {
    color: Colors.textWhite,
    fontSize: 10,
    fontWeight: '800',
  },
  pressed: {
    opacity: 0.8,
    transform: [{ scale: 0.97 }],
  },
})
);
