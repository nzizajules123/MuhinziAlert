import { Calculator, Pencil } from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button, Chip, ChipRow, EmptyState, Field, OfflineBanner, parseAmount, ScreenHeader, Sheet, useToolStyles } from '@/components/muhinzi/ToolKit';
import { Card } from '@/components/ui/primitives';
import { Radius, Spacing } from '@/constants/colors';
import { getCropDisplayName } from '@/constants/i18n';
import { fill, ToolsText, tt } from '@/constants/toolsText';
import { useApp } from '@/context/AppContext';
import { makeStyles, useColors } from '@/context/ThemeContext';
import { AreaUnit, formatRwf } from '@/services/farmDiary';
import { CALCULATOR_CROPS, calculateInputs, InputLine, priceKey, setPrice, usePrices } from '@/services/inputCalculator';

const UNITS: { id: AreaUnit; label: string }[] = [
  { id: 'm2', label: 'm²' },
  { id: 'are', label: 'are' },
  { id: 'ha', label: 'ha' },
];

function inputLabel(text: ToolsText, line: InputLine): string {
  if (line.id === 'seed') return line.unit === 'cuttings' ? text.in_seedCuttings : text.in_seed;
  return text[`in_${line.id}` as const];
}

const formatQty = (n: number) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ',');

export default function CalculatorScreen() {
  const Colors = useColors();
  const ts = useToolStyles();
  const styles = useStyles();
  const { profile } = useApp();
  const lang = profile.language;
  const text = tt(lang);
  const prices = usePrices();

  const crops = useMemo(
    () => [...new Set([...profile.crops.filter((c) => CALCULATOR_CROPS.includes(c)), ...CALCULATOR_CROPS])],
    [profile.crops]
  );
  const [crop, setCrop] = useState(crops[0]);
  const [size, setSize] = useState('');
  const [unit, setUnit] = useState<AreaUnit>('are');
  const [editing, setEditing] = useState<InputLine | null>(null);
  const [priceText, setPriceText] = useState('');

  const sizeNum = parseAmount(size);
  const result = useMemo(() => calculateInputs(crop, sizeNum, unit, prices), [crop, sizeNum, unit, prices]);

  const timingText = (line: InputLine) =>
    line.timing === 'topDress' ? text.t_topDress : line.timing === 'beforePlanting' ? text.t_beforePlanting : text.t_planting;

  const openPrice = (line: InputLine) => {
    setEditing(line);
    setPriceText(String(line.pricePerUnit));
  };
  const savePrice = async () => {
    const n = parseAmount(priceText);
    if (editing && n >= 0) await setPrice(priceKey(editing.id, crop), n);
    setEditing(null);
  };

  return (
    <SafeAreaView style={ts.safeArea} edges={['top']}>
      <ScreenHeader title={text.calcTitle} subtitle={text.calcSub} />
      <OfflineBanner />
      <ScrollView contentContainerStyle={ts.scroll} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
        <ChipRow>
          {crops.map((c) => (
            <Chip key={c} label={getCropDisplayName(c, lang)} selected={c === crop} onPress={() => setCrop(c)} />
          ))}
        </ChipRow>

        <Card style={styles.sizeCard}>
          <Field label={text.plotSize} value={size} onChangeText={setSize} keyboardType="decimal-pad" placeholder="10" />
          <View style={ts.wrap}>
            {UNITS.map((u) => (
              <Chip key={u.id} label={u.label} selected={unit === u.id} onPress={() => setUnit(u.id)} />
            ))}
          </View>
          {result && <Text style={ts.muted}>{fill(text.spacing, { s: result.rates.spacing })}</Text>}
        </Card>

        {!result ? (
          <Card>
            <EmptyState icon={<Calculator size={30} color={Colors.textMuted} />} text={text.enterSize} />
          </Card>
        ) : (
          <>
            <Text style={ts.h2}>{text.youNeed}</Text>
            <Card padded={false}>
              {result.lines.map((line, i) => (
                <View key={line.id} style={[styles.line, i > 0 && styles.lineDivider]}>
                  <View style={ts.flex}>
                    <Text style={ts.h3}>{inputLabel(text, line)}</Text>
                    <Text style={styles.qty}>
                      {formatQty(line.quantity)} {line.unit === 'kg' ? 'kg' : ''}
                      {line.bags != null && line.bags >= 0.5 ? `  ·  ${fill(text.bags, { n: line.bags })}` : ''}
                    </Text>
                    <Text style={ts.small}>{timingText(line)}</Text>
                  </View>
                  <Pressable onPress={() => openPrice(line)} style={({ pressed }) => [styles.costBox, pressed && styles.pressed]} accessibilityRole="button">
                    <Text style={styles.cost}>{formatRwf(line.cost)}</Text>
                    <View style={styles.unitPrice}>
                      <Pencil size={11} color={Colors.textMuted} />
                      <Text style={ts.small}>
                        {formatRwf(line.pricePerUnit)}/{line.unit === 'kg' ? 'kg' : '1'}
                      </Text>
                    </View>
                  </Pressable>
                </View>
              ))}
              <View style={[styles.line, styles.lineDivider, styles.totalLine]}>
                <Text style={[ts.h3, ts.flex]}>{text.estCost}</Text>
                <Text style={styles.total}>{formatRwf(result.total)}</Text>
              </View>
            </Card>
            <Text style={ts.small}>✏️ {text.tapToEditPrice}</Text>
          </>
        )}

        <Text style={ts.small}>ℹ️ {text.calcNote}</Text>
      </ScrollView>

      <Sheet
        visible={!!editing}
        title={editing ? fill(text.pricePer, { unit: editing.unit === 'kg' ? 'kg' : inputLabel(text, editing) }) : ''}
        onClose={() => setEditing(null)}>
        {editing && <Text style={ts.muted}>{inputLabel(text, editing)}</Text>}
        <Field label="RWF" value={priceText} onChangeText={setPriceText} keyboardType="number-pad" autoFocus />
        <Button label={text.save} onPress={savePrice} />
      </Sheet>
    </SafeAreaView>
  );
}

const useStyles = makeStyles((Colors) =>
  StyleSheet.create({
    pressed: { opacity: 0.8 },
    sizeCard: { gap: Spacing.md },
    line: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md, padding: Spacing.md },
    lineDivider: { borderTopWidth: 1, borderTopColor: Colors.divider },
    qty: { fontSize: 17, fontWeight: '800', color: Colors.primary, marginVertical: 2 },
    costBox: { alignItems: 'flex-end', padding: 8, borderRadius: Radius.md, backgroundColor: Colors.cardSubtle },
    cost: { fontSize: 15, fontWeight: '800', color: Colors.textPrimary },
    unitPrice: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 2 },
    totalLine: { backgroundColor: Colors.mintSoft, borderBottomLeftRadius: Radius.lg, borderBottomRightRadius: Radius.lg },
    total: { fontSize: 19, fontWeight: '800', color: Colors.primary },
  })
);
