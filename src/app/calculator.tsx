import { useRouter } from 'expo-router';
import { Calculator, Pencil, Sparkles, TrendingUp } from 'lucide-react-native';
import React, { useEffect, useMemo, useState } from 'react';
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
import {
  CALCULATOR_CROPS,
  calculateInputs,
  estimateCropEconomics,
  InputLine,
  priceKey,
  setPrice,
  usePrices,
} from '@/services/inputCalculator';
import { fetchMarketPrices, getCachedCropMarketPrice } from '@/services/market';

const PROFIT_COPY = {
  en: {
    heading: 'Expected harvest & market profit',
    yieldLabel: 'Expected harvest',
    marketPrice: 'Market price',
    liveAt: 'Live ·',
    estPrice: 'Typical Rwanda price',
    revenue: 'Est. harvest value',
    plantingCost: 'Planting cost',
    netProfit: 'Est. net profit',
    askAi: 'Ask AI to plan planting & budget',
  },
  rw: {
    heading: 'Umusaruro n’inyungu ku isoko',
    yieldLabel: 'Umusaruro uteganyijwe',
    marketPrice: 'Igiciro ku isoko',
    liveAt: 'Isoko ·',
    estPrice: 'Igiciro gisanzwe mu Rwanda',
    revenue: 'Agaciro k’umusaruro',
    plantingCost: 'Amafaranga yo guhinga',
    netProfit: 'Inyungu iteganyijwe',
    askAi: 'Baza AI itegure guhinga n’ingengo y’imari',
  },
  fr: {
    heading: 'Récolte et profit estimés',
    yieldLabel: 'Récolte attendue',
    marketPrice: 'Prix du marché',
    liveAt: 'Marché ·',
    estPrice: 'Prix moyen au Rwanda',
    revenue: 'Valeur estimée',
    plantingCost: 'Coût de plantation',
    netProfit: 'Profit net estimé',
    askAi: 'Demander à l’IA un plan et budget',
  },
} as const;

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
  const router = useRouter();
  const { profile } = useApp();
  const lang = profile.language;
  const text = tt(lang);
  const pCopy = PROFIT_COPY[lang] || PROFIT_COPY.en;
  const prices = usePrices();

  const crops = useMemo(
    () => [...new Set([...profile.crops.filter((c) => CALCULATOR_CROPS.includes(c)), ...CALCULATOR_CROPS])],
    [profile.crops]
  );
  const [crop, setCrop] = useState(crops[0]);
  const [size, setSize] = useState(() => (profile.farmSize && profile.farmSize > 0 ? String(profile.farmSize) : ''));
  const [unit, setUnit] = useState<AreaUnit>(() => profile.farmSizeUnit || 'are');
  const [editing, setEditing] = useState<InputLine | null>(null);
  const [priceText, setPriceText] = useState('');
  const [marketInfo, setMarketInfo] = useState<{ price: number; market?: string } | null>(() =>
    getCachedCropMarketPrice(crops[0])
  );

  useEffect(() => {
    let active = true;
    fetchMarketPrices(profile.district, [crop])
      .then((res) => {
        if (!active) return;
        const row = res.data?.crops.find((c) => c.crop === crop);
        const top = row?.markets[0];
        if (top?.latest?.price) {
          setMarketInfo({ price: top.latest.price, market: top.market });
        } else if (row?.national?.median) {
          setMarketInfo({ price: row.national.median });
        } else {
          setMarketInfo(getCachedCropMarketPrice(crop));
        }
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [profile.district, crop]);

  const sizeNum = parseAmount(size);
  const result = useMemo(() => calculateInputs(crop, sizeNum, unit, prices), [crop, sizeNum, unit, prices]);
  const economics = useMemo(
    () => estimateCropEconomics(crop, sizeNum, unit, prices, marketInfo?.price),
    [crop, sizeNum, unit, prices, marketInfo]
  );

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

            {economics && (
              <>
                <Text style={ts.h2}>{pCopy.heading}</Text>
                <Card padded={false}>
                  <View style={styles.line}>
                    <View style={ts.flex}>
                      <Text style={ts.h3}>{pCopy.yieldLabel}</Text>
                      <Text style={ts.small}>
                        {marketInfo?.market ? `${pCopy.liveAt} ${marketInfo.market}` : pCopy.estPrice}
                      </Text>
                    </View>
                    <View style={styles.profitRight}>
                      <Text style={styles.cost}>{formatQty(economics.expectedYieldKg)} kg</Text>
                      <Text style={ts.small}>@ {formatRwf(economics.marketPricePerKg)}/kg</Text>
                    </View>
                  </View>

                  <View style={[styles.line, styles.lineDivider]}>
                    <Text style={[ts.h3, ts.flex]}>{pCopy.revenue}</Text>
                    <Text style={styles.cost}>{formatRwf(economics.estimatedRevenue)}</Text>
                  </View>

                  <View style={[styles.line, styles.lineDivider]}>
                    <Text style={[ts.muted, ts.flex]}>{pCopy.plantingCost}</Text>
                    <Text style={ts.muted}>- {formatRwf(economics.plantingCost)}</Text>
                  </View>

                  <View style={[styles.line, styles.lineDivider, styles.totalLine]}>
                    <View style={styles.profitTitleRow}>
                      <TrendingUp size={18} color={Colors.primary} strokeWidth={2.4} />
                      <Text style={ts.h3}>{pCopy.netProfit}</Text>
                    </View>
                    <Text
                      style={[
                        styles.total,
                        economics.estimatedProfit < 0 && { color: Colors.danger },
                      ]}>
                      {economics.estimatedProfit >= 0 ? '+' : ''}
                      {formatRwf(economics.estimatedProfit)}
                    </Text>
                  </View>
                </Card>

                <Pressable
                  onPress={() => router.push('/advisor')}
                  style={({ pressed }) => [styles.aiPlanBtn, pressed && styles.pressed]}
                  accessibilityRole="button">
                  <Sparkles size={17} color={Colors.textWhite} strokeWidth={2.3} />
                  <Text style={styles.aiPlanBtnText}>{pCopy.askAi}</Text>
                </Pressable>
              </>
            )}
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
    profitRight: { alignItems: 'flex-end' },
    profitTitleRow: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8 },
    aiPlanBtn: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 8,
      backgroundColor: Colors.primary,
      paddingVertical: 14,
      paddingHorizontal: 16,
      borderRadius: Radius.lg,
    },
    aiPlanBtnText: { color: Colors.textWhite, fontSize: 14, fontWeight: '800' },
  })
);
