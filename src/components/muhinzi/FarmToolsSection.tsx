/** Home screen: follow-up reminders, disease reports nearby, and the grid of farm tools. */
import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import {
  Bug,
  Calculator,
  Camera,
  ChevronRight,
  HeartPulse,
  MessageSquareHeart,
  NotebookPen,
  Stethoscope,
  Store,
  Trees,
  TriangleAlert,
  UserRound,
} from 'lucide-react-native';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { SectionHeader } from '@/components/ui/primitives';
import { Radius, Shadows, Spacing } from '@/constants/colors';
import { fill, tt } from '@/constants/toolsText';
import { useApp } from '@/context/AppContext';
import { makeStyles, useColors } from '@/context/ThemeContext';
import { dismissFollowUp, dueFollowUps, useFollowUps } from '@/services/followUps';

export function FarmToolsSection() {
  const Colors = useColors();
  const styles = useStyles();
  const router = useRouter();
  const { profile, outbreaks } = useApp();
  const text = tt(profile.language);
  const followUps = useFollowUps();
  const due = dueFollowUps(followUps);
  const nearby = (outbreaks?.items ?? []).filter((o) => o.alert);

  const lang = profile.language;
  const livestockLabel = lang === 'rw' ? 'Ubworozi' : lang === 'fr' ? 'Élevage' : 'Livestock';
  const livestockDesc = lang === 'rw' ? 'Amatungo & AI Vet' : lang === 'fr' ? 'Troupeaux & rations' : 'Herds & AI Vet';
  const treesLabel = lang === 'rw' ? 'Ibiti' : lang === 'fr' ? 'Arbres' : 'Trees';
  const treesDesc = lang === 'rw' ? 'Amashyamba & isuri' : lang === 'fr' ? 'Vergers & sols' : 'Orchards & growth';

  const tools = [
    { key: 'doctor', label: text.toolDoctor, desc: text.toolDoctorDesc, icon: Stethoscope, color: Colors.success, bg: Colors.successSoft, go: () => router.push({ pathname: '/advisor', params: { photo: '1' } }) },
    { key: 'livestock', label: livestockLabel, desc: livestockDesc, icon: HeartPulse, color: Colors.primary, bg: Colors.mintSoft, badge: profile.livestockProfiles?.length || 0, go: () => router.push('/livestock') },
    { key: 'trees', label: treesLabel, desc: treesDesc, icon: Trees, color: Colors.success, bg: Colors.successSoft, badge: profile.treePlots?.length || 0, go: () => router.push('/trees') },
    { key: 'diary', label: text.toolDiary, desc: text.toolDiaryDesc, icon: NotebookPen, color: Colors.primary, bg: Colors.mintSoft, go: () => router.push('/diary') },
    { key: 'market', label: text.toolMarket, desc: text.toolMarketDesc, icon: Store, color: Colors.info, bg: Colors.infoSoft, go: () => router.push('/market') },
    { key: 'calc', label: text.toolCalc, desc: text.toolCalcDesc, icon: Calculator, color: Colors.warning, bg: Colors.warningSoft, go: () => router.push('/calculator') },
    { key: 'outbreaks', label: text.toolOutbreaks, desc: text.toolOutbreaksDesc, icon: Bug, color: Colors.danger, bg: Colors.dangerSoft, badge: nearby.length, go: () => router.push('/outbreaks') },
    { key: 'expert', label: text.toolExpert, desc: text.toolExpertDesc, icon: UserRound, color: Colors.weatherBlueDark, bg: Colors.infoSoft, go: () => router.push('/expert') },
  ];

  return (
    <>
      {due.map((f) => (
        <View key={f.id} style={styles.followUp}>
          {f.imageUrl ? (
            <Image source={{ uri: f.imageUrl }} style={styles.followThumb} contentFit="cover" />
          ) : (
            <View style={[styles.followThumb, styles.followIcon]}>
              <Camera size={22} color={Colors.success} />
            </View>
          )}
          <View style={styles.flex}>
            <Text style={styles.followTitle}>{fill(text.followUpDueTitle, { plant: f.plant })}</Text>
            <Text style={styles.followBody}>{fill(text.followUpDueBody, { problem: f.problem })}</Text>
            <View style={styles.followActions}>
              <Pressable
                onPress={() => router.push({ pathname: '/advisor', params: { followup: f.id } })}
                style={({ pressed }) => [styles.followBtn, pressed && styles.pressed]}
                accessibilityRole="button">
                <Camera size={15} color={Colors.textWhite} strokeWidth={2.4} />
                <Text style={styles.followBtnText}>{text.followUpTakePhoto}</Text>
              </Pressable>
              <Pressable onPress={() => dismissFollowUp(f.id)} hitSlop={8} accessibilityRole="button">
                <Text style={styles.laterText}>{text.later}</Text>
              </Pressable>
            </View>
          </View>
        </View>
      ))}

      {nearby.length > 0 && (
        <Pressable
          onPress={() => router.push('/outbreaks')}
          style={({ pressed }) => [styles.outbreak, pressed && styles.pressed]}
          accessibilityRole="button">
          <TriangleAlert size={20} color={Colors.danger} strokeWidth={2.4} />
          <View style={styles.flex}>
            <Text style={styles.outbreakTitle}>{fill(text.outbreakBanner, { n: nearby.length })}</Text>
            <Text style={styles.outbreakSub} numberOfLines={1}>
              {nearby
                .slice(0, 3)
                .map((o) => o.names[profile.language] || o.names.en || Object.values(o.names)[0] || o.key)
                .join(' · ')}
            </Text>
          </View>
          <ChevronRight size={18} color={Colors.danger} />
        </Pressable>
      )}

      <SectionHeader title={text.farmTools} />
      <View style={styles.grid}>
        {tools.map((tool) => {
          const Icon = tool.icon;
          return (
            <Pressable
              key={tool.key}
              onPress={tool.go}
              style={({ pressed }) => [styles.tile, pressed && styles.pressed]}
              accessibilityRole="button"
              accessibilityLabel={tool.label}>
              <View style={[styles.tileIcon, { backgroundColor: tool.bg }]}>
                <Icon size={21} color={tool.color} strokeWidth={2.2} />
              </View>
              {!!tool.badge && (
                <View style={styles.badge}>
                  <Text style={styles.badgeText}>{tool.badge}</Text>
                </View>
              )}
              <Text style={styles.tileLabel} numberOfLines={1}>
                {tool.label}
              </Text>
              <Text style={styles.tileDesc} numberOfLines={1}>
                {tool.desc}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <Pressable
        onPress={() => router.push('/feedback')}
        style={({ pressed }) => [styles.feedback, pressed && styles.pressed]}
        accessibilityRole="button">
        <View style={[styles.tileIcon, { backgroundColor: Colors.mintSoft }]}>
          <MessageSquareHeart size={21} color={Colors.primary} strokeWidth={2.2} />
        </View>
        <View style={styles.flex}>
          <Text style={styles.tileLabel}>{text.feedbackPrompt}</Text>
          <Text style={styles.tileDesc}>{text.feedbackPromptSub}</Text>
        </View>
        <ChevronRight size={18} color={Colors.textMuted} />
      </Pressable>
    </>
  );
}

const useStyles = makeStyles((Colors) =>
  StyleSheet.create({
    flex: { flex: 1 },
    pressed: { opacity: 0.85, transform: [{ scale: 0.98 }] },
    followUp: {
      flexDirection: 'row',
      gap: Spacing.md,
      padding: Spacing.md,
      borderRadius: Radius.lg,
      backgroundColor: Colors.successSoft,
      borderWidth: 1,
      borderColor: Colors.mintBorder,
    },
    followThumb: { width: 64, height: 64, borderRadius: Radius.md, backgroundColor: Colors.card },
    followIcon: { alignItems: 'center', justifyContent: 'center' },
    followTitle: { fontSize: 15, fontWeight: '800', color: Colors.textPrimary },
    followBody: { fontSize: 13, lineHeight: 18, color: Colors.textSecondary, marginTop: 2 },
    followActions: { flexDirection: 'row', alignItems: 'center', gap: Spacing.lg, marginTop: 10 },
    followBtn: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      backgroundColor: Colors.success,
      paddingHorizontal: 14,
      paddingVertical: 8,
      borderRadius: Radius.pill,
    },
    followBtnText: { color: Colors.textWhite, fontSize: 13, fontWeight: '800' },
    laterText: { fontSize: 13, fontWeight: '700', color: Colors.textSecondary },
    outbreak: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: Spacing.md,
      padding: Spacing.md,
      borderRadius: Radius.lg,
      backgroundColor: Colors.dangerSoft,
    },
    outbreakTitle: { fontSize: 15, fontWeight: '800', color: Colors.danger },
    outbreakSub: { fontSize: 13, color: Colors.textPrimary, marginTop: 2 },
    grid: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm },
    tile: {
      width: '31.5%',
      flexGrow: 1,
      padding: Spacing.md,
      gap: 6,
      borderRadius: Radius.lg,
      backgroundColor: Colors.card,
      borderWidth: 1,
      borderColor: Colors.divider,
      ...Shadows.sm,
    },
    feedback: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: Spacing.md,
      padding: Spacing.md,
      borderRadius: Radius.lg,
      backgroundColor: Colors.card,
      borderWidth: 1,
      borderColor: Colors.mintBorder,
    },
    tileIcon: { width: 40, height: 40, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
    tileLabel: { fontSize: 13, fontWeight: '800', color: Colors.textPrimary },
    tileDesc: { fontSize: 11, color: Colors.textSecondary },
    badge: {
      position: 'absolute',
      top: 8,
      right: 8,
      minWidth: 20,
      height: 20,
      borderRadius: 10,
      paddingHorizontal: 5,
      backgroundColor: Colors.danger,
      alignItems: 'center',
      justifyContent: 'center',
    },
    badgeText: { color: Colors.textWhite, fontSize: 11, fontWeight: '800' },
  })
);
