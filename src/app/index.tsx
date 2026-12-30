import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { ArrowRight, Check, Leaf, Wifi } from 'lucide-react-native';
import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Gradients, Shadows } from '@/constants/colors';
import { t } from '@/constants/i18n';
import { useApp } from '@/context/AppContext';
import { LanguageCode } from '@/types/app';
import { makeStyles, useColors } from '@/context/ThemeContext';

const LANGUAGES: {
  code: LanguageCode;
  badge: string;
  name: string;
  subtitle: string;
}[] = [
  {
    code: 'rw',
    badge: 'RW',
    name: 'Kinyarwanda',
    subtitle: "Ururimi rw'ikinyarwanda",
  },
  {
    code: 'en',
    badge: 'EN',
    name: 'English',
    subtitle: 'English language',
  },
  {
    code: 'fr',
    badge: 'FR',
    name: 'Français',
    subtitle: 'Langue française',
  },
];

export default function WelcomeScreen() {
  const Colors = useColors();
  const styles = useStyles();
  const router = useRouter();
  const { profile, isHydrated, updateProfile } = useApp();
  const [chosenLang, setSelectedLang] = useState<LanguageCode | null>(null);
  const selectedLang = chosenLang ?? profile.language ?? 'rw';

  useEffect(() => {
    if (isHydrated) {
      if (profile.onboardingCompleted) {
        router.replace('/(tabs)');
      }
    }
  }, [isHydrated, profile.onboardingCompleted, profile.language, router]);

  if (!isHydrated) {
    return (
      <View style={styles.loader}>
        <ActivityIndicator size="large" color={Colors.primary} />
      </View>
    );
  }

  const dict = t(selectedLang);

  const handleContinue = async () => {
    await updateProfile({ language: selectedLang });
    router.push('/farm-setup');
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView
        contentContainerStyle={styles.container}
        showsVerticalScrollIndicator={false}>
        <LinearGradient
          colors={Gradients.brand}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.heroSection}>
          <View style={styles.heroGlow} />
          <View style={styles.logoBox}>
            <Leaf size={34} color={Colors.primary} strokeWidth={2.4} />
            <View style={styles.signalIcon}>
              <Wifi size={16} color={Colors.weatherBlue} strokeWidth={2.6} />
            </View>
          </View>

          <Text style={styles.title}>{dict.appName}</Text>
          <Text style={styles.subtitle}>{dict.tagline}</Text>
        </LinearGradient>

        <View style={styles.selectorSection}>
          <Text style={styles.sectionLabel}>{dict.chooseLanguage}</Text>

          <View style={styles.cardList}>
            {LANGUAGES.map((lang) => {
              const isSelected = selectedLang === lang.code;
              return (
                <Pressable
                  key={lang.code}
                  onPress={() => setSelectedLang(lang.code)}
                  style={({ pressed }) => [
                    styles.langCard,
                    isSelected && styles.langCardSelected,
                    pressed && styles.pressed,
                  ]}
                  accessibilityRole="radio"
                  accessibilityState={{ selected: isSelected }}>
                  <View style={[styles.badgeCircle, isSelected && styles.badgeCircleSelected]}>
                    <Text style={[styles.badgeText, isSelected && styles.badgeTextSelected]}>
                      {lang.badge}
                    </Text>
                  </View>

                  <View style={styles.langTextWrap}>
                    <Text style={styles.langName}>{lang.name}</Text>
                    <Text style={styles.langSub}>{lang.subtitle}</Text>
                  </View>

                  {isSelected ? (
                    <View style={styles.checkFilled}>
                      <Check size={15} color={Colors.textWhite} strokeWidth={3} />
                    </View>
                  ) : (
                    <View style={styles.radioEmpty} />
                  )}
                </Pressable>
              );
            })}
          </View>
        </View>
      </ScrollView>

      <View style={styles.footer}>
        <Pressable
          style={({ pressed }) => [styles.continueBtn, pressed && styles.pressed]}
          onPress={handleContinue}>
          <Text style={styles.continueText}>{dict.continueBtn}</Text>
          <ArrowRight size={20} color={Colors.textWhite} strokeWidth={2.4} />
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

const useStyles = makeStyles((Colors) =>
  StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  loader: {
    flex: 1,
    backgroundColor: Colors.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
  container: {
    flexGrow: 1,
    paddingHorizontal: 22,
    paddingTop: 32,
    paddingBottom: 24,
    justifyContent: 'space-between',
  },
  heroSection: {
    alignItems: 'center',
    marginTop: 4,
    marginBottom: 30,
    paddingVertical: 36,
    paddingHorizontal: 20,
    borderRadius: 30,
    overflow: 'hidden',
    ...Shadows.colored('rgba(18, 63, 23, 0.3)'),
  },
  heroGlow: {
    position: 'absolute',
    width: 240,
    height: 240,
    borderRadius: 120,
    right: -80,
    top: -90,
    backgroundColor: 'rgba(196, 249, 184, 0.14)',
  },
  logoBox: {
    width: 84,
    height: 84,
    borderRadius: 26,
    backgroundColor: Colors.onBrand,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 18,
    ...Shadows.lg,
  },
  signalIcon: {
    position: 'absolute',
    top: 12,
    right: 12,
    transform: [{ rotate: '40deg' }],
  },
  title: {
    fontSize: 32,
    fontWeight: '800',
    color: Colors.textWhite,
    letterSpacing: -0.5,
  },
  subtitle: {
    fontSize: 16,
    color: Colors.textOnDarkMuted,
    textAlign: 'center',
    marginTop: 8,
    lineHeight: 22,
    maxWidth: 270,
  },
  selectorSection: {
    flex: 1,
    justifyContent: 'center',
  },
  sectionLabel: {
    fontSize: 18,
    fontWeight: '700',
    color: Colors.textPrimary,
    textAlign: 'center',
    marginBottom: 18,
  },
  cardList: {
    gap: 14,
  },
  langCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.card,
    borderRadius: 18,
    padding: 16,
    borderWidth: 1.5,
    borderColor: Colors.border,
    gap: 14,
    ...Shadows.sm,
  },
  langCardSelected: {
    borderColor: Colors.primary,
    borderWidth: 2,
    backgroundColor: Colors.surfaceSelected,
  },
  badgeCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: Colors.pillBg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeCircleSelected: {
    backgroundColor: Colors.mint,
  },
  badgeText: {
    fontSize: 14,
    fontWeight: '800',
    color: Colors.textSecondary,
  },
  badgeTextSelected: {
    color: Colors.primaryDark,
  },
  langTextWrap: {
    flex: 1,
  },
  langName: {
    fontSize: 18,
    fontWeight: '700',
    color: Colors.textPrimary,
  },
  langSub: {
    fontSize: 14,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  checkFilled: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioEmpty: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: Colors.borderStrong,
  },
  footer: {
    paddingHorizontal: 22,
    paddingBottom: 20,
    paddingTop: 10,
    backgroundColor: Colors.background,
  },
  continueBtn: {
    backgroundColor: Colors.primary,
    borderRadius: 16,
    paddingVertical: 17,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    ...Shadows.colored('rgba(31, 94, 36, 0.35)'),
  },
  continueText: {
    color: Colors.textWhite,
    fontSize: 17,
    fontWeight: '700',
  },
  pressed: {
    opacity: 0.85,
  },
})
);
