import { LinearGradient } from 'expo-linear-gradient';
import * as Linking from 'expo-linking';
import { useRouter } from 'expo-router';
import {
  BellRing,
  Bug,
  CalendarDays,
  ChevronRight,
  CloudLightning,
  CloudRain,
  CloudSun,
  Droplet,
  Droplets,
  Leaf,
  Mountain,
  Phone,
  Smartphone,
  Sparkles,
  Sprout,
  Sun,
  Umbrella,
  X,
} from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import {
  Modal,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AiFab } from '@/components/muhinzi/AiFab';
import { AiNotchWidget } from '@/components/muhinzi/AiNotchWidget';
import { FarmToolsSection } from '@/components/muhinzi/FarmToolsSection';
import { TopHeader } from '@/components/muhinzi/TopHeader';
import {
  Card,
  IconBadge,
  ProgressBar,
  ScalePressable,
  SectionHeader,
  StatTile,
} from '@/components/ui/primitives';
import { Gradients, Palette, Radius, Shadows, Spacing, Type } from '@/constants/colors';
import { getCropDisplayName, t } from '@/constants/i18n';
import { useApp } from '@/context/AppContext';
import { computeFarmTelemetry } from '@/services/climateIntelligence';
import { DailyForecast } from '@/types/app';
import { makeStyles, useColors } from '@/context/ThemeContext';

function ConditionIcon({
  condition,
  size,
  color,
}: {
  condition: DailyForecast['condition'];
  size: number;
  color: string;
}) {
  switch (condition) {
    case 'storm':
      return <CloudLightning size={size} color={color} strokeWidth={2} />;
    case 'rain':
      return <CloudRain size={size} color={color} strokeWidth={2} />;
    case 'drizzle':
      return <Droplet size={size} color={color} strokeWidth={2} />;
    case 'partly_cloudy':
      return <CloudSun size={size} color={color} strokeWidth={2} />;
    default:
      return <Sun size={size} color={color} strokeWidth={2} />;
  }
}

function forecastIconColor(condition: DailyForecast['condition'], Colors: Palette): string {
  switch (condition) {
    case 'storm':
      return Colors.danger;
    case 'rain':
    case 'drizzle':
      return Colors.weatherBlueDark;
    case 'partly_cloudy':
      return Colors.textSecondary;
    default:
      return Colors.sun;
  }
}

