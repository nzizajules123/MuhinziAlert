import { useRouter } from 'expo-router';
import { ChevronRight, NotebookPen, Plus, Sprout, TrendingDown, TrendingUp, Wheat } from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button, Chip, ChipRow, EmptyState, Field, OfflineBanner, parseAmount, ScreenHeader, Sheet, useToolStyles } from '@/components/muhinzi/ToolKit';
import { Card, IconBadge } from '@/components/ui/primitives';
import { Radius, Spacing } from '@/constants/colors';
import { getCropDisplayName } from '@/constants/i18n';
import { fill, tt } from '@/constants/toolsText';
import { useApp } from '@/context/AppContext';
import { makeStyles, useColors } from '@/context/ThemeContext';
import {
  addPlot,
  AreaUnit,
  currentSeasonId,
  diarySeasons,
  formatArea,
  formatKg,
  formatRwf,
  seasonLabel,
  seasonSummary,
  useDiary,
} from '@/services/farmDiary';
import { isValidISODate, todayISO } from '@/services/farmTasks';

const UNITS: { id: AreaUnit; label: string }[] = [
  { id: 'm2', label: 'm²' },
  { id: 'are', label: 'are' },
  { id: 'ha', label: 'ha' },
];

export default function DiaryScreen() {
  const Colors = useColors();
  const ts = useToolStyles();
  const styles = useStyles();
  const router = useRouter();
  const { profile } = useApp();
  const lang = profile.language;
  const text = tt(lang);
  const diary = useDiary();

  const seasons = useMemo(() => diarySeasons(diary), [diary]);
  const [season, setSeason] = useState(currentSeasonId);
  const summary = useMemo(() => seasonSummary(diary, season), [diary, season]);
  const [adding, setAdding] = useState(false);

  const cropName = (c: string) => getCropDisplayName(c, lang);
  const profit = summary.totals.profit;

  return (
    <SafeAreaView style={ts.safeArea} edges={['top']}>
      <ScreenHeader title={text.diaryTitle} subtitle={text.diarySub} />
      <OfflineBanner />
      <ScrollView contentContainerStyle={ts.scroll} showsVerticalScrollIndicator={false}>
        <ChipRow>
          {seasons.map((s) => (
            <Chip key={s} label={seasonLabel(s, lang)} selected={s === season} onPress={() => setSeason(s)} />
          ))}
        </ChipRow>

        {/* Season totals */}
        <Card style={styles.totalsCard}>
          <View style={styles.totalsRow}>
            <View style={styles.total}>
              <Text style={styles.totalLabel}>{text.spent}</Text>
              <Text style={[styles.totalValue, { color: Colors.danger }]} numberOfLines={1} adjustsFontSizeToFit>
                {formatRwf(summary.totals.spent)}
              </Text>
            </View>
            <View style={styles.total}>
              <Text style={styles.totalLabel}>{text.earned}</Text>
              <Text style={[styles.totalValue, { color: Colors.success }]} numberOfLines={1} adjustsFontSizeToFit>
                {formatRwf(summary.totals.income)}
              </Text>
            </View>
          </View>
          <View style={[styles.profitBox, { backgroundColor: profit >= 0 ? Colors.successSoft : Colors.dangerSoft }]}>
            {profit >= 0 ? (
              <TrendingUp size={20} color={Colors.success} strokeWidth={2.4} />
            ) : (
              <TrendingDown size={20} color={Colors.danger} strokeWidth={2.4} />
            )}
            <Text style={styles.profitLabel}>{profit >= 0 ? text.profit : text.loss}</Text>
            <Text style={[styles.profitValue, { color: profit >= 0 ? Colors.success : Colors.danger }]}>
              {formatRwf(Math.abs(profit))}
            </Text>
          </View>
          {summary.totals.harvestKg > 0 && (
            <Text style={ts.muted}>
              {text.harvested}: {formatKg(summary.totals.harvestKg)}
            </Text>
          )}
          {summary.crops
            .filter((c) => c.totals.spent > 0 || c.totals.income > 0)
            .map((c) => (
              <Text key={c.crop} style={ts.body}>
                •{' '}
                {fill(text.cropSummary, {
                  crop: cropName(c.crop),
                  spent: formatRwf(c.totals.spent),
                  earned: formatRwf(c.totals.income),
                })}
              </Text>
            ))}
        </Card>

        {/* Plots */}
        <View style={ts.row}>
          <Text style={[ts.h2, ts.flex]}>{seasonLabel(season, lang)}</Text>
          <Button label={text.addPlot} compact icon={<Plus size={16} color={Colors.textWhite} strokeWidth={2.6} />} onPress={() => setAdding(true)} />
        </View>

        {summary.plots.length === 0 ? (
          <Card>
            <EmptyState
              icon={<NotebookPen size={30} color={Colors.textMuted} />}
              text={text.noPlots}
              action={<Button label={text.addPlot} variant="soft" onPress={() => setAdding(true)} />}
            />
          </Card>
        ) : (
          summary.plots.map(({ plot, totals }) => (
            <Pressable
              key={plot.id}
              onPress={() => router.push({ pathname: '/plot/[id]', params: { id: plot.id } })}
              style={({ pressed }) => [styles.plotCard, pressed && styles.pressed]}
              accessibilityRole="button">
              <IconBadge tone={plot.harvested ? 'warn' : 'good'} size={44}>
                {plot.harvested ? (
                  <Wheat size={20} color={Colors.warning} strokeWidth={2.2} />
                ) : (
                  <Sprout size={20} color={Colors.success} strokeWidth={2.2} />
                )}
              </IconBadge>
              <View style={ts.flex}>
                <Text style={ts.h3} numberOfLines={1}>
                  {plot.name}
                </Text>
                <Text style={ts.muted} numberOfLines={1}>
                  {cropName(plot.crop)}
                  {plot.size > 0 ? ` · ${formatArea(plot)}` : ''} · {fill(text.planted, { date: plot.plantedOn })}
                </Text>
                <Text style={styles.plotMoney} numberOfLines={1}>
                  <Text style={{ color: Colors.danger }}>−{formatRwf(totals.spent)}</Text>
                  {'   '}
                  <Text style={{ color: Colors.success }}>+{formatRwf(totals.income)}</Text>
                  {totals.harvestKg > 0 ? `   ${formatKg(totals.harvestKg)}` : ''}
                </Text>
              </View>
              <ChevronRight size={18} color={Colors.textMuted} />
            </Pressable>
          ))
        )}

        <Text style={ts.small}>💡 {text.diaryAiHint}</Text>
      </ScrollView>

      <AddPlotSheet
        visible={adding}
        onClose={() => setAdding(false)}
        onSaved={(id) => {
          setAdding(false);
          router.push({ pathname: '/plot/[id]', params: { id } });
        }}
      />
    </SafeAreaView>
  );
}

