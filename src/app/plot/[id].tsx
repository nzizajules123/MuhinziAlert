import { useLocalSearchParams, useRouter } from 'expo-router';
import { Banknote, Coins, NotebookPen, Trash2, Wheat } from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button, Chip, EmptyState, Field, OfflineBanner, parseAmount, ScreenHeader, Sheet, useToolStyles } from '@/components/muhinzi/ToolKit';
import { Card, IconBadge } from '@/components/ui/primitives';
import { Radius, Spacing } from '@/constants/colors';
import { getCropDisplayName } from '@/constants/i18n';
import { fill, ToolsText, tt } from '@/constants/toolsText';
import { useApp } from '@/context/AppContext';
import { makeStyles, useColors } from '@/context/ThemeContext';
import {
  addRecord,
  COST_CATEGORIES,
  CostCategory,
  deletePlot,
  deleteRecord,
  formatArea,
  formatKg,
  formatRwf,
  plotAreaM2,
  RecordKind,
  recordsOfPlot,
  seasonLabel,
  totalsOf,
  useDiary,
} from '@/services/farmDiary';
import { isValidISODate, todayISO } from '@/services/farmTasks';

const catLabel = (text: ToolsText, c: CostCategory) => text[`cat_${c}` as const];

export default function PlotScreen() {
  const Colors = useColors();
  const ts = useToolStyles();
  const styles = useStyles();
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { profile } = useApp();
  const lang = profile.language;
  const text = tt(lang);
  const diary = useDiary();

  const plot = diary.plots.find((p) => p.id === id);
  const records = useMemo(() => (plot ? recordsOfPlot(diary, plot.id) : []), [diary, plot]);
  const totals = useMemo(() => totalsOf(records), [records]);
  const [adding, setAdding] = useState<RecordKind | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);

  if (!plot) {
    return (
      <SafeAreaView style={ts.safeArea} edges={['top']}>
        <ScreenHeader title={text.diaryTitle} />
        <EmptyState icon={<NotebookPen size={30} color={Colors.textMuted} />} text={text.plotNotFound} />
      </SafeAreaView>
    );
  }

  const ares = plotAreaM2(plot) / 100;
  const yieldPerAre = ares > 0 && totals.harvestKg > 0 ? Math.round((totals.harvestKg / ares) * 10) / 10 : null;

  const removePlot = async () => {
    if (!confirmDelete) {
      setConfirmDelete(true);
      return;
    }
    await deletePlot(plot.id);
    router.back();
  };

  const kindIcon = (kind: RecordKind) =>
    kind === 'cost' ? (
      <Coins size={18} color={Colors.danger} strokeWidth={2.2} />
    ) : kind === 'sale' ? (
      <Banknote size={18} color={Colors.success} strokeWidth={2.2} />
    ) : (
      <Wheat size={18} color={Colors.warning} strokeWidth={2.2} />
    );

  return (
    <SafeAreaView style={ts.safeArea} edges={['top']}>
      <ScreenHeader
        title={plot.name}
        subtitle={`${getCropDisplayName(plot.crop, lang)}${plot.size > 0 ? ` · ${formatArea(plot)}` : ''} · ${seasonLabel(plot.season, lang)}`}
      />
      <OfflineBanner />
      <ScrollView contentContainerStyle={ts.scroll} showsVerticalScrollIndicator={false}>
        <Card style={styles.totals}>
          <View style={styles.totalItem}>
            <Text style={styles.totalLabel}>{text.spent}</Text>
            <Text style={[styles.totalValue, { color: Colors.danger }]} numberOfLines={1} adjustsFontSizeToFit>
              {formatRwf(totals.spent)}
            </Text>
          </View>
          <View style={styles.totalItem}>
            <Text style={styles.totalLabel}>{text.earned}</Text>
            <Text style={[styles.totalValue, { color: Colors.success }]} numberOfLines={1} adjustsFontSizeToFit>
              {formatRwf(totals.income)}
            </Text>
          </View>
          <View style={styles.totalItem}>
            <Text style={styles.totalLabel}>{text.harvested}</Text>
            <Text style={styles.totalValue} numberOfLines={1} adjustsFontSizeToFit>
              {formatKg(totals.harvestKg)}
            </Text>
          </View>
        </Card>
        <Text style={ts.muted}>
          {fill(text.planted, { date: plot.plantedOn })}
          {yieldPerAre ? ` · ${fill(text.yieldPerAre, { kg: yieldPerAre })}` : ''}
          {totals.spent || totals.income ? ` · ${totals.profit >= 0 ? text.profit : text.loss}: ${formatRwf(Math.abs(totals.profit))}` : ''}
        </Text>
        {!!plot.notes && <Text style={ts.body}>{plot.notes}</Text>}

        <View style={styles.addRow}>
          <AddButton label={text.addCost} icon={kindIcon('cost')} onPress={() => setAdding('cost')} />
          <AddButton label={text.addHarvest} icon={kindIcon('harvest')} onPress={() => setAdding('harvest')} />
          <AddButton label={text.addSale} icon={kindIcon('sale')} onPress={() => setAdding('sale')} />
        </View>

        <Text style={ts.h2}>{text.records}</Text>
        {records.length === 0 ? (
          <Card>
            <EmptyState icon={<NotebookPen size={28} color={Colors.textMuted} />} text={text.noRecords} />
          </Card>
        ) : (
          <Card padded={false}>
            {records.map((r, i) => (
              <View key={r.id} style={[styles.recordRow, i > 0 && styles.recordDivider]}>
                <IconBadge tone={r.kind === 'cost' ? 'danger' : r.kind === 'sale' ? 'good' : 'warn'} size={36}>
                  {kindIcon(r.kind)}
                </IconBadge>
                <View style={ts.flex}>
                  <Text style={ts.h3}>
                    {r.kind === 'cost' ? catLabel(text, r.category ?? 'other') : r.kind === 'sale' ? text.addSale : text.addHarvest}
                  </Text>
                  <Text style={ts.small}>
                    {r.date}
                    {r.note ? ` · ${r.note}` : ''}
                  </Text>
                </View>
                <View style={styles.recordAmount}>
                  {r.amount != null && (
                    <Text style={[styles.amount, { color: r.kind === 'cost' ? Colors.danger : Colors.success }]}>
                      {r.kind === 'cost' ? '−' : '+'}
                      {formatRwf(r.amount)}
                    </Text>
                  )}
                  {r.quantityKg != null && <Text style={ts.small}>{formatKg(r.quantityKg)}</Text>}
                </View>
                <Pressable onPress={() => deleteRecord(r.id)} hitSlop={8} accessibilityLabel={text.delete} style={styles.deleteBtn}>
                  <Trash2 size={15} color={Colors.textMuted} />
                </Pressable>
              </View>
            ))}
          </Card>
        )}

        <Button
          label={confirmDelete ? text.deletePlotConfirm : text.deletePlot}
          variant="danger"
          icon={<Trash2 size={16} color={Colors.danger} />}
          onPress={removePlot}
        />
      </ScrollView>

      <AddRecordSheet kind={adding} plotId={plot.id} onClose={() => setAdding(null)} />
    </SafeAreaView>
  );
}

