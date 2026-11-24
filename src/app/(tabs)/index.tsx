import * as Linking from 'expo-linking';
import {
  Check,
  CloudLightning,
  CloudRain,
  CloudSun,
  Droplet,
  Grip,
  Phone,
  Sun,
} from 'lucide-react-native';
import React, { useState } from 'react';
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
import { TopHeader } from '@/components/muhinzi/TopHeader';
import { Colors } from '@/constants/colors';
import { getCropDisplayName, t } from '@/constants/i18n';
import { useApp } from '@/context/AppContext';
import { DailyForecast } from '@/types/app';

export default function HomeDashboardScreen() {
  const {
    profile,
    weather,
    isLoadingWeather,
    refreshWeatherAndAlerts,
    syncUssdRegistration,
  } = useApp();
  const dict = t(profile.language);

  const [ussdModalOpen, setUssdModalOpen] = useState(false);
  const [ussdPhone, setUssdPhone] = useState(profile.phoneNumber || '+250 788 412 090');
  const [ussdStatus, setUssdStatus] = useState<string | null>(null);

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

  const renderForecastIcon = (condition: DailyForecast['condition'], isToday: boolean) => {
    const rainColor = isToday ? Colors.weatherBlueDark : '#185A82';
    switch (condition) {
      case 'storm':
        return <CloudLightning size={24} color={Colors.danger} strokeWidth={2} />;
      case 'rain':
        return <CloudRain size={24} color={rainColor} strokeWidth={2} />;
      case 'drizzle':
        return <Droplet size={24} color={rainColor} strokeWidth={2} fill={rainColor} />;
      case 'partly_cloudy':
        return <CloudSun size={24} color={Colors.textPrimary} strokeWidth={2} />;
      default:
        return <Sun size={24} color={Colors.warning} strokeWidth={2} />;
    }
  };

  const handleDialUssd = () => {
    const encoded = encodeURIComponent('*384*7507#');
    Linking.openURL(`tel:${encoded}`);
  };

  const handleUssdFirebaseSync = async () => {
    const res = await syncUssdRegistration(ussdPhone);
    setUssdStatus(
      res.synced
        ? `Registered ${res.docId} in Firebase (USSD + Mobile synced)`
        : `Saved locally for ${res.docId} (add Firebase keys in .env to sync online)`
    );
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
        {/* Expandable AI Notch Live Advice Widget (AI Notch Widget.pdf) */}
        <AiNotchWidget />

        {/* Blue Weather Hero Card */}
        <View style={styles.weatherHero}>
          <View style={styles.weatherTopRow}>
            <View style={styles.datePill}>
              <Text style={styles.datePillText}>{weather.dateLabel}</Text>
            </View>
            <View style={styles.rainChancePill}>
              <Text style={styles.rainChancePillText}>
                {weather.rainChance}% {dict.rainChance}
              </Text>
            </View>
          </View>

          <View style={styles.weatherMainRow}>
            <View>
              <Text style={styles.tempText}>{weather.temperature}°C</Text>
              <View style={styles.conditionPill}>
                <Text style={styles.conditionPillText}>{weather.conditionLabel}</Text>
              </View>
            </View>

            <View style={styles.weatherIconBadge}>
              <CloudRain size={38} color={Colors.textWhite} strokeWidth={2} />
            </View>
          </View>
        </View>

        {/* Deep Forest Green Planting Status Card */}
        <View style={styles.plantingCard}>
          <View style={styles.plantingCheckCircle}>
            <Check size={24} color={Colors.primaryDark} strokeWidth={3} />
          </View>
          <View style={styles.plantingTextWrap}>
            <Text style={styles.plantingKicker}>{dict.plantingStatus}</Text>
            <Text style={styles.plantingTitle}>{plantingHeadline}</Text>
            <Text style={styles.plantingSub}>{plantingSub}</Text>
          </View>
        </View>

        {/* 7-Day Forecast */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>{dict.sevenDayForecast}</Text>
          <Text style={styles.sectionMeta}>{dict.rainPercent}</Text>
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.forecastList}>
          {weather.forecast.map((day, idx) => {
            const isToday = idx === 0;
            return (
              <View
                key={day.date}
                style={[styles.forecastCard, isToday && styles.forecastCardToday]}>
                <Text style={[styles.forecastDay, isToday && styles.forecastDayToday]}>
                  {day.dayLabel}
                </Text>
                <View style={styles.forecastIconWrap}>
                  {renderForecastIcon(day.condition, isToday)}
                </View>
                <Text style={[styles.forecastPct, isToday && styles.forecastPctToday]}>
                  {day.rainChance}%
                </Text>
              </View>
            );
          })}
        </ScrollView>

        {/* Offline USSD Banner */}
        <Pressable
          style={({ pressed }) => [styles.ussdBanner, pressed && styles.pressed]}
          onPress={() => {
            setUssdStatus(null);
            setUssdModalOpen(true);
          }}>
          <Grip size={22} color={Colors.primary} strokeWidth={2.2} />
          <Text style={styles.ussdText}>
            {dict.noInternetDial}{' '}
            <Text style={styles.ussdCode}>*384*7507#</Text> {dict.onAnyPhone}
          </Text>
        </Pressable>
      </ScrollView>

      <AiFab />

      {/* USSD Dial + Firebase Registration Modal */}
      <Modal
        visible={ussdModalOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setUssdModalOpen(false)}>
        <Pressable style={styles.modalBackdrop} onPress={() => setUssdModalOpen(false)}>
          <Pressable style={styles.modalCard} onPress={(e) => e.stopPropagation()}>
            <Text style={styles.modalTitle}>{dict.ussdSimulatorTitle}</Text>
            <Text style={styles.modalDesc}>{dict.ussdSimulatorDesc}</Text>

            <Text style={styles.inputLabel}>{dict.phoneNumberLabel}</Text>
            <TextInput
              value={ussdPhone}
              onChangeText={setUssdPhone}
              keyboardType="phone-pad"
              placeholder="+250 788 412 090"
              placeholderTextColor={Colors.textMuted}
              style={styles.phoneInput}
            />

            {ussdStatus && <Text style={styles.syncStatusText}>{ussdStatus}</Text>}

            <View style={styles.modalActions}>
              <Pressable style={styles.dialBtn} onPress={handleDialUssd}>
                <Phone size={16} color={Colors.textWhite} />
                <Text style={styles.dialBtnText}>{dict.dialNow}</Text>
              </Pressable>
              <Pressable style={styles.ussdSyncBtn} onPress={handleUssdFirebaseSync}>
                <Text style={styles.ussdSyncBtnText}>{dict.registerViaUssd}</Text>
              </Pressable>
            </View>
          </Pressable>
        </Pressable>
      </Modal>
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
    gap: 16,
  },
  weatherHero: {
    backgroundColor: Colors.weatherBlue,
    borderRadius: 22,
    padding: 18,
  },
  weatherTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  datePill: {
    backgroundColor: 'rgba(0, 72, 118, 0.35)',
    borderRadius: 18,
    paddingHorizontal: 14,
    paddingVertical: 6,
  },
  datePillText: {
    color: Colors.textWhite,
    fontSize: 13,
    fontWeight: '700',
  },
  rainChancePill: {
    backgroundColor: Colors.textWhite,
    borderRadius: 18,
    paddingHorizontal: 14,
    paddingVertical: 6,
  },
  rainChancePillText: {
    color: Colors.textPrimary,
    fontSize: 13,
    fontWeight: '700',
  },
  weatherMainRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  tempText: {
    fontSize: 48,
    fontWeight: '800',
    color: Colors.textWhite,
    letterSpacing: -1,
    lineHeight: 54,
  },
  conditionPill: {
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(0, 72, 118, 0.35)',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 5,
    marginTop: 6,
  },
  conditionPillText: {
    color: Colors.textWhite,
    fontSize: 14,
    fontWeight: '700',
  },
  weatherIconBadge: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: Colors.weatherBlueBadge,
    alignItems: 'center',
    justifyContent: 'center',
  },
  plantingCard: {
    backgroundColor: Colors.primary,
    borderRadius: 22,
    padding: 18,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },
  plantingCheckCircle: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: Colors.mint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  plantingTextWrap: {
    flex: 1,
  },
  plantingKicker: {
    color: '#CBEAC6',
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1,
    marginBottom: 4,
  },
  plantingTitle: {
    color: Colors.textWhite,
    fontSize: 21,
    fontWeight: '800',
    lineHeight: 26,
  },
  plantingSub: {
    color: '#DCF2D8',
    fontSize: 14,
    marginTop: 4,
    lineHeight: 19,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 2,
  },
  sectionTitle: {
    fontSize: 19,
    fontWeight: '800',
    color: Colors.textPrimary,
  },
  sectionMeta: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  forecastList: {
    gap: 10,
    paddingRight: 8,
  },
  forecastCard: {
    width: 78,
    backgroundColor: Colors.card,
    borderRadius: 16,
    paddingVertical: 14,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Colors.border,
  },
  forecastCardToday: {
    borderColor: Colors.weatherBlueDark,
    borderWidth: 2,
    backgroundColor: '#F6FBFF',
  },
  forecastDay: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  forecastDayToday: {
    color: Colors.textPrimary,
    fontWeight: '700',
  },
  forecastIconWrap: {
    marginVertical: 10,
  },
  forecastPct: {
    fontSize: 15,
    fontWeight: '700',
    color: Colors.textPrimary,
  },
  forecastPctToday: {
    color: Colors.weatherBlueDark,
  },
  ussdBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: Colors.pillBg,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingHorizontal: 14,
    paddingVertical: 14,
  },
  ussdText: {
    flex: 1,
    fontSize: 14,
    color: Colors.textPrimary,
    lineHeight: 20,
  },
  ussdCode: {
    fontWeight: '800',
    color: Colors.primary,
  },
  pressed: {
    opacity: 0.85,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'center',
    paddingHorizontal: 20,
  },
  modalCard: {
    backgroundColor: Colors.card,
    borderRadius: 22,
    padding: 20,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  modalTitle: {
    fontSize: 19,
    fontWeight: '800',
    color: Colors.textPrimary,
    marginBottom: 6,
  },
  modalDesc: {
    fontSize: 14,
    color: Colors.textSecondary,
    lineHeight: 20,
    marginBottom: 14,
  },
  inputLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.textPrimary,
    marginBottom: 6,
  },
  phoneInput: {
    borderWidth: 1.2,
    borderColor: Colors.borderStrong,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
    color: Colors.textPrimary,
    marginBottom: 12,
  },
  syncStatusText: {
    fontSize: 13,
    color: Colors.primary,
    fontWeight: '600',
    marginBottom: 12,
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
    gap: 6,
    backgroundColor: Colors.primary,
    borderRadius: 12,
    paddingVertical: 12,
  },
  dialBtnText: {
    color: Colors.textWhite,
    fontWeight: '700',
    fontSize: 14,
  },
  ussdSyncBtn: {
    flex: 1,
    backgroundColor: Colors.mint,
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ussdSyncBtnText: {
    color: Colors.primaryDark,
    fontWeight: '700',
    fontSize: 14,
  },
});