function AddPlotSheet({ visible, onClose, onSaved }: { visible: boolean; onClose: () => void; onSaved: (id: string) => void }) {
  const { profile } = useApp();
  const lang = profile.language;
  const text = tt(lang);
  const ts = useToolStyles();
  const [name, setName] = useState('');
  const [crop, setCrop] = useState<string>(profile.crops[0] ?? 'beans');
  const [otherCrop, setOtherCrop] = useState('');
  const [size, setSize] = useState('');
  const [unit, setUnit] = useState<AreaUnit>('are');
  const [plantedOn, setPlantedOn] = useState(todayISO);
  const [notes, setNotes] = useState('');
  const [tried, setTried] = useState(false);

  const cropChoices = [...new Set([...profile.crops, 'maize', 'beans', 'irish_potatoes', 'cassava'])];
  const sizeNum = size.trim() ? parseAmount(size) : 0;
  const sizeError = tried && (Number.isNaN(sizeNum) || sizeNum < 0) ? text.invalidNumber : null;
  const dateError = tried && !isValidISODate(plantedOn) ? text.date : null;
  const finalCrop = crop === '__other' ? otherCrop.trim() : crop;

  const save = async () => {
    setTried(true);
    if (Number.isNaN(sizeNum) || sizeNum < 0 || !isValidISODate(plantedOn) || !finalCrop) return;
    const plot = await addPlot({
      name: name.trim() || getCropDisplayName(finalCrop, lang),
      crop: finalCrop,
      size: sizeNum,
      unit,
      plantedOn,
      notes: notes.trim() || undefined,
    });
    setName('');
    setSize('');
    setNotes('');
    setTried(false);
    onSaved(plot.id);
  };

  return (
    <Sheet visible={visible} title={text.addPlot} onClose={onClose}>
      <Text style={ts.muted}>{text.crop}</Text>
      <View style={ts.wrap}>
        {cropChoices.map((c) => (
          <Chip key={c} label={getCropDisplayName(c, lang)} selected={crop === c} onPress={() => setCrop(c)} />
        ))}
        <Chip label={text.otherCrop} selected={crop === '__other'} onPress={() => setCrop('__other')} />
      </View>
      {crop === '__other' && <Field label={text.otherCrop} value={otherCrop} onChangeText={setOtherCrop} />}
      <Field label={text.plotName} placeholder={text.plotNameHint} value={name} onChangeText={setName} />
      <View style={ts.row}>
        <View style={ts.flex}>
          <Field label={text.size} value={size} onChangeText={setSize} keyboardType="decimal-pad" placeholder="5" error={sizeError} />
        </View>
        <View style={[ts.wrap, { paddingTop: 20 }]}>
          {UNITS.map((u) => (
            <Chip key={u.id} label={u.label} selected={unit === u.id} onPress={() => setUnit(u.id)} />
          ))}
        </View>
      </View>
      <Field label={text.plantedOn} value={plantedOn} onChangeText={setPlantedOn} autoCapitalize="none" error={dateError} />
      <Field label={text.notes} value={notes} onChangeText={setNotes} multiline />
      <Button label={text.save} onPress={save} />
    </Sheet>
  );
}

const useStyles = makeStyles((Colors) =>
  StyleSheet.create({
    pressed: { opacity: 0.85 },
    totalsCard: { gap: Spacing.md },
    totalsRow: { flexDirection: 'row', gap: Spacing.md },
    total: { flex: 1, gap: 2 },
    totalLabel: { fontSize: 12, fontWeight: '700', color: Colors.textSecondary, textTransform: 'uppercase' },
    totalValue: { fontSize: 22, fontWeight: '800' },
    profitBox: { flexDirection: 'row', alignItems: 'center', gap: 8, padding: 12, borderRadius: Radius.md },
    profitLabel: { flex: 1, fontSize: 15, fontWeight: '800', color: Colors.textPrimary },
    profitValue: { fontSize: 18, fontWeight: '800' },
    plotCard: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: Spacing.md,
      padding: Spacing.md,
      borderRadius: Radius.lg,
      backgroundColor: Colors.card,
      borderWidth: 1,
      borderColor: Colors.divider,
    },
    plotMoney: { fontSize: 13, fontWeight: '700', marginTop: 4, color: Colors.textSecondary },
  })
);
