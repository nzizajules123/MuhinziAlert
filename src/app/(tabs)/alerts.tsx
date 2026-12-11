import {
  CloudLightning,
  Droplet,
  MessageSquareText,
  RefreshCw,
  Smartphone,
  TriangleAlert,
} from 'lucide-react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import React, { useCallback, useState } from 'react';
import {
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
import {
  Card,
  IconBadge,
  Pill,
  ScalePressable,
  SectionHeader,
  useToneColors,
  Tone,
} from '@/components/ui/primitives';
import { Radius, Shadows, Spacing, Type } from '@/constants/colors';
import { t } from '@/constants/i18n';
import { useApp } from '@/context/AppContext';
import { tt } from '@/constants/toolsText';
import { AlertSeverity } from '@/types/app';
import { makeStyles, useColors } from '@/context/ThemeContext';

const SEVERITY_TONE: Record<AlertSeverity, Tone> = {
  danger: 'danger',
  warning: 'warn',
  info: 'info',
};

function SeverityIcon({ severity, size = 20 }: { severity: AlertSeverity; size?: number }) {
  const color = useToneColors()[SEVERITY_TONE[severity]].fg;
  switch (severity) {
    case 'danger':
      return <CloudLightning size={size} color={color} strokeWidth={2.2} />;
    case 'info':
      return <Droplet size={size} color={color} fill={color} strokeWidth={2} />;
    case 'warning':
      return <TriangleAlert size={size} color={color} strokeWidth={2.2} />;
  }
}

export default function AlertsScreen() {
  const Colors = useColors();
  const styles = useStyles();
  const {
    profile,
    weather,
    alerts,
    isLoadingWeather,
    refreshWeatherAndAlerts,
    updateProfile,
    markAlertsSeen,
  } = useApp();
  const dict = t(profile.language);
  const TONE = useToneColors();
  const router = useRouter();

  // Opening this tab marks alerts as read, which lowers the app-icon badge.
  useFocusEffect(
    useCallback(() => {
      markAlertsSeen();
    }, [markAlertsSeen])
  );

  const [phone, setPhone] = useState(profile.phoneNumber || '');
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

  const severityLabel: Record<AlertSeverity, string> = {
    danger: dict.severityDanger,
    warning: dict.severityWarning,
    info: dict.severityInfo,
  };

  const counts: { severity: AlertSeverity; count: number }[] = (
    ['danger', 'warning', 'info'] as AlertSeverity[]
  ).map((severity) => ({
    severity,
    count: alerts.filter((a) => a.severity === severity).length,
  }));

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <TopHeader title={dict.alertsAndSmsSync} />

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
        {/* Severity summary */}
        <View style={styles.summaryRow}>
          {counts.map(({ severity, count }) => {
            const tone = TONE[SEVERITY_TONE[severity]];
            return (
              <View key={severity} style={[styles.summaryCard, { backgroundColor: tone.bg }]}>
                <SeverityIcon severity={severity} size={18} />
                <Text style={[styles.summaryCount, { color: tone.fg }]}>{count}</Text>
                <Text style={[styles.summaryLabel, { color: tone.fg }]} numberOfLines={1}>
                  {severityLabel[severity]}
                </Text>
              </View>
            );
          })}
        </View>

        {/* Last updated */}
        <ScalePressable
          style={styles.syncPill}
          onPress={refreshWeatherAndAlerts}
          accessibilityRole="button">
          <RefreshCw size={14} color={Colors.primary} strokeWidth={2.4} />
          <Text style={styles.syncPillText}>
            {dict.lastUpdated} {weather.lastUpdated}
          </Text>
        </ScalePressable>

        {/* Alerts list */}
        <SectionHeader
          title={dict.recentAlerts}
          meta={dict.activeAlerts.replace('{n}', String(alerts.length))}
        />
        <View style={[styles.alertList, styles.flushTop]}>
          {alerts.map((item) => {
            const tone = SEVERITY_TONE[item.severity];
            return (
              <Card key={item.id} padded={false} style={styles.alertCard}>
                <View style={[styles.accentBar, { backgroundColor: TONE[tone].fg }]} />
                <View style={styles.alertContent}>
                  <View style={styles.alertHead}>
                    <IconBadge tone={tone} size={42}>
                      <SeverityIcon severity={item.severity} />
                    </IconBadge>
                    <View style={styles.alertHeadText}>
                      <Text style={styles.alertTitle} numberOfLines={2}>
                        {item.title}
                      </Text>
                      <View style={styles.alertMetaRow}>
                        <Pill label={severityLabel[item.severity]} tone={tone} />
                        <Text style={styles.alertTime}>{item.timeLabel}</Text>
                      </View>
                    </View>
                  </View>
                  <Text style={styles.alertMessage}>{item.message}</Text>
                  {!!item.link && (
                    <ScalePressable onPress={() => router.push(item.link as never)} accessibilityRole="button">
                      <Text style={styles.alertLink}>{tt(profile.language).seeDetails} →</Text>
                    </ScalePressable>
                  )}
                </View>
              </Card>
            );
          })}
        </View>

        {/* SMS settings */}
        <Card style={styles.smsCard}>
          <View style={styles.smsHeaderRow}>
            <IconBadge tone="good" size={44}>
              <MessageSquareText size={21} color={Colors.primary} strokeWidth={2.2} />
            </IconBadge>
            <View style={styles.smsTextWrap}>
              <Text style={styles.smsTitle}>{dict.receiveWeeklySms}</Text>
              <Text style={styles.smsSub}>{dict.getFreeRainTexts}</Text>
            </View>
            <Switch
              value={smsEnabled}
              onValueChange={handleToggleSms}
              trackColor={{ false: Colors.borderStrong, true: Colors.primary }}
              thumbColor={Colors.textWhite}
            />
          </View>

          <View style={styles.divider} />

          <Text style={styles.phoneLabel}>{dict.phoneNumberLabel}</Text>
          <View style={styles.phoneInputWrap}>
            <Smartphone size={18} color={Colors.textSecondary} strokeWidth={2} />
            <TextInput
              value={phone}
              onChangeText={setPhone}
              onBlur={handlePhoneBlur}
              onSubmitEditing={handlePhoneBlur}
              keyboardType="phone-pad"
              placeholder="+250 7XX XXX XXX"
              placeholderTextColor={Colors.textMuted}
              style={styles.phoneInput}
            />
          </View>

          {!!syncMessage && <Pill label={syncMessage} tone="good" style={styles.syncBadge} />}
        </Card>
      </ScrollView>

      <AiFab />
    </SafeAreaView>
  );
}

