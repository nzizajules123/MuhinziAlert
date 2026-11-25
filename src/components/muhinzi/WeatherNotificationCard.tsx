import { useRouter } from 'expo-router';
import { CloudLightning, Eye } from 'lucide-react-native';
import React from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';

import { t } from '@/constants/i18n';
import { useApp } from '@/context/AppContext';
import { makeStyles, useColors } from '@/context/ThemeContext';

export function WeatherNotificationCard() {
  const Colors = useColors();
  const styles = useStyles();
  const router = useRouter();
  const { activeNotification, dismissNotification, profile } = useApp();
  const dict = t(profile.language);

  if (!activeNotification) {
    return null;
  }

  return (
    <Modal
      visible={Boolean(activeNotification)}
      transparent
      animationType="fade"
      onRequestClose={dismissNotification}>
      <Pressable style={styles.backdrop} onPress={dismissNotification}>
        <Pressable style={styles.card} onPress={(e) => e.stopPropagation()}>
          <View style={styles.headerRow}>
            <View style={styles.iconCircle}>
              <CloudLightning size={22} color="#6E1212" strokeWidth={2.2} />
            </View>

            <View style={styles.titleColumn}>
              <View style={styles.topMetaRow}>
                <Text style={styles.alertLabel}>{dict.weatherAlert}</Text>
                <Text style={styles.justNow}>{dict.justNow}</Text>
              </View>
              <Text style={styles.title}>{activeNotification.title}</Text>
            </View>
          </View>

          <Text style={styles.body}>{activeNotification.message}</Text>

          <View style={styles.actionsRow}>
            <Pressable
              style={({ pressed }) => [styles.primaryBtn, pressed && styles.pressed]}
              onPress={() => {
                dismissNotification();
                router.push('/(tabs)');
              }}>
              <Eye size={18} color={Colors.textWhite} strokeWidth={2.2} />
              <Text style={styles.primaryBtnText}>{dict.viewForecast}</Text>
            </Pressable>

            <Pressable
              style={({ pressed }) => [styles.dismissBtn, pressed && styles.pressed]}
              onPress={dismissNotification}>
              <Text style={styles.dismissBtnText}>{dict.dismiss}</Text>
            </Pressable>
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const useStyles = makeStyles((Colors) =>
  StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(18, 24, 18, 0.45)',
    justifyContent: 'center',
    paddingHorizontal: 18,
  },
  card: {
    backgroundColor: Colors.card,
    borderRadius: 24,
    padding: 20,
    borderWidth: 1,
    borderColor: Colors.border,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.2,
    shadowRadius: 20,
    elevation: 12,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 14,
    marginBottom: 14,
  },
  iconCircle: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: Colors.dangerSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  titleColumn: {
    flex: 1,
  },
  topMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  alertLabel: {
    color: Colors.danger,
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 0.8,
  },
  justNow: {
    color: Colors.textSecondary,
    fontSize: 13,
    fontWeight: '500',
  },
  title: {
    color: Colors.textPrimary,
    fontSize: 20,
    fontWeight: '800',
    lineHeight: 26,
  },
  body: {
    color: Colors.textSecondary,
    fontSize: 15,
    lineHeight: 22,
    marginBottom: 20,
  },
  actionsRow: {
    flexDirection: 'row',
    gap: 10,
  },
  primaryBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: Colors.primary,
    borderRadius: 14,
    paddingVertical: 14,
  },
  primaryBtnText: {
    color: Colors.textWhite,
    fontSize: 15,
    fontWeight: '700',
  },
  dismissBtn: {
    backgroundColor: Colors.pillBg,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 14,
    paddingVertical: 14,
    paddingHorizontal: 20,
    justifyContent: 'center',
  },
  dismissBtnText: {
    color: Colors.textPrimary,
    fontSize: 15,
    fontWeight: '700',
  },
  pressed: {
    opacity: 0.84,
  },
})
);