function AddButton({ label, icon, onPress }: { label: string; icon: React.ReactNode; onPress: () => void }) {
  const styles = useStyles();
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.addBtn, pressed && styles.pressed]} accessibilityRole="button">
      {icon}
      <Text style={styles.addBtnText} numberOfLines={1}>
        + {label}
      </Text>
    </Pressable>
  );
}

function AddRecordSheet({ kind, plotId, onClose }: { kind: RecordKind | null; plotId: string; onClose: () => void }) {
  const ts = useToolStyles();
  const { profile } = useApp();
  const text = tt(profile.language);
  const [category, setCategory] = useState<CostCategory>('seed');
  const [amount, setAmount] = useState('');
  const [qty, setQty] = useState('');
  const [date, setDate] = useState(todayISO);
  const [note, setNote] = useState('');
  const [tried, setTried] = useState(false);

  const amountNum = parseAmount(amount);
  const qtyNum = parseAmount(qty);
  const needsAmount = kind === 'cost' || kind === 'sale';
  const needsQty = kind === 'harvest';
  const amountError = tried && needsAmount && !(amountNum > 0) ? text.invalidNumber : null;
  const qtyError = tried && ((needsQty && !(qtyNum > 0)) || (qty.trim() && Number.isNaN(qtyNum))) ? text.invalidNumber : null;
  const dateError = tried && !isValidISODate(date) ? text.date : null;

  const close = () => {
    setAmount('');
    setQty('');
    setNote('');
    setTried(false);
    onClose();
  };

  const save = async () => {
    setTried(true);
    if (!kind || amountError || qtyError || !isValidISODate(date)) return;
    if (needsAmount && !(amountNum > 0)) return;
    if (needsQty && !(qtyNum > 0)) return;
    await addRecord({
      plotId,
      date,
      kind,
      category: kind === 'cost' ? category : undefined,
      amount: needsAmount ? Math.round(amountNum) : undefined,
      quantityKg: qtyNum > 0 ? qtyNum : undefined,
      note: note.trim() || undefined,
    });
    close();
  };

  const title = kind === 'cost' ? text.addCost : kind === 'sale' ? text.addSale : text.addHarvest;

  return (
    <Sheet visible={kind !== null} title={title} onClose={close}>
      {kind === 'cost' && (
        <>
          <Text style={ts.muted}>{text.category}</Text>
          <View style={ts.wrap}>
            {COST_CATEGORIES.map((c) => (
              <Chip key={c} label={catLabel(text, c)} selected={category === c} onPress={() => setCategory(c)} />
            ))}
          </View>
        </>
      )}
      {needsAmount && (
        <Field label={text.amountRwf} value={amount} onChangeText={setAmount} keyboardType="number-pad" placeholder="10,000" error={amountError} />
      )}
      {(kind === 'harvest' || kind === 'sale') && (
        <Field label={text.quantityKg} value={qty} onChangeText={setQty} keyboardType="decimal-pad" placeholder="100" error={qtyError} />
      )}
      <Field label={text.date} value={date} onChangeText={setDate} autoCapitalize="none" error={dateError} />
      <Field label={text.notes} value={note} onChangeText={setNote} />
      <Button label={text.save} onPress={save} />
    </Sheet>
  );
}

const useStyles = makeStyles((Colors) =>
  StyleSheet.create({
    pressed: { opacity: 0.85 },
    totals: { flexDirection: 'row', gap: Spacing.sm },
    totalItem: { flex: 1, gap: 2 },
    totalLabel: { fontSize: 11, fontWeight: '800', color: Colors.textSecondary, textTransform: 'uppercase' },
    totalValue: { fontSize: 17, fontWeight: '800', color: Colors.textPrimary },
    addRow: { flexDirection: 'row', gap: Spacing.sm },
    addBtn: {
      flex: 1,
      alignItems: 'center',
      gap: 6,
      paddingVertical: 14,
      borderRadius: Radius.lg,
      backgroundColor: Colors.card,
      borderWidth: 1.5,
      borderColor: Colors.mintBorder,
    },
    addBtnText: { fontSize: 13, fontWeight: '800', color: Colors.textPrimary },
    recordRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md, padding: Spacing.md },
    recordDivider: { borderTopWidth: 1, borderTopColor: Colors.divider },
    recordAmount: { alignItems: 'flex-end' },
    amount: { fontSize: 14, fontWeight: '800' },
    deleteBtn: { padding: 4 },
  })
);
