import { LinearGradient } from 'expo-linear-gradient';
import {
  Check,
  Leaf,
  Lightbulb,
  Plus,
  Sparkles,
  Sprout,
  Thermometer,
  Tractor,
  Umbrella,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react-native';
import React, { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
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
  ProgressBar,
  ScalePressable,
  SectionHeader,
} from '@/components/ui/primitives';
import { Gradients, Radius, Shadows, Spacing, Type } from '@/constants/colors';
import { getCropDisplayName, t } from '@/constants/i18n';
import { useApp } from '@/context/AppContext';
import { getRwandaSeason } from '@/services/climateIntelligence';
import { getCropGuide } from '@/services/cropGuides';
import { AiCropMeteoAnalysis, analyzeCropWithMeteo } from '@/services/gemini';
import { CropId } from '@/types/app';
import { makeStyles, useColors } from '@/context/ThemeContext';

const DEFAULT_CROPS: CropId[] = ['beans', 'maize', 'irish_potatoes', 'cassava'];

export default function CropsScreen() {
  const Colors = useColors();
  const styles = useStyles();
  const { profile, weather, speakText, isSpeaking, updateProfile } = useApp();
  const dict = t(profile.language);

  const availableCrops = useMemo<CropId[]>(() => {
    const ordered = [...profile.crops, ...DEFAULT_CROPS];
    return Array.from(new Set(ordered));
  }, [profile.crops]);

  const [selectedCrop, setSelectedCrop] = useState<CropId>(availableCrops[0] ?? 'beans');
  const [analysisMap, setAnalysisMap] = useState<Record<string, AiCropMeteoAnalysis>>({});
  const [analyzing, setAnalyzing] = useState(false);

  const [addModalOpen, setAddModalOpen] = useState(false);
  const [newCropText, setNewCropText] = useState('');

  const guide = useMemo(
    () => getCropGuide(selectedCrop, profile.language),
    [selectedCrop, profile.language]
  );

  const cacheKey = `${selectedCrop}_${profile.district}_${profile.language}`;
  const aiAnalysis = analysisMap[cacheKey];

  useEffect(() => {
    let active = true;
    if (analysisMap[cacheKey]) {
      return;
    }

    (async () => {
      setAnalyzing(true);
      try {
        const res = await analyzeCropWithMeteo(selectedCrop, profile, weather);
        if (active) {
          setAnalysisMap((prev) => ({ ...prev, [cacheKey]: res }));
        }
      } finally {
        if (active) {
          setAnalyzing(false);
        }
      }
    })();

    return () => {
      active = false;
    };
  }, [cacheKey, selectedCrop, profile, weather, analysisMap]);

  const activeTips = aiAnalysis?.tips ?? guide.tips;
  const narrationText = aiAnalysis
    ? `${guide.name}. ${aiAnalysis.summary} ${aiAnalysis.tips.join(' ')}`
    : guide.narration;

  const doneSteps = guide.timeline.filter((s) => s.state === 'done').length;
  const activeSteps = guide.timeline.filter((s) => s.state === 'active').length;
  const totalSteps = guide.timeline.length;
  const progressPct = totalSteps
    ? Math.round(((doneSteps + activeSteps * 0.5) / totalSteps) * 100)
    : 0;

  const handleAddCrop = async () => {
    const cleaned = newCropText.trim();
    if (!cleaned) {
      return;
    }
    const normalized = cleaned.toLowerCase().replace(/\s+/g, '_');
    const nextCrops = profile.crops.includes(normalized)
      ? profile.crops
      : [...profile.crops, normalized];
    await updateProfile({ crops: nextCrops });
    setSelectedCrop(normalized);
    setNewCropText('');
    setAddModalOpen(false);
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <TopHeader title={dict.cropPlantingGuide} />

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}>
        {/* Crop selector */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.pillsScroller}
          contentContainerStyle={styles.pillsRow}>
          {availableCrops.map((cropId) => {
            const active = cropId === selectedCrop;
            const isMine = profile.crops.includes(cropId);
            return (
              <ScalePressable
                key={cropId}
                onPress={() => setSelectedCrop(cropId)}
                style={[styles.cropPill, active && styles.cropPillActive]}
                accessibilityRole="tab"
                accessibilityState={{ selected: active }}>
                <View style={[styles.cropPillIcon, active && styles.cropPillIconActive]}>
                  <Sprout
                    size={15}
                    color={active ? Colors.primary : Colors.textSecondary}
                    strokeWidth={2.4}
                  />
                </View>
                <Text style={[styles.cropPillText, active && styles.cropPillTextActive]}>
                  {getCropDisplayName(cropId, profile.language, true)}
                </Text>
                {isMine && !active && <View style={styles.mineDot} />}
              </ScalePressable>
            );
          })}

          <ScalePressable onPress={() => setAddModalOpen(true)} style={styles.addPill}>
            <Plus size={16} color={Colors.primary} strokeWidth={2.6} />
            <Text style={styles.addPillText}>{dict.addCropBtn}</Text>
          </ScalePressable>
        </ScrollView>

        {/* Crop hero */}
        <LinearGradient
          colors={Gradients.brand}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.hero}>
          <View style={styles.heroDecor} />
          <View style={styles.heroTop}>
            <View style={styles.heroIcon}>
              <Leaf size={28} color={Colors.onBrandText} strokeWidth={2.2} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.heroKicker}>{getRwandaSeason(profile.language)}</Text>
              <Text style={styles.heroTitle} numberOfLines={1}>
                {guide.name}
              </Text>
              <Text style={styles.heroSub}>
                {profile.district} · {profile.sector}
              </Text>
            </View>
          </View>

          <View style={styles.heroProgress}>
            <View style={styles.heroProgressLabels}>
              <Text style={styles.heroProgressLabel}>
                {dict.stepsDone
                  .replace('{done}', String(doneSteps))
                  .replace('{total}', String(totalSteps))}
              </Text>
              <Text style={styles.heroProgressPct}>{progressPct}%</Text>
            </View>
            <ProgressBar value={progressPct} color={Colors.onBrand} track="rgba(255,255,255,0.18)" />
          </View>

          <ScalePressable
            style={styles.listenBtn}
            onPress={() => speakText(narrationText)}
            accessibilityRole="button"
            accessibilityLabel={isSpeaking ? dict.stopListening : dict.listenUmva}>
            {isSpeaking ? (
              <VolumeX size={18} color={Colors.onBrandText} strokeWidth={2.4} />
            ) : (
              <Volume2 size={18} color={Colors.onBrandText} strokeWidth={2.4} />
            )}
            <Text style={styles.listenBtnText}>
              {isSpeaking ? dict.stopListening : dict.listenUmva}
            </Text>
          </ScalePressable>
        </LinearGradient>

        {/* Season timeline */}
        <SectionHeader title={dict.seasonTimeline} />
        <Card style={styles.flushTop}>
          {guide.timeline.map((step, idx) => {
            const isDone = step.state === 'done';
            const isActive = step.state === 'active';
            const isLast = idx === guide.timeline.length - 1;
            return (
              <View key={step.id} style={styles.timelineRow}>
                <View style={styles.timelineRail}>
                  <View
                    style={[
                      styles.stepDot,
                      isDone && styles.stepDotDone,
                      isActive && styles.stepDotActive,
                    ]}>
                    {isDone ? (
                      <Check size={16} color={Colors.textWhite} strokeWidth={3} />
                    ) : isActive ? (
                      <Leaf size={16} color={Colors.textWhite} strokeWidth={2.4} />
                    ) : (
                      <Tractor size={16} color={Colors.textMuted} strokeWidth={2} />
                    )}
                  </View>
                  {!isLast && (
                    <View style={[styles.stepLine, isDone && styles.stepLineDone]} />
                  )}
                </View>

                <View
                  style={[
                    styles.stepBody,
                    isActive && styles.stepBodyActive,
                    isLast && { marginBottom: 0 },
                  ]}>
                  <Text
                    style={[styles.stepTitle, !isDone && !isActive && styles.stepTitleMuted]}>
                    {step.title}
                  </Text>
                  {isActive ? (
                    <Pill label={dict.nowActive} tone="good" />
                  ) : (
                    <Text style={[styles.stepStatus, isDone && styles.stepStatusDone]}>
                      {step.statusLabel}
                    </Text>
                  )}
                </View>
              </View>
            );
          })}
        </Card>

        {/* AI + Meteo analysis */}
        <View style={styles.aiCard}>
          <View style={styles.aiHeader}>
            <LinearGradient
              colors={Gradients.ai}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.aiBadge}>
              <Sparkles size={18} color={Colors.textWhite} strokeWidth={2.2} />
            </LinearGradient>
            <View style={{ flex: 1 }}>
              <Text style={styles.aiTitle}>{dict.aiMeteoAnalysis}</Text>
              <Text style={styles.aiSubtitle}>{dict.aiPowered}</Text>
            </View>
          </View>

          <View style={styles.aiChips}>
            <View style={styles.aiChip}>
              <Thermometer size={14} color={Colors.weatherBlueDark} strokeWidth={2.4} />
              <Text style={styles.aiChipText}>{weather.temperature}°C</Text>
            </View>
            <View style={styles.aiChip}>
              <Umbrella size={14} color={Colors.weatherBlueDark} strokeWidth={2.4} />
              <Text style={styles.aiChipText}>
                {weather.rainChance}% · {weather.rainMm}mm
              </Text>
            </View>
          </View>

          {analyzing ? (
            <View style={styles.analyzingRow}>
              <ActivityIndicator size="small" color={Colors.aiTeal} />
              <Text style={styles.analyzingText}>{dict.analyzingCropAi}</Text>
            </View>
          ) : (
            <Text style={styles.aiBody}>{aiAnalysis?.summary}</Text>
          )}
        </View>

        {/* Tips */}
        <SectionHeader
          title={dict.thisWeeksActionTips}
          meta={dict.tipsCount.replace('{n}', String(activeTips.length))}
        />
        <View style={[styles.tipsList, styles.flushTop]}>
          {activeTips.map((tip, idx) => (
            <Card key={idx} style={styles.tipCard}>
              <IconBadge tone="warn" size={34}>
                <Lightbulb size={17} color={Colors.warning} strokeWidth={2.4} />
              </IconBadge>
              <Text style={styles.tipText}>{tip}</Text>
            </Card>
          ))}
        </View>
      </ScrollView>

      <AiFab />

      {/* Add custom crop sheet */}
      <Modal
        visible={addModalOpen}
        transparent
        animationType="slide"
        onRequestClose={() => setAddModalOpen(false)}>
        <Pressable style={styles.modalBackdrop} onPress={() => setAddModalOpen(false)}>
          <Pressable style={styles.sheet} onPress={(e) => e.stopPropagation()}>
            <View style={styles.sheetHandle} />
            <View style={styles.sheetHeader}>
              <IconBadge tone="good" size={44}>
                <Sprout size={22} color={Colors.primary} strokeWidth={2.2} />
              </IconBadge>
              <Text style={styles.modalTitle}>{dict.addOtherCrop}</Text>
              <Pressable
                onPress={() => setAddModalOpen(false)}
                hitSlop={10}
                style={styles.closeBtn}
                accessibilityLabel={dict.dismiss}>
                <X size={18} color={Colors.textSecondary} />
              </Pressable>
            </View>
            <TextInput
              value={newCropText}
              onChangeText={setNewCropText}
              placeholder={dict.otherCropPlaceholder}
              placeholderTextColor={Colors.textMuted}
              style={styles.modalInput}
              autoFocus
              returnKeyType="done"
              onSubmitEditing={handleAddCrop}
            />
            <View style={styles.modalActions}>
              <ScalePressable style={styles.modalCancel} onPress={() => setAddModalOpen(false)}>
                <Text style={styles.modalCancelText}>{dict.dismiss}</Text>
              </ScalePressable>
              <ScalePressable style={styles.modalSubmit} onPress={handleAddCrop}>
                <Plus size={17} color={Colors.textWhite} strokeWidth={2.6} />
                <Text style={styles.modalSubmitText}>{dict.addCropBtn}</Text>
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
  flushTop: {
    marginTop: -Spacing.xs,
  },

  // Crop pills
  pillsScroller: {
    marginHorizontal: -Spacing.screen,
    flexGrow: 0,
  },
  pillsRow: {
    gap: Spacing.sm,
    paddingHorizontal: Spacing.screen,
    paddingVertical: 4,
  },
  cropPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingLeft: 6,
    paddingRight: 14,
    paddingVertical: 6,
    borderRadius: Radius.pill,
    backgroundColor: Colors.card,
    borderWidth: 1,
    borderColor: Colors.divider,
    ...Shadows.sm,
  },
  cropPillActive: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
    ...Shadows.colored('rgba(31, 94, 36, 0.3)'),
  },
  cropPillIcon: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: Colors.pillBg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cropPillIconActive: {
    backgroundColor: Colors.mint,
  },
  cropPillText: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.textPrimary,
  },
  cropPillTextActive: {
    color: Colors.textWhite,
  },
  mineDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: Colors.leaf,
  },
  addPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: Radius.pill,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: Colors.mintBorder,
    backgroundColor: Colors.mintSoft,
  },
  addPillText: {
    fontSize: 14,
    fontWeight: '800',
    color: Colors.primary,
  },

  // Hero
  hero: {
    borderRadius: Radius.xl,
    padding: Spacing.xl,
    gap: Spacing.lg,
    overflow: 'hidden',
    ...Shadows.colored('rgba(18, 63, 23, 0.3)'),
  },
  heroDecor: {
    position: 'absolute',
    width: 200,
    height: 200,
    borderRadius: 100,
    right: -70,
    top: -80,
    backgroundColor: 'rgba(196, 249, 184, 0.12)',
  },
  heroTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
  },
  heroIcon: {
    width: 56,
    height: 56,
    borderRadius: 18,
    backgroundColor: Colors.onBrand,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroKicker: {
    ...Type.overline,
    color: Colors.onBrand,
  },
  heroTitle: {
    color: Colors.textWhite,
    fontSize: 26,
    fontWeight: '800',
    letterSpacing: -0.5,
  },
  heroSub: {
    color: Colors.textOnDarkMuted,
    fontSize: 13,
    fontWeight: '600',
  },
  heroProgress: {
    gap: 8,
  },
  heroProgressLabels: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  heroProgressLabel: {
    color: Colors.textOnDarkMuted,
    fontSize: 12,
    fontWeight: '600',
  },
  heroProgressPct: {
    color: Colors.onBrand,
    fontSize: 12,
    fontWeight: '800',
  },
  listenBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: Colors.onBrand,
    borderRadius: Radius.md,
    paddingVertical: 13,
  },
  listenBtnText: {
    color: Colors.onBrandText,
    fontSize: 15,
    fontWeight: '800',
  },

  // Timeline
  timelineRow: {
    flexDirection: 'row',
    gap: Spacing.md,
  },
  timelineRail: {
    alignItems: 'center',
    width: 34,
  },
  stepDot: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: Colors.pillBg,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepDotDone: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  stepDotActive: {
    backgroundColor: Colors.leaf,
    borderColor: Colors.mint,
    borderWidth: 3,
  },
  stepLine: {
    flex: 1,
    width: 2,
    minHeight: 16,
    backgroundColor: Colors.border,
    marginVertical: 2,
  },
  stepLineDone: {
    backgroundColor: Colors.primary,
  },
  stepBody: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.sm,
    minHeight: 34,
    marginBottom: Spacing.md,
    paddingHorizontal: Spacing.md,
    borderRadius: Radius.sm,
  },
  stepBodyActive: {
    backgroundColor: Colors.mintSoft,
    paddingVertical: Spacing.sm,
  },
  stepTitle: {
    flex: 1,
    fontSize: 15,
    fontWeight: '700',
    color: Colors.textPrimary,
  },
  stepTitleMuted: {
    color: Colors.textMuted,
  },
  stepStatus: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.textMuted,
  },
  stepStatusDone: {
    color: Colors.primary,
  },

  // AI card
  aiCard: {
    backgroundColor: Colors.card,
    borderRadius: Radius.lg,
    padding: Spacing.lg,
    borderWidth: 1.5,
    borderColor: Colors.aiBorder,
    gap: Spacing.md,
    ...Shadows.colored('rgba(0, 134, 206, 0.12)'),
  },
  aiHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
  },
  aiBadge: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  aiTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: Colors.textPrimary,
  },
  aiSubtitle: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.aiTeal,
  },
  aiChips: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  aiChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: Colors.weatherBlueLight,
    borderRadius: Radius.pill,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  aiChipText: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.weatherBlueDark,
  },
  analyzingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  analyzingText: {
    fontSize: 14,
    color: Colors.textSecondary,
    fontStyle: 'italic',
  },
  aiBody: {
    ...Type.body,
    color: Colors.textPrimary,
  },

  // Tips
  tipsList: {
    gap: 10,
  },
  tipCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.md,
    padding: 14,
  },
  tipText: {
    flex: 1,
    ...Type.body,
    color: Colors.textPrimary,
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
    alignItems: 'center',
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
    flex: 1,
    fontSize: 17,
    fontWeight: '800',
    color: Colors.textPrimary,
  },
  modalInput: {
    borderWidth: 1.2,
    borderColor: Colors.border,
    backgroundColor: Colors.cardSubtle,
    borderRadius: Radius.md,
    paddingHorizontal: 14,
    paddingVertical: 13,
    fontSize: 16,
    color: Colors.textPrimary,
    marginBottom: Spacing.lg,
  },
  modalActions: {
    flexDirection: 'row',
    gap: 10,
  },
  modalCancel: {
    flex: 1,
    borderRadius: Radius.md,
    paddingVertical: 14,
    alignItems: 'center',
    backgroundColor: Colors.pillBg,
  },
  modalCancelText: {
    fontSize: 14,
    fontWeight: '800',
    color: Colors.textSecondary,
  },
  modalSubmit: {
    flex: 1,
    flexDirection: 'row',
    gap: 6,
    borderRadius: Radius.md,
    paddingVertical: 14,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.primary,
  },
  modalSubmitText: {
    fontSize: 14,
    fontWeight: '800',
    color: Colors.textWhite,
  },
})
);
