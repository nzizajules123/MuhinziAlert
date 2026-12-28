import Constants from 'expo-constants';
import { useRouter } from 'expo-router';
import {
  BadgeCheck,
  Brain,
  Bell,
  BellRing,
  Bot,
  CalendarClock,
  ChevronRight,
  CloudCog,
  Info,
  Leaf,
  Lightbulb,
  MapPin,
  MessageSquareHeart,
  MessageSquareText,
  Moon,
  RefreshCw,
  RotateCcw,
  Send,
  Server,
  Sun,
  Sunrise,
  Trash2,
  Volume2,
} from 'lucide-react-native';
import React, { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { TopHeader } from '@/components/muhinzi/TopHeader';
import { Card, IconBadge, Pill, ScalePressable, Tone } from '@/components/ui/primitives';
import { Radius, Spacing } from '@/constants/colors';
import { getCropDisplayName, t } from '@/constants/i18n';
import { tt } from '@/constants/toolsText';
import { useApp } from '@/context/AppContext';
import { isBackgroundSyncAvailable } from '@/services/backgroundSync';
import { BackendStatus, getBackendStatus } from '@/services/backend';
import { notificationsSupported, sendTestNotification } from '@/services/notifications';
import { clearNotes } from '@/services/storage';
import { LanguageCode } from '@/types/app';
import { makeStyles, useColors, useIsDark } from '@/context/ThemeContext';

const LANGS: { code: LanguageCode; label: string }[] = [
  { code: 'rw', label: 'Kinyarwanda' },
  { code: 'en', label: 'English' },
  { code: 'fr', label: 'Français' },
];
const BRIEFING_HOURS = [5, 6, 7, 8];

function Row({
  icon,
  tone = 'neutral',
  title,
  subtitle,
  right,
  onPress,
  last,
}: {
  icon: React.ReactNode;
  tone?: Tone;
  title: string;
  subtitle?: string;
  right?: React.ReactNode;
  onPress?: () => void;
  last?: boolean;
}) {
  const styles = useStyles();
  const content = (
    <View style={[styles.row, !last && styles.rowDivider]}>
      <IconBadge tone={tone} size={36}>
        {icon}
      </IconBadge>
      <View style={styles.rowText}>
        <Text style={styles.rowTitle}>{title}</Text>
        {!!subtitle && <Text style={styles.rowSub}>{subtitle}</Text>}
      </View>
      {right}
    </View>
  );
  return onPress ? (
    <Pressable onPress={onPress} style={({ pressed }) => pressed && styles.pressed}>
      {content}
    </Pressable>
  ) : (
    content
  );
}

function Toggle({ value, onChange }: { value: boolean; onChange: (v: boolean) => void }) {
  const Colors = useColors();
  return (
    <Switch
      value={value}
      onValueChange={onChange}
      trackColor={{ false: Colors.borderStrong, true: Colors.primary }}
      thumbColor={Colors.textWhite}
    />
  );
}

function Segmented<T extends string | number>({
  options,
  value,
  onChange,
}: {
  options: { value: T; label: string }[];
  value: T;
  onChange: (v: T) => void;
}) {
  const styles = useStyles();
  return (
    <View style={styles.segment}>
      {options.map((opt) => {
        const active = opt.value === value;
        return (
          <Pressable
            key={String(opt.value)}
            onPress={() => onChange(opt.value)}
            style={[styles.segmentItem, active && styles.segmentItemActive]}
            accessibilityRole="button"
            accessibilityState={{ selected: active }}>
            <Text style={[styles.segmentText, active && styles.segmentTextActive]} numberOfLines={1}>
              {opt.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export default function SettingsScreen() {
  const Colors = useColors();
  const styles = useStyles();
  const router = useRouter();
  const {
    profile,
    updateProfile,
    settings,
    updateSettings,
    notificationPermission,
    requestNotifications,
    badgeCount,
    unseenAlertCount,
    dueTaskCount,
    clearChatHistory,
    clearCompletedTasks,
    resetApp,
    firebaseReady,
  } = useApp();
  const dict = t(profile.language);
  const isDark = useIsDark();

  const [flash, setFlash] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const [bgAvailable, setBgAvailable] = useState<boolean | null>(null);
  const [server, setServer] = useState<BackendStatus | null>(null);

  useEffect(() => {
    getBackendStatus(true).then(setServer);
  }, []);

  useEffect(() => {
    isBackgroundSyncAvailable().then(setBgAvailable);
  }, []);

  useEffect(() => {
    if (!flash) return;
    const timer = setTimeout(() => setFlash(null), 2600);
    return () => clearTimeout(timer);
  }, [flash]);

  const permissionTone: Tone =
    notificationPermission === 'granted' ? 'good' : notificationPermission === 'denied' ? 'danger' : 'warn';
  const permissionText =
    notificationPermission === 'granted'
      ? dict.permissionGranted
      : notificationPermission === 'denied'
        ? dict.permissionDenied
        : dict.permissionAsk;

  const handleTest = async () => {
    if (notificationPermission !== 'granted') {
      const res = await requestNotifications();
      if (res !== 'granted') return;
    }
    const ok = await sendTestNotification(profile.language);
    if (ok) setFlash(dict.testSent);
  };

  const handleReset = async () => {
    await resetApp();
    setConfirmReset(false);
    router.replace('/');
  };

  const cropNames = profile.crops.map((c) => getCropDisplayName(c, profile.language, true));

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <TopHeader title={dict.settings} />

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {flash && <Pill label={flash} tone="good" style={styles.flash} />}

        {/* Profile */}
        <Card style={styles.profileCard}>
          <View style={styles.profileTop}>
            <View style={styles.avatar}>
              <Leaf size={26} color={Colors.primaryDark} strokeWidth={2.2} />
            </View>
            <View style={styles.flex}>
              <Text style={styles.profileName}>
                {profile.district} · {profile.sector}
              </Text>
              <View style={styles.profileMetaRow}>
                <MapPin size={13} color={Colors.textMuted} />
                <Text style={styles.profileMeta} numberOfLines={1}>
                  {[profile.cell, profile.village].filter(Boolean).join(', ') || profile.province}
                </Text>
              </View>
              {!!profile.phoneNumber && <Text style={styles.profileMeta}>{profile.phoneNumber}</Text>}
            </View>
          </View>
          <View style={styles.cropRow}>
            {(profile.modes && profile.modes.length > 0 ? profile.modes : ['crops']).map((mode) => (
              <View key={`mode-${mode}`} style={[styles.cropChip, { borderWidth: 1, borderColor: Colors.primary }]}>
                <Text style={styles.cropChipText}>
                  {mode === 'livestock' ? 'Livestock' : mode === 'trees' ? 'Trees' : 'Crops'}
                </Text>
              </View>
            ))}
            {cropNames.map((name) => (
              <View key={name} style={styles.cropChip}>
                <Text style={styles.cropChipText}>{name}</Text>
              </View>
            ))}
          </View>
          <ScalePressable style={styles.editBtn} onPress={() => router.push('/farm-setup')}>
            <Text style={styles.editBtnText}>{dict.editFarmSetup}</Text>
            <ChevronRight size={16} color={Colors.primary} strokeWidth={2.6} />
          </ScalePressable>
        </Card>

        {/* Language */}
        <Text style={styles.sectionLabel}>{dict.languageLabel}</Text>
        <Card style={styles.langCard}>
          <Segmented
            options={LANGS.map((l) => ({ value: l.code, label: l.label }))}
            value={profile.language}
            onChange={(language) => updateProfile({ language })}
          />
        </Card>

        {/* Appearance */}
        <Text style={styles.sectionLabel}>{dict.appearance}</Text>
        <Card style={styles.themeCard}>
          <View style={styles.inlineHeader}>
            <IconBadge tone="neutral" size={36}>
              {isDark ? (
                <Moon size={18} color={Colors.textSecondary} strokeWidth={2.2} />
              ) : (
                <Sun size={18} color={Colors.sun} strokeWidth={2.2} />
              )}
            </IconBadge>
            <Text style={[styles.rowSub, styles.flex]}>{dict.themeDesc}</Text>
          </View>
          <Segmented
            options={[
              { value: 'system' as const, label: dict.themeSystem },
              { value: 'light' as const, label: dict.themeLight },
              { value: 'dark' as const, label: dict.themeDark },
            ]}
            value={settings.theme}
            onChange={(theme) => updateSettings({ theme })}
          />
        </Card>

        {/* Notifications */}
        <Text style={styles.sectionLabel}>{dict.notificationsSection}</Text>
        <Card padded={false} style={styles.listCard}>
          {notificationsSupported ? (
            <Row
              icon={<BadgeCheck size={18} color={Colors[permissionTone === 'good' ? 'success' : permissionTone === 'danger' ? 'danger' : 'warning']} strokeWidth={2.2} />}
              tone={permissionTone}
              title={dict.permissionLabel}
              subtitle={permissionText}
              right={
                notificationPermission !== 'granted' ? (
                  <ScalePressable style={styles.smallBtn} onPress={requestNotifications}>
                    <Text style={styles.smallBtnText}>{dict.enable}</Text>
                  </ScalePressable>
                ) : undefined
              }
            />
          ) : (
            <Row
              icon={<Info size={18} color={Colors.info} strokeWidth={2.2} />}
              tone="info"
              title={dict.permissionLabel}
              subtitle={dict.notSupportedWeb}
            />
          )}
          <Row
            icon={<BellRing size={18} color={Colors.danger} strokeWidth={2.2} />}
            tone="danger"
            title={dict.weatherAlertsLabel}
            subtitle={dict.weatherAlertsDesc}
            right={<Toggle value={settings.weatherAlerts} onChange={(v) => updateSettings({ weatherAlerts: v })} />}
          />
          <Row
            icon={<CalendarClock size={18} color={Colors.primary} strokeWidth={2.2} />}
            tone="good"
            title={dict.taskRemindersLabel}
            subtitle={dict.taskRemindersDesc}
            right={<Toggle value={settings.taskReminders} onChange={(v) => updateSettings({ taskReminders: v })} />}
          />
          <Row
            icon={<Sunrise size={18} color={Colors.warning} strokeWidth={2.2} />}
            tone="warn"
            title={dict.dailyBriefingLabel}
            subtitle={dict.dailyBriefingDesc}
            right={<Toggle value={settings.dailyBriefing} onChange={(v) => updateSettings({ dailyBriefing: v })} />}
          />
          {settings.dailyBriefing && (
            <View style={styles.subRow}>
              <Segmented
                options={BRIEFING_HOURS.map((h) => ({ value: h, label: `${String(h).padStart(2, '0')}:00` }))}
                value={settings.briefingHour}
                onChange={(briefingHour) => updateSettings({ briefingHour })}
              />
            </View>
          )}
          <Row
            icon={<RefreshCw size={18} color={Colors.info} strokeWidth={2.2} />}
            tone="info"
            title={dict.backgroundLabel}
            subtitle={bgAvailable === false && notificationsSupported ? `${dict.backgroundDesc} (development build)` : dict.backgroundDesc}
            right={<Toggle value={settings.backgroundRefresh} onChange={(v) => updateSettings({ backgroundRefresh: v })} />}
          />
          <Row
            icon={<Bell size={18} color={Colors.textSecondary} strokeWidth={2.2} />}
            title={dict.badgeLabel}
            subtitle={dict.badgeDesc
              .replace('{alerts}', String(unseenAlertCount))
              .replace('{tasks}', String(dueTaskCount))}
            right={
              <View style={styles.badgeBubble}>
                <Text style={styles.badgeBubbleText}>{badgeCount}</Text>
              </View>
            }
          />
          <Row
            icon={<Send size={18} color={Colors.primary} strokeWidth={2.2} />}
            tone="good"
            title={dict.testNotification}
            onPress={notificationsSupported ? handleTest : undefined}
            right={<ChevronRight size={18} color={Colors.textMuted} />}
            last
          />
        </Card>

        {/* AI */}
        <Text style={styles.sectionLabel}>{dict.aiSection}</Text>
        <Card padded={false} style={styles.listCard}>
          <Row
            icon={<Bot size={18} color={Colors.aiTeal} strokeWidth={2.2} />}
            tone="info"
            title={dict.aiDetailLabel}
            subtitle={dict.aiCanAct}
          />
          <View style={styles.subRow}>
            <Segmented
              options={[
                { value: 'short' as const, label: dict.aiShort },
                { value: 'detailed' as const, label: dict.aiDetailed },
              ]}
              value={settings.aiDetail}
              onChange={(aiDetail) => updateSettings({ aiDetail })}
            />
          </View>
          <Row
            icon={<Volume2 size={18} color={Colors.primary} strokeWidth={2.2} />}
            tone="good"
            title={dict.aiAutoSpeakLabel}
            right={<Toggle value={settings.aiAutoSpeak} onChange={(v) => updateSettings({ aiAutoSpeak: v })} />}
          />
          <Row
            icon={<Trash2 size={18} color={Colors.textSecondary} strokeWidth={2.2} />}
            title={dict.clearChat}
            onPress={async () => {
              await clearChatHistory();
              setFlash(dict.chatCleared);
            }}
            right={<ChevronRight size={18} color={Colors.textMuted} />}
          />
          <Row
            icon={<Brain size={18} color={Colors.textSecondary} strokeWidth={2.2} />}
            title={dict.aiMemoryClear}
            subtitle={dict.aiMemoryDesc}
            onPress={async () => {
              await clearNotes();
              setFlash(dict.aiMemoryCleared);
            }}
            right={<ChevronRight size={18} color={Colors.textMuted} />}
            last
          />
        </Card>

        {/* SMS */}
        <Text style={styles.sectionLabel}>{dict.smsShort}</Text>
        <Card padded={false} style={styles.listCard}>
          <Row
            icon={<MessageSquareText size={18} color={Colors.primary} strokeWidth={2.2} />}
            tone="good"
            title={dict.receiveWeeklySms}
            subtitle={profile.phoneNumber || dict.getFreeRainTexts}
            right={<Toggle value={profile.smsEnabled} onChange={(v) => updateProfile({ smsEnabled: v })} />}
            last={!profile.smsEnabled}
          />
          {profile.smsEnabled && (
            <Row
              icon={<Lightbulb size={18} color={Colors.warning} strokeWidth={2.2} />}
              tone="warn"
              title={tt(profile.language).weeklyTipsLabel}
              subtitle={tt(profile.language).weeklyTipsDesc}
              right={
                <Toggle value={profile.weeklyTips !== false} onChange={(v) => updateProfile({ weeklyTips: v })} />
              }
              last
            />
          )}
        </Card>

        {/* Data */}
        <Text style={styles.sectionLabel}>{dict.dataSection}</Text>
        <Card padded={false} style={styles.listCard}>
          <Row
            icon={<CalendarClock size={18} color={Colors.textSecondary} strokeWidth={2.2} />}
            title={dict.clearCompleted}
            onPress={async () => {
              const n = await clearCompletedTasks();
              setFlash(dict.clearedN.replace('{n}', String(n)));
            }}
            right={<ChevronRight size={18} color={Colors.textMuted} />}
          />
          <Row
            icon={<RotateCcw size={18} color={Colors.danger} strokeWidth={2.2} />}
            tone="danger"
            title={dict.resetApp}
            subtitle={confirmReset ? dict.resetConfirm : undefined}
            onPress={confirmReset ? undefined : () => setConfirmReset(true)}
            right={!confirmReset ? <ChevronRight size={18} color={Colors.textMuted} /> : undefined}
            last={!confirmReset}
          />
          {confirmReset && (
            <View style={[styles.subRow, styles.confirmRow]}>
              <ScalePressable style={styles.cancelBtn} onPress={() => setConfirmReset(false)}>
                <Text style={styles.cancelBtnText}>{dict.cancel}</Text>
              </ScalePressable>
              <ScalePressable style={styles.dangerBtn} onPress={handleReset}>
                <Text style={styles.dangerBtnText}>{dict.resetApp}</Text>
              </ScalePressable>
            </View>
          )}
        </Card>

        {/* About */}
        <Text style={styles.sectionLabel}>{dict.aboutSection}</Text>
        <Card padded={false} style={styles.listCard}>
          <Row
            icon={<MessageSquareHeart size={18} color={Colors.primary} strokeWidth={2.2} />}
            tone="good"
            title={tt(profile.language).feedbackTitle}
            subtitle={tt(profile.language).feedbackSub}
            onPress={() => router.push('/feedback')}
            right={<ChevronRight size={18} color={Colors.textMuted} />}
          />
          <Row
            icon={<Leaf size={18} color={Colors.primary} strokeWidth={2.2} />}
            tone="good"
            title="MuhinziAlert"
            subtitle={`${dict.version} ${Constants.expoConfig?.version ?? '1.0.0'}`}
          />
          <Row
            icon={<Bot size={18} color={Colors.aiTeal} strokeWidth={2.2} />}
            tone="info"
            title={dict.aiEngine}
            right={
              <Pill
                label={server?.gemini ? 'Gemini' : server ? dict.offlineMode : '…'}
                tone={server?.gemini ? 'good' : 'warn'}
              />
            }
          />
          <Row
            icon={<Server size={18} color={Colors.info} strokeWidth={2.2} />}
            tone="info"
            title={dict.serverLabel}
            subtitle={server?.voice ? `🔊 ${server.voiceName}` : undefined}
            right={
              <Pill
                label={server?.online ? dict.connected : server ? dict.offlineMode : '…'}
                tone={server?.online ? 'good' : 'warn'}
              />
            }
          />
          <Row
            icon={<CloudCog size={18} color={Colors.info} strokeWidth={2.2} />}
            tone="info"
            title={dict.cloudSync}
            right={<Pill label={firebaseReady ? dict.connected : dict.offlineMode} tone={firebaseReady ? 'good' : 'warn'} />}
            last
          />
        </Card>
      </ScrollView>
    </SafeAreaView>
  );
}

const useStyles = makeStyles((Colors) =>
  StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: Colors.background },
  flex: { flex: 1 },
  scrollContent: {
    paddingHorizontal: Spacing.screen,
    paddingTop: Spacing.xs,
    paddingBottom: 110,
    gap: Spacing.md,
  },
  flash: { alignSelf: 'center' },
  sectionLabel: {
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 0.8,
    color: Colors.textMuted,
    textTransform: 'uppercase',
    marginTop: Spacing.sm,
    marginLeft: 4,
  },

  profileCard: { gap: Spacing.md },
  profileTop: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md },
  avatar: {
    width: 56,
    height: 56,
    borderRadius: 18,
    backgroundColor: Colors.mint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  profileName: { fontSize: 18, fontWeight: '800', color: Colors.textPrimary },
  profileMetaRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 2 },
  profileMeta: { fontSize: 13, color: Colors.textSecondary },
  cropRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  cropChip: {
    backgroundColor: Colors.mintSoft,
    borderRadius: Radius.pill,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  cropChipText: { fontSize: 12, fontWeight: '700', color: Colors.primary },
  editBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    borderWidth: 1.2,
    borderColor: Colors.mintBorder,
    borderRadius: Radius.md,
    paddingVertical: 11,
  },
  editBtnText: { fontSize: 14, fontWeight: '800', color: Colors.primary },

  langCard: { padding: 6 },
    themeCard: { gap: Spacing.md },
    inlineHeader: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md },
  listCard: { paddingHorizontal: Spacing.lg },
  row: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md, paddingVertical: 13 },
  rowDivider: { borderBottomWidth: 1, borderBottomColor: Colors.divider },
  rowText: { flex: 1 },
  rowTitle: { fontSize: 15, fontWeight: '700', color: Colors.textPrimary },
  rowSub: { fontSize: 12, color: Colors.textSecondary, marginTop: 2, lineHeight: 17 },
  subRow: {
    paddingBottom: 13,
    paddingLeft: 48,
    borderBottomWidth: 1,
    borderBottomColor: Colors.divider,
  },
  confirmRow: { flexDirection: 'row', gap: 10, borderBottomWidth: 0 },

  segment: {
    flexDirection: 'row',
    backgroundColor: Colors.pillBg,
    borderRadius: Radius.md,
    padding: 3,
  },
  segmentItem: {
    flex: 1,
    paddingVertical: 8,
    paddingHorizontal: 4,
    borderRadius: 11,
    alignItems: 'center',
  },
  segmentItemActive: { backgroundColor: Colors.card, boxShadow: '0px 1px 4px rgba(20,40,20,0.14)' },
  segmentText: { fontSize: 13, fontWeight: '700', color: Colors.textSecondary },
  segmentTextActive: { color: Colors.primary },

  smallBtn: {
    backgroundColor: Colors.primary,
    borderRadius: Radius.pill,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  smallBtnText: { color: Colors.textWhite, fontSize: 13, fontWeight: '800' },
  badgeBubble: {
    minWidth: 30,
    height: 30,
    borderRadius: 15,
    paddingHorizontal: 8,
    backgroundColor: Colors.danger,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeBubbleText: { color: Colors.textWhite, fontSize: 14, fontWeight: '800' },

  cancelBtn: {
    flex: 1,
    borderRadius: Radius.md,
    paddingVertical: 12,
    alignItems: 'center',
    backgroundColor: Colors.pillBg,
  },
  cancelBtnText: { fontSize: 14, fontWeight: '800', color: Colors.textSecondary },
  dangerBtn: {
    flex: 1,
    borderRadius: Radius.md,
    paddingVertical: 12,
    alignItems: 'center',
    backgroundColor: Colors.danger,
  },
  dangerBtnText: { fontSize: 14, fontWeight: '800', color: Colors.textWhite },
  pressed: { opacity: 0.7 },
})
);
