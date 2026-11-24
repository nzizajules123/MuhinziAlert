import {
  Clock,
  CloudLightning,
  Droplet,
  MessageSquareText,
  RefreshCw,
} from 'lucide-react-native';
import React, { useState } from 'react';
import {
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AiFab } from '@/components/muhinzi/AiFab';
import { TopHeader } from '@/components/muhinzi/TopHeader';
import { Colors } from '@/constants/colors';
import { t } from '@/constants/i18n';
import { useApp } from '@/context/AppContext';
import { AlertSeverity } from '@/types/app';

export default function AlertsScreen() {
  const {
    profile,
    weather,
    alerts,
    isLoadingWeather,
    refreshWeatherAndAlerts,
    updateProfile,
  } = useApp();
  const dict = t(profile.language);

  const [phone, setPhone] = useState(profile.phoneNumber || '+250 788 412 090');
  const [smsEnabled, setSmsEnabled] = useState(profile.smsEnabled);
  const [syncMessage, setSyncMessage] = useState<string | null>(null);

  const handleToggleSms = async (value: boolean) => {
    setSmsEnabled(value);
    const res = await updateProfile({ smsEnabled: value, phoneNumber: phone });
    setSyncMessage(res.synced ? dict.smsSaved : `${dict.smsSaved} (offline cache)`);
  };

  const handlePhoneBlur = async () => {
    const res = await updateProfile({ phoneNumber: phone, smsEnabled });
    setSyncMessage(res.synced ? dict.smsSaved : `${dict.smsSaved} (offline cache)`);
  };

  const getAccentColor = (severity: AlertSeverity) => {
    switch (severity) {
      case 'danger':
        return Colors.danger;
      case 'info':
        return Colors.info;
      case 'warning':
        return Colors.warning;
    }
  };

  const renderAlertIcon = (severity: AlertSeverity) => {
    switch (severity) {
      case 'danger':
        return <CloudLightning size={22} color={Colors.danger} strokeWidth={2.2} />;
      case 'info':
        return <Droplet size={22} color={Colors.info} fill={Colors.info} strokeWidth={2} />;
      case 'warning':
        return <Clock size={22} color={Colors.warning} strokeWidth={2.2} />;
    }
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <TopHeader />

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={isLoadingWeather}
            onRefresh={refreshWeatherAndAlerts}
            tintColor={Colors.primary}
          />
        }>
        <Text style={styles.pageTitle}>{dict.alertsAndSmsSync}</Text>

        {/* Last updated sync pill */}
        <Pressable
          style={({ pressed }) => [styles.syncPill, pressed && styles.pressed]}
          onPress={refreshWeatherAndAlerts}>
          <RefreshCw size={14} color={Colors.primary} strokeWidth={2.4} />
          <Text style={styles.syncPillText}>
            {dict.lastUpdated} {weather.lastUpdated}
          </Text>
        </Pressable>

        {/* SMS Sync Card */}
        <View style={styles.smsCard}>
          <View style={styles.smsHeaderRow}>
            <View style={styles.smsTextWrap}>
              <Text style={styles.smsTitle}>{dict.receiveWeeklySms}</Text>
              <Text style={styles.smsSub}>{dict.getFreeRainTexts}</Text>
            </View>
            <Switch
              value={smsEnabled}
              onValueChange={handleToggleSms}
              trackColor={{ false: '#CBD2C9', true: Colors.primary }}
              thumbColor={Colors.textWhite}
            />
          </View>

          <Text style={styles.phoneLabel}>{dict.phoneNumberLabel}</Text>
          <View style={styles.phoneInputWrap}>
            <MessageSquareText size={19} color={Colors.textSecondary} strokeWidth={2} />
            <TextInput
              value={phone}
              onChangeText={setPhone}
              onBlur={handlePhoneBlur}
              onSubmitEditing={handlePhoneBlur}
              keyboardType="phone-pad"
              placeholder="+250 788 412 090"
              placeholderTextColor={Colors.textMuted}
              style={styles.phoneInput}
            />
          </View>

          {syncMessage && <Text style={styles.syncBadge}>{syncMessage}</Text>}
        </View>

        {/* Recent Alerts */}
        <Text style={styles.sectionTitle}>{dict.recentAlerts}</Text>

        <View style={styles.alertList}>
          {alerts.map((item) => {
            const accent = getAccentColor(item.severity);
            return (
              <View key={item.id} style={styles.alertCard}>
                <View style={[styles.accentBar, { backgroundColor: accent }]} />
                <View style={styles.alertContent}>
                  <View style={styles.alertIconWrap}>{renderAlertIcon(item.severity)}</View>
                  <View style={styles.alertBodyWrap}>
                    <View style={styles.alertTitleRow}>
                      <Text style={styles.alertTitle} numberOfLines={1}>
                        {item.title}
                      </Text>
                      <Text style={styles.alertTime}>{item.timeLabel}</Text>
                    </View>
                    <Text style={styles.alertMessage}>{item.message}</Text>
                  </View>
                </View>
              </View>
            );
          })}
        </View>
      </ScrollView>

      <AiFab />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  scrollContent: {
    paddingHorizontal: 18,
    paddingTop: 14,
    paddingBottom: 96,
    gap: 14,
  },
  pageTitle: {
    fontSize: 25,
    fontWeight: '800',
    color: Colors.textPrimary,
    letterSpacing: -0.3,
  },
  syncPill: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: Colors.pillBg,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 18,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  syncPillText: {
    fontSize: 13,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  smsCard: {
    backgroundColor: Colors.card,
    borderRadius: 20,
    padding: 18,
    borderWidth: 1,
    borderColor: Colors.border,
    gap: 12,
  },
  smsHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  smsTextWrap: {
    flex: 1,
  },
  smsTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: Colors.textPrimary,
  },
  smsSub: {
    fontSize: 13,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  phoneLabel: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.textPrimary,
    marginTop: 4,
  },
  phoneInputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderWidth: 1.2,
    borderColor: Colors.textSecondary,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    backgroundColor: Colors.card,
  },
  phoneInput: {
    flex: 1,
    fontSize: 16,
    color: Colors.textPrimary,
    padding: 0,
  },
  syncBadge: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.primary,
  },
  sectionTitle: {
    fontSize: 19,
    fontWeight: '800',
    color: Colors.textPrimary,
    marginTop: 4,
  },
  alertList: {
    gap: 12,
  },
  alertCard: {
    flexDirection: 'row',
    backgroundColor: Colors.card,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: Colors.border,
    overflow: 'hidden',
  },
  accentBar: {
    width: 5,
  },
  alertContent: {
    flex: 1,
    flexDirection: 'row',
    padding: 15,
    gap: 12,
  },
  alertIconWrap: {
    paddingTop: 2,
  },
  alertBodyWrap: {
    flex: 1,
  },
  alertTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    marginBottom: 4,
  },
  alertTitle: {
    flex: 1,
    fontSize: 16,
    fontWeight: '800',
    color: Colors.textPrimary,
  },
  alertTime: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  alertMessage: {
    fontSize: 14,
    color: Colors.textSecondary,
    lineHeight: 20,
  },
  pressed: {
    opacity: 0.85,
  },
});
