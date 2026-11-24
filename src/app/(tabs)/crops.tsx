import {
  Check,
  Droplet,
  Leaf,
  Plus,
  Sparkles,
  Tractor,
  Volume2,
  VolumeX,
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
import { Colors } from '@/constants/colors';
import { getCropDisplayName, t } from '@/constants/i18n';
import { useApp } from '@/context/AppContext';
import { getCropGuide } from '@/services/cropGuides';
import { AiCropMeteoAnalysis, analyzeCropWithMeteo } from '@/services/gemini';
import { CropId } from '@/types/app';

const DEFAULT_CROPS: CropId[] = ['beans', 'maize', 'irish_potatoes', 'cassava'];

export default function CropsScreen() {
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
      <TopHeader />

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}>
        <Text style={styles.pageTitle}>{dict.cropPlantingGuide}</Text>

        {/* Crop Filter Pills + Add Custom Crop Pill */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.pillsRow}>
          {availableCrops.map((cropId) => {
            const active = cropId === selectedCrop;
            return (
              <Pressable
                key={cropId}
                onPress={() => setSelectedCrop(cropId)}
                style={({ pressed }) => [
                  styles.cropPill,
                  active && styles.cropPillActive,
                  pressed && styles.pressed,
                ]}>
                <Text style={[styles.cropPillText, active && styles.cropPillTextActive]}>
                  {getCropDisplayName(cropId, profile.language, true)}
                </Text>
              </Pressable>
            );
          })}

          <Pressable
            onPress={() => setAddModalOpen(true)}
            style={({ pressed }) => [styles.addPill, pressed && styles.pressed]}>
            <Plus size={16} color={Colors.primary} strokeWidth={2.5} />
            <Text style={styles.addPillText}>{dict.addCropBtn}</Text>
          </Pressable>
        </ScrollView>

        {/* Season Timeline Card */}
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <Text style={styles.cardTitle}>{dict.seasonTimeline}</Text>
            <View style={styles.nowActivePill}>
              <Text style={styles.nowActiveText}>{dict.nowActive}</Text>
            </View>
          </View>

          <View style={styles.timelineList}>
            {guide.timeline.map((step) => {
              const isDone = step.state === 'done';
              const isActive = step.state === 'active';
              return (
                <View
                  key={step.id}
                  style={[styles.timelineRow, isActive && styles.timelineRowActive]}>
                  <View
                    style={[
                      styles.stepIconCircle,
                      (isDone || isActive) && styles.stepIconCircleGreen,
                    ]}>
                    {isDone ? (
                      <Check size={18} color={Colors.textWhite} strokeWidth={2.6} />
                    ) : isActive ? (
                      <Leaf size={18} color={Colors.textWhite} strokeWidth={2.2} />
                    ) : (
                      <Tractor size={18} color={Colors.textSecondary} strokeWidth={2} />
                    )}
                  </View>

                  <Text
                    style={[
                      styles.stepTitle,
                      !isDone && !isActive && styles.stepTitleMuted,
                    ]}>
                    {step.title}
                  </Text>

                  <Text
                    style={[
                      styles.stepStatus,
                      (isDone || isActive) && styles.stepStatusGreen,
                    ]}>
                    {step.statusLabel}
                  </Text>
                </View>
              );
            })}
          </View>
        </View>

        {/* Live AI + Meteo Crop Analysis Banner */}
        <View style={styles.aiSummaryCard}>
          <View style={styles.aiSummaryHeader}>
            <Sparkles size={16} color={Colors.weatherBlueDark} strokeWidth={2.4} />
            <Text style={styles.aiSummaryTitle}>{dict.aiMeteoAnalysis}</Text>
            <Text style={styles.aiSummaryMeta}>
              {weather.temperature}°C • {weather.rainChance}%
            </Text>
          </View>
          {analyzing ? (
            <View style={styles.analyzingRow}>
              <ActivityIndicator size="small" color={Colors.primary} />
              <Text style={styles.analyzingText}>{dict.analyzingCropAi}</Text>
            </View>
          ) : (
            <Text style={styles.aiSummaryBody}>{aiAnalysis?.summary}</Text>
          )}
        </View>

        {/* This Week's Action Tips Card */}
        <View style={styles.card}>
          <View style={styles.tipsHeader}>
            <Droplet
              size={20}
              color={Colors.weatherBlueDark}
              fill={Colors.weatherBlueDark}
            />
            <Text style={styles.cardTitle}>{dict.thisWeeksActionTips}</Text>
          </View>

          <View style={styles.tipsList}>
            {activeTips.map((tip, idx) => (
              <View key={idx} style={styles.tipRow}>
                <View style={styles.tipCheck}>
                  <Check size={12} color={Colors.textWhite} strokeWidth={3} />
                </View>
                <Text style={styles.tipText}>{tip}</Text>
              </View>
            ))}
          </View>
        </View>

        {/* Listen / Umva TTS Button */}
        <Pressable
          style={({ pressed }) => [styles.listenBtn, pressed && styles.pressed]}
          onPress={() => speakText(narrationText)}>
          {isSpeaking ? (
            <VolumeX size={22} color={Colors.textWhite} strokeWidth={2.2} />
          ) : (
            <Volume2 size={22} color={Colors.textWhite} strokeWidth={2.2} />
          )}
          <Text style={styles.listenBtnText}>
            {isSpeaking ? dict.stopListening : dict.listenUmva}
          </Text>
        </Pressable>
      </ScrollView>

      <AiFab />

      {/* Add Custom Crop Modal */}
      <Modal
        visible={addModalOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setAddModalOpen(false)}>
        <Pressable style={styles.modalBackdrop} onPress={() => setAddModalOpen(false)}>
          <Pressable style={styles.modalCard} onPress={(e) => e.stopPropagation()}>
            <Text style={styles.modalTitle}>{dict.addOtherCrop}</Text>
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
              <Pressable
                style={styles.modalCancel}
                onPress={() => setAddModalOpen(false)}>
                <Text style={styles.modalCancelText}>{dict.dismiss}</Text>
              </Pressable>
              <Pressable style={styles.modalSubmit} onPress={handleAddCrop}>
                <Text style={styles.modalSubmitText}>{dict.addCropBtn}</Text>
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
    gap: 14,
  },
  pageTitle: {
    fontSize: 25,
    fontWeight: '800',
    color: Colors.textPrimary,
    letterSpacing: -0.3,
  },
  pillsRow: {
    gap: 10,
    paddingRight: 8,
  },
  cropPill: {
    backgroundColor: Colors.card,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 24,
    paddingHorizontal: 20,
    paddingVertical: 11,
  },
  cropPillActive: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  cropPillText: {
    fontSize: 15,
    fontWeight: '700',
    color: Colors.textPrimary,
  },
  cropPillTextActive: {
    color: Colors.textWhite,
  },
  addPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: Colors.mintSoft,
    borderWidth: 1.2,
    borderColor: Colors.primary,
    borderRadius: 24,
    paddingHorizontal: 14,
    paddingVertical: 11,
  },
  addPillText: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.primaryDark,
  },
  card: {
    backgroundColor: Colors.card,
    borderRadius: 20,
    padding: 18,
    borderWidth: 1,
    borderColor: Colors.border,
    gap: 14,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  cardTitle: {
    fontSize: 19,
    fontWeight: '800',
    color: Colors.textPrimary,
  },
  nowActivePill: {
    backgroundColor: Colors.mint,
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 5,
  },
  nowActiveText: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.primaryDark,
  },
  timelineList: {
    gap: 10,
  },
  timelineRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.cardSubtle,
    borderRadius: 14,
    padding: 12,
    gap: 12,
  },
  timelineRowActive: {
    backgroundColor: Colors.mint,
    borderWidth: 2,
    borderColor: Colors.primary,
  },
  stepIconCircle: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: '#E1E5DF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepIconCircleGreen: {
    backgroundColor: Colors.primary,
  },
  stepTitle: {
    flex: 1,
    fontSize: 16,
    fontWeight: '700',
    color: Colors.textPrimary,
  },
  stepTitleMuted: {
    color: Colors.textSecondary,
  },
  stepStatus: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.textSecondary,
  },
  stepStatusGreen: {
    color: Colors.primaryDark,
  },
  aiSummaryCard: {
    backgroundColor: Colors.weatherBlueLight,
    borderRadius: 18,
    padding: 14,
    borderWidth: 1.2,
    borderColor: Colors.weatherBlueDark,
    gap: 6,
  },
  aiSummaryHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  aiSummaryTitle: {
    flex: 1,
    fontSize: 14,
    fontWeight: '800',
    color: Colors.weatherBlueDark,
  },
  aiSummaryMeta: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.weatherBlueDark,
  },
  aiSummaryBody: {
    fontSize: 14,
    color: Colors.textPrimary,
    lineHeight: 20,
  },
  analyzingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 4,
  },
  analyzingText: {
    fontSize: 13,
    color: Colors.textSecondary,
    fontWeight: '600',
  },
  tipsHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  tipsList: {
    gap: 14,
  },
  tipRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
  },
  tipCheck: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
  tipText: {
    flex: 1,
    fontSize: 15,
    color: Colors.textPrimary,
    lineHeight: 22,
  },
  listenBtn: {
    backgroundColor: Colors.primary,
    borderRadius: 16,
    paddingVertical: 17,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  listenBtnText: {
    color: Colors.textWhite,
    fontSize: 17,
    fontWeight: '700',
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
    borderRadius: 20,
    padding: 20,
    gap: 14,
  },
  modalTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: Colors.textPrimary,
  },
  modalInput: {
    borderWidth: 1.2,
    borderColor: Colors.borderStrong,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
    color: Colors.textPrimary,
  },
  modalActions: {
    flexDirection: 'row',
    gap: 10,
  },
  modalCancel: {
    flex: 1,
    backgroundColor: Colors.pillBg,
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: 'center',
  },
  modalCancelText: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.textPrimary,
  },
  modalSubmit: {
    flex: 1,
    backgroundColor: Colors.primary,
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: 'center',
  },
  modalSubmitText: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.textWhite,
  },
});
