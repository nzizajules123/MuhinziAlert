import { useRouter } from 'expo-router';
import { Bell, ChevronDown, MapPin } from 'lucide-react-native';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Colors } from '@/constants/colors';
import { useApp } from '@/context/AppContext';

export function TopHeader() {
  const router = useRouter();
  const { profile, alerts, showWeatherNotification } = useApp();

  return (
    <View style={styles.container}>
      <Pressable
        style={({ pressed }) => [styles.locationPill, pressed && styles.pressed]}
        onPress={() => router.push('/farm-setup')}
        accessibilityRole="button"
        accessibilityLabel="Change farm location">
        <MapPin size={18} color={Colors.primary} strokeWidth={2.2} />
        <Text style={styles.locationText} numberOfLines={1}>
          {profile.district}
        </Text>
        <ChevronDown size={16} color={Colors.textSecondary} strokeWidth={2.2} />
      </Pressable>

      <Pressable
        style={({ pressed }) => [styles.bellButton, pressed && styles.pressed]}
        onPress={showWeatherNotification}
        accessibilityRole="button"
        accessibilityLabel="Show weather alert">
        <Bell size={20} color={Colors.textPrimary} strokeWidth={2} />
        {alerts.length > 0 && <View style={styles.unreadDot} />}
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingTop: 10,
    paddingBottom: 12,
    backgroundColor: Colors.background,
    borderBottomWidth: 1,
    borderBottomColor: Colors.divider,
  },
  locationPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: Colors.pillBg,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 24,
    paddingHorizontal: 14,
    paddingVertical: 10,
    maxWidth: '72%',
  },
  locationText: {
    fontSize: 16,
    fontWeight: '600',
    color: Colors.textPrimary,
  },
  bellButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: Colors.card,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  unreadDot: {
    position: 'absolute',
    top: 10,
    right: 11,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: Colors.danger,
  },
  pressed: {
    opacity: 0.78,
    transform: [{ scale: 0.97 }],
  },
});