export default function HomeDashboardScreen() {
  const Colors = useColors();
  const styles = useStyles();
  const router = useRouter();
  const {
    profile,
    weather,
    alerts,
    isLoadingWeather,
    refreshWeatherAndAlerts,
    syncUssdRegistration,
  } = useApp();
  const dict = t(profile.language);

  const [ussdModalOpen, setUssdModalOpen] = useState(false);
  const [ussdPhone, setUssdPhone] = useState(profile.phoneNumber || '');
  const [ussdStatus, setUssdStatus] = useState<string | null>(null);

  const telemetry = useMemo(
    () => computeFarmTelemetry(profile.district, weather, profile.language),
    [profile.district, weather, profile.language]
  );

  const primaryCrop = profile.crops[0] ?? 'beans';
  const primaryCropName = getCropDisplayName(primaryCrop, profile.language);

  const isGoodToPlant = weather.rainChance >= 35 && weather.rainMm < 35;
  const plantingHeadline = isGoodToPlant
    ? `${dict.goodToPlant} ${primaryCropName}`
    : `${dict.waitToPlant} ${primaryCropName}`;
  const plantingSub =
    weather.rainMm >= 35
      ? dict.heavyRainCaution
      : weather.rainChance < 35
        ? dict.drySpellCaution
        : dict.steadyRainfallExpected.replace('{days}', String(weather.steadyRainDays));

  const today = weather.forecast[0];
  const maxRainChance = Math.max(1, ...weather.forecast.map((d) => d.rainChance));
  const urgentAlerts = alerts.filter((a) => a.severity === 'danger').length;

  const handleDialUssd = () => {
    Linking.openURL(`tel:${encodeURIComponent('*384*7507#')}`);
  };

  const handleUssdFirebaseSync = async () => {
    const res = await syncUssdRegistration(ussdPhone);
    setUssdStatus(
      res.synced
        ? `Registered ${res.docId} (USSD + Mobile synced)`
        : `Saved locally for ${res.docId}`
    );
  };

  const openUssd = () => {
    setUssdStatus(null);
    setUssdModalOpen(true);
  };

  const quickActions = [
    {
      key: 'ai',
      label: dict.actionAskAi,
      icon: <Sparkles size={22} color={Colors.textWhite} strokeWidth={2.2} />,
      gradient: Gradients.ai,
      onPress: () => router.push('/advisor'),
    },
    {
      key: 'crops',
      label: dict.actionCropGuide,
      icon: <Sprout size={22} color={Colors.primary} strokeWidth={2.2} />,
      bg: Colors.mintSoft,
      onPress: () => router.push('/(tabs)/crops'),
    },
    {
      key: 'alerts',
      label: dict.actionAlerts,
      icon: <BellRing size={22} color={Colors.danger} strokeWidth={2.2} />,
      bg: Colors.dangerSoft,
      badge: urgentAlerts,
      onPress: () => router.push('/(tabs)/alerts'),
    },
    {
      key: 'ussd',
      label: dict.actionOffline,
      icon: <Smartphone size={22} color={Colors.info} strokeWidth={2.2} />,
      bg: Colors.infoSoft,
      onPress: openUssd,
    },
  ];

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
        <AiNotchWidget />

        {/* Weather hero */}
        <LinearGradient
          colors={Gradients.sky[weather.condition]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.weatherHero}>
          <View style={styles.heroGlow} />
          <View style={styles.weatherTopRow}>
            <View style={styles.glassPill}>
              <CalendarDays size={13} color={Colors.textWhite} strokeWidth={2.4} />
              <Text style={styles.glassPillText}>{weather.dateLabel}</Text>
            </View>
            <View style={styles.glassPill}>
              <View
                style={[
                  styles.liveDot,
                  { backgroundColor: weather.isLive ? '#7CFC8A' : '#FFD166' },
                ]}
              />
              <Text style={styles.glassPillText}>
                {weather.isLive ? 'Live' : 'Offline'} · Meteo
              </Text>
            </View>
          </View>

          <View style={styles.weatherMainRow}>
            <View style={styles.weatherMainText}>
              <Text style={styles.tempText}>
                {weather.temperature}
                <Text style={styles.tempUnit}>°C</Text>
              </Text>
              <Text style={styles.conditionText}>{weather.conditionLabel}</Text>
              {today && (
                <Text style={styles.highLowText}>
                  {dict.highLow
                    .replace('{max}', String(today.tempMax))
                    .replace('{min}', String(today.tempMin))}
                </Text>
              )}
            </View>
            <View style={styles.heroIconCircle}>
              <ConditionIcon condition={weather.condition} size={54} color={Colors.textWhite} />
            </View>
          </View>

          <View style={styles.heroStatsRow}>
            <View style={styles.heroStat}>
              <Umbrella size={16} color={Colors.textWhite} strokeWidth={2.2} />
              <Text style={styles.heroStatValue}>{weather.rainChance}%</Text>
              <Text style={styles.heroStatLabel}>{dict.rainChance}</Text>
            </View>
            <View style={styles.heroStatDivider} />
            <View style={styles.heroStat}>
              <Droplets size={16} color={Colors.textWhite} strokeWidth={2.2} />
              <Text style={styles.heroStatValue}>{weather.rainMm} mm</Text>
              <Text style={styles.heroStatLabel}>{dict.rainfall}</Text>
            </View>
            <View style={styles.heroStatDivider} />
            <View style={styles.heroStat}>
              <CloudRain size={16} color={Colors.textWhite} strokeWidth={2.2} />
              <Text style={styles.heroStatValue}>{weather.steadyRainDays}/7</Text>
              <Text style={styles.heroStatLabel}>{dict.rainyDays}</Text>
            </View>
          </View>
        </LinearGradient>

        {/* Planting status */}
        <LinearGradient
          colors={Gradients.brand}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.plantingCard}>
          <View style={styles.plantingTopRow}>
            <View style={styles.plantingTextWrap}>
              <Text style={styles.plantingKicker}>{dict.plantingStatus}</Text>
              <Text style={styles.plantingTitle}>{plantingHeadline}</Text>
              <Text style={styles.plantingSub}>{plantingSub}</Text>
            </View>
            <View style={styles.scoreRing}>
              <Text style={styles.scoreValue}>{telemetry.plantingScore}</Text>
              <Text style={styles.scoreMax}>/100</Text>
            </View>
          </View>
          <View style={styles.plantingFooter}>
            <View style={styles.plantingFooterLabels}>
              <Text style={styles.plantingFooterLabel}>{dict.plantingScore}</Text>
              <Text style={styles.plantingVerdict}>{telemetry.plantingVerdict}</Text>
            </View>
            <ProgressBar
              value={telemetry.plantingScore}
              color={Colors.onBrand}
              track="rgba(255,255,255,0.18)"
            />
          </View>
        </LinearGradient>

        {/* Quick actions */}
        <View style={styles.actionsRow}>
          {quickActions.map((action) => (
            <ScalePressable
              key={action.key}
              style={styles.actionItem}
              onPress={action.onPress}
              accessibilityRole="button"
              accessibilityLabel={action.label}>
              {action.gradient ? (
                <LinearGradient
                  colors={action.gradient}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={styles.actionIcon}>
                  {action.icon}
                </LinearGradient>
              ) : (
                <View style={[styles.actionIcon, { backgroundColor: action.bg }]}>
                  {action.icon}
                </View>
              )}
              {!!action.badge && (
                <View style={styles.actionBadge}>
                  <Text style={styles.actionBadgeText}>{action.badge}</Text>
                </View>
              )}
              <Text style={styles.actionLabel} numberOfLines={1}>
                {action.label}
              </Text>
            </ScalePressable>
          ))}
        </View>

        <FarmToolsSection />

        {/* Farm insights */}
        <SectionHeader title={dict.farmInsights} meta={telemetry.seasonName} />
        <View style={styles.grid}>
          <View style={styles.gridRow}>
            <StatTile
              icon={<Droplets size={18} color={Colors.info} strokeWidth={2.2} />}
              tone={telemetry.soilMoistureTone === 'good' ? 'info' : telemetry.soilMoistureTone}
              label={dict.soilMoisture}
              value={`${telemetry.soilMoistureLabel} · ${telemetry.cumulativeRainMm}mm`}
            />
            <StatTile
              icon={
                <Bug
                  size={18}
                  color={
                    telemetry.diseaseRiskTone === 'good'
                      ? Colors.success
                      : telemetry.diseaseRiskTone === 'warn'
                        ? Colors.warning
                        : Colors.danger
                  }
                  strokeWidth={2.2}
                />
              }
              tone={telemetry.diseaseRiskTone}
              label={dict.diseaseRisk}
              value={telemetry.diseaseRiskLabel}
            />
          </View>
          <View style={styles.gridRow}>
            <StatTile
              icon={<Leaf size={18} color={Colors.primary} strokeWidth={2.2} />}
              tone="good"
              label={dict.yourFarm}
              value={profile.crops
                .slice(0, 3)
                .map((c) => getCropDisplayName(c, profile.language, true))
                .join(', ')}
            />
            <StatTile
              icon={<Mountain size={18} color={Colors.textSecondary} strokeWidth={2.2} />}
              label={dict.climateZone}
              value={telemetry.zone.name[profile.language]}
            />
          </View>
        </View>

        {/* 7-day forecast */}
        <SectionHeader title={dict.sevenDayForecast} meta={dict.rainPercent} />
        <Card padded={false} style={styles.forecastCard}>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.forecastList}>
            {weather.forecast.map((day, idx) => {
              const isToday = idx === 0;
              const barHeight = Math.max(6, Math.round((day.rainChance / maxRainChance) * 44));
              return (
                <View
                  key={day.date}
                  style={[styles.forecastDay, isToday && styles.forecastDayToday]}>
                  <Text style={[styles.forecastDayLabel, isToday && styles.forecastTodayText]}>
                    {day.dayLabel}
                  </Text>
                  <ConditionIcon
                    condition={day.condition}
                    size={24}
                    color={isToday ? Colors.textWhite : forecastIconColor(day.condition, Colors)}
                  />
                  <View style={styles.rainBarTrack}>
                    <View
                      style={[
                        styles.rainBar,
                        { height: barHeight },
                        isToday && styles.rainBarToday,
                      ]}
                    />
                  </View>
                  <Text style={[styles.forecastPct, isToday && styles.forecastTodayText]}>
                    {day.rainChance}%
                  </Text>
                  <Text style={[styles.forecastTemp, isToday && styles.forecastTodaySub]}>
                    {day.tempMax}° / {day.tempMin}°
                  </Text>
                </View>
              );
            })}
          </ScrollView>
        </Card>

        {/* Offline USSD banner */}
        <ScalePressable style={styles.ussdBanner} onPress={openUssd}>
          <IconBadge bg="rgba(255,255,255,0.12)" size={44}>
            <Phone size={20} color={Colors.onBrand} strokeWidth={2.2} />
          </IconBadge>
          <View style={styles.ussdTextWrap}>
            <Text style={styles.ussdTitle}>{dict.offlineTitle}</Text>
            <Text style={styles.ussdSub}>{dict.offlineSub}</Text>
          </View>
          <ChevronRight size={20} color={Colors.textOnDarkMuted} strokeWidth={2.2} />
        </ScalePressable>
      </ScrollView>

      <AiFab />

      {/* USSD bottom sheet */}
      <Modal
        visible={ussdModalOpen}
        transparent
        animationType="slide"
        onRequestClose={() => setUssdModalOpen(false)}>
        <Pressable style={styles.modalBackdrop} onPress={() => setUssdModalOpen(false)}>
          <Pressable style={styles.sheet} onPress={(e) => e.stopPropagation()}>
            <View style={styles.sheetHandle} />
            <View style={styles.sheetHeader}>
              <IconBadge tone="info" size={44}>
                <Smartphone size={22} color={Colors.info} strokeWidth={2.2} />
              </IconBadge>
              <View style={{ flex: 1 }}>
                <Text style={styles.modalTitle}>{dict.ussdSimulatorTitle}</Text>
                <Text style={styles.modalDesc}>{dict.ussdSimulatorDesc}</Text>
              </View>
              <Pressable
                onPress={() => setUssdModalOpen(false)}
                hitSlop={10}
                style={styles.closeBtn}
                accessibilityLabel={dict.dismiss}>
                <X size={18} color={Colors.textSecondary} />
              </Pressable>
            </View>

            <View style={styles.ussdCodeBox}>
              <Text style={styles.ussdCodeText}>*384*7507#</Text>
            </View>

            <Text style={styles.inputLabel}>{dict.phoneNumberLabel}</Text>
            <TextInput
              value={ussdPhone}
              onChangeText={setUssdPhone}
              keyboardType="phone-pad"
              placeholder="+250 7XX XXX XXX"
              placeholderTextColor={Colors.textMuted}
              style={styles.phoneInput}
            />

            {!!ussdStatus && <Text style={styles.syncStatusText}>{ussdStatus}</Text>}

            <View style={styles.modalActions}>
              <ScalePressable style={styles.dialBtn} onPress={handleDialUssd}>
                <Phone size={17} color={Colors.textWhite} strokeWidth={2.2} />
                <Text style={styles.dialBtnText}>{dict.dialNow}</Text>
              </ScalePressable>
              <ScalePressable style={styles.ussdSyncBtn} onPress={handleUssdFirebaseSync}>
                <Text style={styles.ussdSyncBtnText}>{dict.registerViaUssd}</Text>
              </ScalePressable>
            </View>
          </Pressable>
        </Pressable>
      </Modal>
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

  // Weather hero
  weatherHero: {
    borderRadius: Radius.xl,
    padding: Spacing.xl,
    overflow: 'hidden',
    ...Shadows.colored('rgba(10, 94, 148, 0.28)'),
  },
  heroGlow: {
    position: 'absolute',
    width: 220,
    height: 220,
    borderRadius: 110,
    right: -60,
    top: -70,
    backgroundColor: 'rgba(255,255,255,0.12)',
  },
  weatherTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  glassPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(255,255,255,0.18)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.22)',
    borderRadius: Radius.pill,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  glassPillText: {
    color: Colors.textWhite,
    fontSize: 12,
    fontWeight: '700',
  },
  liveDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  weatherMainRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: Spacing.lg,
  },
  weatherMainText: {
    flex: 1,
  },
  tempText: {
    ...Type.display,
    color: Colors.textWhite,
    lineHeight: 64,
  },
  tempUnit: {
    fontSize: 26,
    fontWeight: '700',
    letterSpacing: 0,
  },
  conditionText: {
    color: Colors.textWhite,
    fontSize: 18,
    fontWeight: '700',
  },
  highLowText: {
    color: Colors.textOnDarkMuted,
    fontSize: 14,
    fontWeight: '600',
    marginTop: 2,
  },
  heroIconCircle: {
    width: 96,
    height: 96,
    borderRadius: 48,
    backgroundColor: 'rgba(255,255,255,0.16)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroStatsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: Spacing.xl,
    backgroundColor: 'rgba(0,0,0,0.14)',
    borderRadius: Radius.lg,
    paddingVertical: Spacing.md,
  },
  heroStat: {
    flex: 1,
    alignItems: 'center',
    gap: 3,
  },
  heroStatDivider: {
    width: 1,
    height: 36,
    backgroundColor: 'rgba(255,255,255,0.22)',
  },
  heroStatValue: {
    color: Colors.textWhite,
    fontSize: 16,
    fontWeight: '800',
  },
  heroStatLabel: {
    color: Colors.textOnDarkMuted,
    fontSize: 11,
    fontWeight: '600',
  },

  // Planting
  plantingCard: {
    borderRadius: Radius.xl,
    padding: Spacing.xl,
    gap: Spacing.lg,
    ...Shadows.colored('rgba(18, 63, 23, 0.3)'),
  },
  plantingTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.lg,
  },
  plantingTextWrap: {
    flex: 1,
  },
  plantingKicker: {
    ...Type.overline,
    color: Colors.onBrand,
    marginBottom: 6,
  },
  plantingTitle: {
    color: Colors.textWhite,
    fontSize: 22,
    fontWeight: '800',
    lineHeight: 27,
  },
  plantingSub: {
    color: Colors.textOnDarkMuted,
    fontSize: 14,
    marginTop: 6,
    lineHeight: 19,
  },
  scoreRing: {
    width: 78,
    height: 78,
    borderRadius: 39,
    borderWidth: 5,
    borderColor: Colors.onBrand,
    backgroundColor: 'rgba(255,255,255,0.08)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  scoreValue: {
    color: Colors.textWhite,
    fontSize: 24,
    fontWeight: '800',
    lineHeight: 26,
  },
  scoreMax: {
    color: Colors.textOnDarkMuted,
    fontSize: 11,
    fontWeight: '700',
  },
  plantingFooter: {
    gap: 8,
  },
  plantingFooterLabels: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  plantingFooterLabel: {
    color: Colors.textOnDarkMuted,
    fontSize: 12,
    fontWeight: '600',
  },
  plantingVerdict: {
    color: Colors.onBrand,
    fontSize: 12,
    fontWeight: '800',
  },

  // Quick actions
  actionsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: Spacing.sm,
  },
  actionItem: {
    flex: 1,
    alignItems: 'center',
    gap: 8,
    paddingVertical: Spacing.md,
    backgroundColor: Colors.card,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.divider,
    ...Shadows.sm,
  },
  actionIcon: {
    width: 48,
    height: 48,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionBadge: {
    position: 'absolute',
    top: 6,
    right: 10,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    paddingHorizontal: 4,
    backgroundColor: Colors.danger,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionBadgeText: {
    color: Colors.textWhite,
    fontSize: 10,
    fontWeight: '800',
  },
  actionLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.textPrimary,
    paddingHorizontal: 4,
  },

  // Insights grid
  grid: {
    gap: Spacing.md,
    marginTop: -Spacing.xs,
  },
  gridRow: {
    flexDirection: 'row',
    gap: Spacing.md,
  },

  // Forecast
  forecastCard: {
    marginTop: -Spacing.xs,
  },
  forecastList: {
    padding: Spacing.sm,
    gap: 4,
  },
  forecastDay: {
    width: 66,
    alignItems: 'center',
    gap: 8,
    paddingVertical: Spacing.md,
    borderRadius: Radius.md,
  },
  forecastDayToday: {
    backgroundColor: Colors.weatherBlueDark,
  },
  forecastDayLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.textSecondary,
  },
  forecastTodayText: {
    color: Colors.textWhite,
  },
  forecastTodaySub: {
    color: Colors.textOnDarkMuted,
  },
  rainBarTrack: {
    height: 44,
    width: 8,
    borderRadius: 4,
    backgroundColor: Colors.pillBg,
    justifyContent: 'flex-end',
    overflow: 'hidden',
  },
  rainBar: {
    width: 8,
    borderRadius: 4,
    backgroundColor: Colors.weatherBlue,
  },
  rainBarToday: {
    backgroundColor: Colors.textWhite,
  },
  forecastPct: {
    fontSize: 14,
    fontWeight: '800',
    color: Colors.textPrimary,
  },
  forecastTemp: {
    fontSize: 11,
    fontWeight: '600',
    color: Colors.textMuted,
    marginTop: -4,
  },

  // USSD banner
  ussdBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    backgroundColor: Colors.notchBg,
    borderRadius: Radius.lg,
    padding: Spacing.lg,
    ...Shadows.md,
  },
  ussdTextWrap: {
    flex: 1,
  },
  ussdTitle: {
    color: Colors.textWhite,
    fontSize: 16,
    fontWeight: '800',
  },
  ussdSub: {
    color: Colors.textOnDarkMuted,
    fontSize: 13,
    marginTop: 2,
    lineHeight: 18,
  },

  // Sheet
  modalBackdrop: {
    flex: 1,
    backgroundColor: Colors.overlay,
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: Colors.card,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    padding: Spacing.xl,
    paddingBottom: 34,
  },
  sheetHandle: {
    alignSelf: 'center',
    width: 44,
    height: 5,
    borderRadius: 3,
    backgroundColor: Colors.border,
    marginBottom: Spacing.lg,
  },
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.md,
    marginBottom: Spacing.lg,
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: Colors.pillBg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: Colors.textPrimary,
  },
  modalDesc: {
    fontSize: 13,
    color: Colors.textSecondary,
    lineHeight: 19,
    marginTop: 3,
  },
  ussdCodeBox: {
    backgroundColor: Colors.mintSoft,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: Colors.mintBorder,
    paddingVertical: Spacing.lg,
    alignItems: 'center',
    marginBottom: Spacing.lg,
  },
  ussdCodeText: {
    fontSize: 28,
    fontWeight: '800',
    color: Colors.primary,
    letterSpacing: 2,
  },
  inputLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.textPrimary,
    marginBottom: 6,
  },
  phoneInput: {
    borderWidth: 1.2,
    borderColor: Colors.border,
    backgroundColor: Colors.cardSubtle,
    borderRadius: Radius.md,
    paddingHorizontal: 14,
    paddingVertical: 13,
    fontSize: 16,
    color: Colors.textPrimary,
    marginBottom: Spacing.md,
  },
  syncStatusText: {
    fontSize: 13,
    color: Colors.primary,
    fontWeight: '600',
    marginBottom: Spacing.md,
  },
  modalActions: {
    flexDirection: 'row',
    gap: 10,
  },
  dialBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: Colors.primary,
    borderRadius: Radius.md,
    paddingVertical: 14,
  },
  dialBtnText: {
    color: Colors.textWhite,
    fontWeight: '800',
    fontSize: 14,
  },
  ussdSyncBtn: {
    flex: 1,
    backgroundColor: Colors.mintSoft,
    borderRadius: Radius.md,
    paddingVertical: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ussdSyncBtnText: {
    color: Colors.primaryDark,
    fontWeight: '800',
    fontSize: 14,
  },
})
);