const useStyles = makeStyles((Colors) =>
  StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  scrollContent: {
    paddingHorizontal: Spacing.screen,
    paddingTop: Spacing.xs,
    paddingBottom: 110,
    gap: Spacing.lg,
  },
  flushTop: {
    marginTop: -Spacing.xs,
  },

  summaryRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  summaryCard: {
    flex: 1,
    borderRadius: Radius.lg,
    padding: 14,
    gap: 2,
  },
  summaryCount: {
    fontSize: 28,
    fontWeight: '800',
    marginTop: 6,
  },
  summaryLabel: {
    fontSize: 12,
    fontWeight: '700',
  },

  syncPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    alignSelf: 'flex-start',
    backgroundColor: Colors.mintSoft,
    borderRadius: Radius.pill,
    paddingHorizontal: 12,
    paddingVertical: 7,
    marginTop: -Spacing.xs,
  },
  syncPillText: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.primary,
  },

  alertList: {
    gap: Spacing.md,
  },
  alertCard: {
    flexDirection: 'row',
    overflow: 'hidden',
  },
  accentBar: {
    width: 5,
  },
  alertContent: {
    flex: 1,
    padding: 14,
    gap: 10,
  },
  alertHead: {
    flexDirection: 'row',
    gap: Spacing.md,
    alignItems: 'center',
  },
  alertHeadText: {
    flex: 1,
    gap: 5,
  },
  alertTitle: {
    ...Type.h3,
    color: Colors.textPrimary,
  },
  alertMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  alertTime: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.textMuted,
  },
  alertMessage: {
    ...Type.body,
    fontSize: 14,
    color: Colors.textSecondary,
  },
  alertLink: {
    fontSize: 14,
    fontWeight: '800',
    color: Colors.primary,
  },

  smsCard: {
    gap: Spacing.md,
    marginTop: Spacing.sm,
  },
  smsHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
  },
  smsTextWrap: {
    flex: 1,
  },
  smsTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: Colors.textPrimary,
  },
  smsSub: {
    fontSize: 13,
    color: Colors.textSecondary,
    marginTop: 2,
    lineHeight: 18,
  },
  divider: {
    height: 1,
    backgroundColor: Colors.divider,
  },
  phoneLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.textPrimary,
    marginBottom: -4,
  },
  phoneInputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderWidth: 1.2,
    borderColor: Colors.border,
    backgroundColor: Colors.cardSubtle,
    borderRadius: Radius.md,
    paddingHorizontal: 14,
    ...Shadows.sm,
  },
  phoneInput: {
    flex: 1,
    fontSize: 16,
    color: Colors.textPrimary,
    paddingVertical: 13,
  },
  syncBadge: {
    marginTop: -2,
  },
})
);
