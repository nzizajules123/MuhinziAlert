import {
  Bug,
  FlaskConical,
  Leaf,
  Search,
  ShieldCheck,
  Stethoscope,
  TriangleAlert,
  Zap,
} from 'lucide-react-native';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { t } from '@/constants/i18n';
import { makeStyles, useColors } from '@/context/ThemeContext';
import { LanguageCode, PlantDiagnosis } from '@/types/app';

type Level = PlantDiagnosis['severity'];

/** One titled list (symptoms, causes, treatment…). Hidden when empty. */
function Section({
  icon,
  title,
  items,
  accent,
  note,
}: {
  icon: React.ReactNode;
  title: string;
  items: string[];
  accent: string;
  note?: string;
}) {
  const styles = useStyles();
  if (items.length === 0) return null;
  return (
    <View style={styles.section}>
      <View style={styles.sectionHeader}>
        {icon}
        <Text style={[styles.sectionTitle, { color: accent }]}>{title}</Text>
      </View>
      {items.map((item, i) => (
        <View key={i} style={styles.bulletRow}>
          <View style={[styles.bulletDot, { backgroundColor: accent }]} />
          <Text style={styles.bulletText}>{item}</Text>
        </View>
      ))}
      {!!note && <Text style={styles.note}>{note}</Text>}
    </View>
  );
}

/** Clear, colour-coded plant-doctor result shown inside the AI chat. */
export function DiagnosisCard({ diagnosis: d, lang }: { diagnosis: PlantDiagnosis; lang: LanguageCode }) {
  const Colors = useColors();
  const styles = useStyles();
  const dict = t(lang);

  const levelLabel = (l: Level) => (l === 'high' ? dict.levelHigh : l === 'medium' ? dict.levelMedium : dict.levelLow);
  const tone = d.unclear
    ? { fg: Colors.warning, bg: Colors.warningSoft }
    : d.healthy
      ? { fg: Colors.success, bg: Colors.successSoft }
      : d.severity === 'high'
        ? { fg: Colors.danger, bg: Colors.dangerSoft }
        : { fg: Colors.warning, bg: Colors.warningSoft };
  const HeaderIcon = d.unclear ? Search : d.healthy ? ShieldCheck : d.kind === 'pest' ? Bug : Stethoscope;

  return (
    <View style={styles.card}>
      {/* Result header */}
      <View style={[styles.header, { backgroundColor: tone.bg }]}>
        <View style={[styles.headerIcon, { backgroundColor: tone.fg }]}>
          <HeaderIcon size={20} color="#FFFFFF" strokeWidth={2.3} />
        </View>
        <View style={styles.flex}>
          <Text style={[styles.plant, { color: tone.fg }]} numberOfLines={1}>
            {d.plant}
          </Text>
          <Text style={styles.problem}>
            {d.unclear ? dict.dxUnclear : d.healthy ? dict.dxHealthy : d.problem}
          </Text>
        </View>
      </View>

      <View style={styles.pills}>
        <View style={styles.pill}>
          <Text style={styles.pillLabel}>{dict.dxConfidence}</Text>
          <Text style={styles.pillValue}>{levelLabel(d.confidence)}</Text>
        </View>
        {!d.healthy && !d.unclear && (
          <View style={[styles.pill, { backgroundColor: tone.bg }]}>
            <Text style={styles.pillLabel}>{dict.dxSeverity}</Text>
            <Text style={[styles.pillValue, { color: tone.fg }]}>{levelLabel(d.severity)}</Text>
          </View>
        )}
      </View>

      <Text style={styles.summary}>{d.summary}</Text>

      <Section
        icon={<Search size={15} color={Colors.info} strokeWidth={2.4} />}
        title={dict.dxSymptoms}
        items={d.symptoms}
        accent={Colors.info}
      />
      <Section
        icon={<TriangleAlert size={15} color={Colors.warning} strokeWidth={2.4} />}
        title={dict.dxCauses}
        items={d.causes}
        accent={Colors.warning}
      />
      <Section
        icon={<Zap size={15} color={Colors.danger} strokeWidth={2.4} />}
        title={dict.dxDoToday}
        items={d.treatment.now}
        accent={Colors.danger}
      />
      <Section
        icon={<Leaf size={15} color={Colors.success} strokeWidth={2.4} />}
        title={dict.dxOrganic}
        items={d.treatment.organic}
        accent={Colors.success}
      />
      <Section
        icon={<FlaskConical size={15} color={Colors.aiTeal} strokeWidth={2.4} />}
        title={dict.dxChemical}
        items={d.treatment.chemical}
        accent={Colors.aiTeal}
        note={d.treatment.chemical.length ? `⚠️ ${dict.dxChemicalSafety}` : undefined}
      />
      <Section
        icon={<ShieldCheck size={15} color={Colors.primary} strokeWidth={2.4} />}
        title={dict.dxPrevention}
        items={d.treatment.prevention}
        accent={Colors.primary}
      />

      {!!d.seekHelp && (
        <View style={styles.helpBox}>
          <Stethoscope size={15} color={Colors.textSecondary} strokeWidth={2.4} />
          <View style={styles.flex}>
            <Text style={styles.helpTitle}>{dict.dxSeekHelp}</Text>
            <Text style={styles.helpText}>{d.seekHelp}</Text>
          </View>
        </View>
      )}

      <Text style={styles.disclaimer}>{dict.dxDisclaimer}</Text>
    </View>
  );
}

