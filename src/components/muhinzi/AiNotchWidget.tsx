import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { CloudRain, Sparkles, Volume2, VolumeX } from 'lucide-react-native';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Colors } from '@/constants/colors';
import { getCropDisplayName, t } from '@/constants/i18n';
import { useApp } from '@/context/AppContext';

export function AiNotchWidget() {
  const router = useRouter();
  const { profile, weather, notchExpanded, setNotchExpanded, speakText, isSpeaking } = useApp();
  const dict = t(profile.language);
  const primaryCrop = profile.crops[0] ?? 'beans';
  const cropName = getCropDisplayName(primaryCrop, profile.language, true);

  const adviceText =
    profile.language === 'rw'
      ? `Imvura iringaniye mu minsi ${weather.steadyRainDays} ituma ubutaka buhehera. Ni byiza gutera ${cropName.toLowerCase()} uyu munsi.`
      : profile.language === 'fr'
        ? `Pluies régulières pendant ${weather.steadyRainDays} jours. Idéal pour planter vos ${cropName.toLowerCase()} aujourd'hui.`
        : `Steady rain for ${weather.steadyRainDays} days keeps soil moist. Safe to plant climbing ${cropName.toLowerCase()} 3 cm deep today.`;

  if (!notchExpanded) {
    return (
      <Pressable
        onPress={() => setNotchExpanded(true)}
        style={({ pressed }) => [styles.compactPill, pressed && styles.pressed]}
        accessibilityRole="button"
        accessibilityLabel="Expand MuhinziAlert AI Live Advice">
        <LinearGradient
          colors={[Colors.aiGreen, Colors.aiTeal, Colors.aiBlue]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.compactAvatar}>
          <Sparkles size={18} color={Colors.textWhite} strokeWidth={2.2} />
        </LinearGradient>

        <View style={styles.compactCenter}>
          <Text style={styles.compactTitle}>MuhinziAlert AI</Text>
          <Text style={styles.compactSubtitle}>
            {weather.temperature}°C • {weather.rainChance}% {dict.rainPercent.replace(' %', '')}
          </Text>
        </View>

        <View style={styles.plantBadge}>
          <Text style={styles.plantBadgeText}>
            {dict.plantPrefix} {cropName}
          </Text>
        </View>
      </Pressable>
    );
  }

  return (
    <View style={styles.expandedCard}>
      <Pressable style={styles.expandedHeader} onPress={() => setNotchExpanded(false)}>
        <LinearGradient
          colors={[Colors.aiGreen, Colors.aiTeal, Colors.aiBlue]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.expandedAvatar}>
          <Sparkles size={22} color={Colors.textWhite} strokeWidth={2.2} />
        </LinearGradient>

        <View style={styles.expandedTitleWrap}>
          <Text style={styles.expandedTitle}>
            {profile.district} {dict.liveAdvice}
          </Text>
          <Text style={styles.expandedMeta}>
            Meteo: {weather.temperature}°C • {weather.rainChance}% Rain ({weather.rainMm}mm)
          </Text>
        </View>

        <CloudRain size={24} color={Colors.notchMintText} strokeWidth={2} />
      </Pressable>

      <Text style={styles.adviceText}>{adviceText}</Text>

      <View style={styles.actionsRow}>
        <Pressable
          style={({ pressed }) => [styles.listenBtnWrap, pressed && styles.pressed]}
          onPress={() => speakText(adviceText)}>
          <LinearGradient
            colors={[Colors.primary, Colors.aiTeal, Colors.weatherBlue]}
            start={{ x: 0, y: 0.5 }}
            end={{ x: 1, y: 0.5 }}
            style={styles.listenBtn}>
            {isSpeaking ? (
              <VolumeX size={18} color={Colors.textWhite} strokeWidth={2.2} />
            ) : (
              <Volume2 size={18} color={Colors.textWhite} strokeWidth={2.2} />
            )}
            <Text style={styles.listenBtnText}>
              {isSpeaking ? dict.stopListening : dict.listenUmva}
            </Text>
          </LinearGradient>
        </Pressable>

        <Pressable
          style={({ pressed }) => [styles.askBtn, pressed && styles.pressed]}
          onPress={() => {
            setNotchExpanded(false);
            router.push('/(tabs)/advisor');
          }}>
          <Text style={styles.askBtnText}>{dict.askAi}</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  compactPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.notchBg,
    borderRadius: 32,
    paddingVertical: 8,
    paddingHorizontal: 10,
    gap: 10,
    borderWidth: 1,
    borderColor: '#32372F',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.22,
    shadowRadius: 8,
    elevation: 6,
  },
  compactAvatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.35)',
  },
  compactCenter: {
    flex: 1,
  },
  compactTitle: {
    color: Colors.textWhite,
    fontSize: 13,
    fontWeight: '700',
  },
  compactSubtitle: {
    color: Colors.notchMintText,
    fontSize: 12,
    fontWeight: '600',
  },
  plantBadge: {
    backgroundColor: Colors.primary,
    borderRadius: 18,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  plantBadgeText: {
    color: Colors.textWhite,
    fontSize: 12,
    fontWeight: '700',
  },
  expandedCard: {
    backgroundColor: Colors.notchBg,
    borderRadius: 24,
    padding: 16,
    borderWidth: 1,
    borderColor: '#32372F',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.28,
    shadowRadius: 14,
    elevation: 10,
  },
  expandedHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 12,
  },
  expandedAvatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: 'rgba(255,255,255,0.4)',
  },
  expandedTitleWrap: {
    flex: 1,
  },
  expandedTitle: {
    color: Colors.textWhite,
    fontSize: 16,
    fontWeight: '700',
  },
  expandedMeta: {
    color: Colors.notchMintText,
    fontSize: 13,
    fontWeight: '600',
    marginTop: 2,
  },
  adviceText: {
    color: '#E5E9E2',
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 14,
  },
  actionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  listenBtnWrap: {
    flex: 1,
  },
  listenBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderRadius: 24,
    paddingVertical: 12,
    paddingHorizontal: 16,
  },
  listenBtnText: {
    color: Colors.textWhite,
    fontSize: 14,
    fontWeight: '700',
  },
  askBtn: {
    backgroundColor: Colors.notchButtonDark,
    borderRadius: 24,
    paddingVertical: 12,
    paddingHorizontal: 18,
  },
  askBtnText: {
    color: Colors.textWhite,
    fontSize: 14,
    fontWeight: '700',
  },
  pressed: {
    opacity: 0.85,
  },
});