const useStyles = makeStyles((Colors) =>
  StyleSheet.create({
    flex: { flex: 1 },
    card: { gap: 10 },
    header: { flexDirection: 'row', alignItems: 'center', gap: 12, borderRadius: 14, padding: 12 },
    headerIcon: { width: 38, height: 38, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
    plant: { fontSize: 12, fontWeight: '800', textTransform: 'uppercase', letterSpacing: 0.6 },
    problem: { fontSize: 17, fontWeight: '800', color: Colors.textPrimary, marginTop: 1 },
    pills: { flexDirection: 'row', gap: 8, flexWrap: 'wrap' },
    pill: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      backgroundColor: Colors.pillBg,
      borderRadius: 999,
      paddingHorizontal: 12,
      paddingVertical: 5,
    },
    pillLabel: { fontSize: 12, fontWeight: '600', color: Colors.textSecondary },
    pillValue: { fontSize: 12, fontWeight: '800', color: Colors.textPrimary },
    summary: { fontSize: 15, lineHeight: 22, color: Colors.textPrimary },
    section: {
      gap: 6,
      backgroundColor: Colors.cardSubtle,
      borderRadius: 12,
      padding: 12,
    },
    sectionHeader: { flexDirection: 'row', alignItems: 'center', gap: 7, marginBottom: 2 },
    sectionTitle: { fontSize: 13, fontWeight: '800', letterSpacing: 0.2 },
    bulletRow: { flexDirection: 'row', gap: 9, alignItems: 'flex-start' },
    bulletDot: { width: 6, height: 6, borderRadius: 3, marginTop: 8 },
    bulletText: { flex: 1, fontSize: 14, lineHeight: 20, color: Colors.textPrimary },
    note: { fontSize: 12, lineHeight: 17, color: Colors.textSecondary, marginTop: 4, fontStyle: 'italic' },
    helpBox: {
      flexDirection: 'row',
      gap: 10,
      alignItems: 'flex-start',
      borderWidth: 1,
      borderColor: Colors.border,
      borderRadius: 12,
      padding: 12,
    },
    helpTitle: { fontSize: 13, fontWeight: '800', color: Colors.textPrimary },
    helpText: { fontSize: 13, lineHeight: 19, color: Colors.textSecondary, marginTop: 2 },
    disclaimer: { fontSize: 11, lineHeight: 16, color: Colors.textMuted, textAlign: 'center' },
  })
);
