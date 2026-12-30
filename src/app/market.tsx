import { MapPin, RefreshCw, Store, TrendingDown, TrendingUp } from 'lucide-react-native';
import React, { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button, Chip, ChipRow, EmptyState, OfflineBanner, ScreenHeader, useToolStyles } from '@/components/muhinzi/ToolKit';
import { LivestockMarket } from '@/components/muhinzi/LivestockMarket';
import { Card, Pill } from '@/components/ui/primitives';
import { Radius, Spacing } from '@/constants/colors';
import { getCropDisplayName } from '@/constants/i18n';
import { fill, tt } from '@/constants/toolsText';
import { useApp } from '@/context/AppContext';
import { makeStyles, useColors } from '@/context/ThemeContext';
import { formatRwf } from '@/services/farmDiary';
import { CropPrices, fetchMarketPrices, MARKET_CROPS, MarketPrices, monthLabel, monthName } from '@/services/market';

export default function MarketScreen() {
  const Colors = useColors();
  const ts = useToolStyles();
  const styles = useStyles();
  const { profile } = useApp();
  const lang = profile.language;
  const text = tt(lang);

  // Farmer's crops first, then the other crops the price data covers
  const crops = useMemo(
    () => [...new Set([...profile.crops.filter((c) => MARKET_CROPS.includes(c)), ...MARKET_CROPS])],
    [profile.crops]
  );
  const [crop, setCrop] = useState(crops[0]);
  const [data, setData] = useState<MarketPrices | null>(null);
  const [savedAt, setSavedAt] = useState<string | undefined>();
  const [fromCache, setFromCache] = useState(false);
  const [loading, setLoading] = useState(true);

  const [reload, setReload] = useState(0);
  const [domain, setDomain] = useState<'crops' | 'livestock'>(() =>
    profile.modes?.includes('livestock') && !profile.modes.includes('crops') ? 'livestock' : 'crops');

  useEffect(() => {
    let active = true;
    fetchMarketPrices(profile.district, MARKET_CROPS).then((res) => {
      if (!active) return;
      setData(res.data);
      setSavedAt(res.savedAt);
      setFromCache(res.fromCache);
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, [profile.district, reload]);

  const load = () => {
    setLoading(true);
    setReload((n) => n + 1);
  };

  const prices = data?.crops.find((c) => c.crop === crop);

  return (
    <SafeAreaView style={ts.safeArea} edges={['top']}>
      <ScreenHeader title={text.marketTitle} subtitle={fill(text.marketSub, { district: profile.district })} />
      <OfflineBanner />
      <ScrollView
        contentContainerStyle={ts.scroll}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={loading && !!data} onRefresh={load} tintColor={Colors.primary} />}>
        <ChipRow>
          <Chip label={lang === 'rw' ? 'Ibihingwa' : lang === 'fr' ? 'Cultures' : 'Crops'} selected={domain === 'crops'} onPress={() => setDomain('crops')} />
          <Chip label={lang === 'rw' ? 'Amatungo' : lang === 'fr' ? 'Bétail' : 'Livestock'} selected={domain === 'livestock'} onPress={() => setDomain('livestock')} />
        </ChipRow>
        {domain === 'livestock' ? <LivestockMarket lang={lang} district={profile.district} /> : <>
        <ChipRow>
          {crops.map((c) => (
            <Chip key={c} label={getCropDisplayName(c, lang)} selected={c === crop} onPress={() => setCrop(c)} />
          ))}
        </ChipRow>

        {loading && !data ? (
          <View style={styles.loading}>
            <ActivityIndicator color={Colors.primary} />
            <Text style={ts.muted}>{text.loading}</Text>
          </View>
        ) : !data ? (
          <Card>
            <EmptyState
              icon={<Store size={30} color={Colors.textMuted} />}
              text={text.marketUnavailable}
              action={<Button label={text.tryAgain} variant="soft" icon={<RefreshCw size={16} color={Colors.primary} />} onPress={load} />}
            />
          </Card>
        ) : !prices || prices.markets.length === 0 ? (
          <Card>
            <EmptyState icon={<Store size={30} color={Colors.textMuted} />} text={text.marketNoData} />
          </Card>
        ) : (
          <CropCard prices={prices} />
        )}

        {!!data && (
          <Text style={ts.small}>
            {fill(text.marketSource, { source: data.source, month: monthLabel(data.dataAsOf, lang) })}
            {fromCache && savedAt ? `\n${fill(text.savedCopy, { date: savedAt.slice(0, 10) })}` : ''}
          </Text>
        )}
        </>}
      </ScrollView>
    </SafeAreaView>
  );
}

function CropCard({ prices }: { prices: CropPrices }) {
  const Colors = useColors();
  const ts = useToolStyles();
  const styles = useStyles();
  const { profile } = useApp();
  const lang = profile.language;
  const text = tt(lang);
  const main = prices.markets[0];
  const levelTone = prices.level === 'high' ? 'good' : prices.level === 'low' ? 'warn' : 'neutral';
  const levelText = prices.level === 'high' ? text.levelHigh : prices.level === 'low' ? text.levelLow : text.levelNormal;
  const max = Math.max(...main.series.map((p) => p.price), 1);

  return (
    <>
      <Card style={styles.mainCard}>
        <View style={ts.row}>
          <MapPin size={16} color={Colors.primary} strokeWidth={2.4} />
          <Text style={[ts.h3, ts.flex]} numberOfLines={1}>
            {main.market}
            <Text style={ts.muted}>
              {' '}
              · {main.district}
              {main.distanceKm ? ` · ${fill(text.kmAway, { km: main.distanceKm })}` : ''}
            </Text>
          </Text>
        </View>
        <View style={styles.priceRow}>
          <Text style={styles.price}>{formatRwf(main.latest.price)}</Text>
          <Text style={styles.perKg}>/ kg</Text>
        </View>
        <Text style={ts.small}>{monthLabel(main.latest.month, lang)}</Text>
        <Pill label={levelText} tone={levelTone} style={styles.levelPill} />

        <View style={styles.statsRow}>
          <View style={styles.stat}>
            <Text style={styles.statLabel}>{text.yearAvg}</Text>
            <Text style={styles.statValue}>{formatRwf(main.avg12)}</Text>
          </View>
          {main.change3m != null && (
            <View style={styles.stat}>
              <Text style={styles.statLabel}>{text.change3m}</Text>
              <View style={styles.changeRow}>
                {main.change3m >= 0 ? (
                  <TrendingUp size={15} color={Colors.success} strokeWidth={2.4} />
                ) : (
                  <TrendingDown size={15} color={Colors.danger} strokeWidth={2.4} />
                )}
                <Text style={[styles.statValue, { color: main.change3m >= 0 ? Colors.success : Colors.danger }]}>
                  {main.change3m > 0 ? '+' : ''}
                  {main.change3m}%
                </Text>
              </View>
            </View>
          )}
          {prices.national && (
            <View style={styles.stat}>
              <Text style={styles.statLabel}>{text.nationalMedian}</Text>
              <Text style={styles.statValue}>{formatRwf(prices.national.median)}</Text>
            </View>
          )}
        </View>

        {/* Last 12 months */}
        <View style={styles.chart} accessibilityLabel="12-month price chart">
          {main.series.map((p, i) => {
            const isLast = i === main.series.length - 1;
            return (
              <View key={p.month} style={styles.barCol}>
                <View
                  style={[
                    styles.bar,
                    { height: Math.max(6, Math.round((p.price / max) * 90)), backgroundColor: isLast ? Colors.primary : Colors.mintBorder },
                  ]}
                />
                <Text style={styles.barLabel}>{monthName(Number(p.month.slice(5, 7)), lang, true)}</Text>
              </View>
            );
          })}
        </View>

        {prices.bestMonth && (
          <Text style={ts.body}>📈 {fill(text.bestMonth, { month: monthName(prices.bestMonth, lang) })}</Text>
        )}
      </Card>

      {prices.markets.length > 1 && (
        <>
          <Text style={ts.h2}>{text.otherMarkets}</Text>
          <Card padded={false}>
            {prices.markets.slice(1).map((m, i) => (
              <View key={m.market} style={[styles.marketRow, i > 0 && styles.marketDivider]}>
                <View style={ts.flex}>
                  <Text style={ts.h3}>{m.market}</Text>
                  <Text style={ts.small}>
                    {m.district}
                    {m.distanceKm ? ` · ${fill(text.kmAway, { km: m.distanceKm })}` : ''} · {monthLabel(m.latest.month, lang, true)}
                  </Text>
                </View>
                <Text style={styles.marketPrice}>{formatRwf(m.latest.price)}</Text>
              </View>
            ))}
          </Card>
        </>
      )}
    </>
  );
}

const useStyles = makeStyles((Colors) =>
  StyleSheet.create({
    loading: { alignItems: 'center', gap: 10, paddingVertical: 40 },
    mainCard: { gap: Spacing.sm },
    priceRow: { flexDirection: 'row', alignItems: 'flex-end', gap: 6, marginTop: 4 },
    price: { fontSize: 34, fontWeight: '800', color: Colors.textPrimary, letterSpacing: -0.8 },
    perKg: { fontSize: 15, fontWeight: '700', color: Colors.textSecondary, marginBottom: 6 },
    levelPill: { alignSelf: 'flex-start', marginTop: 4 },
    statsRow: { flexDirection: 'row', gap: Spacing.sm, marginTop: Spacing.sm },
    stat: { flex: 1, padding: 10, borderRadius: Radius.md, backgroundColor: Colors.cardSubtle, gap: 2 },
    statLabel: { fontSize: 11, fontWeight: '700', color: Colors.textSecondary },
    statValue: { fontSize: 14, fontWeight: '800', color: Colors.textPrimary },
    changeRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
    chart: { flexDirection: 'row', alignItems: 'flex-end', gap: 4, height: 118, marginTop: Spacing.md },
    barCol: { flex: 1, alignItems: 'center', justifyContent: 'flex-end', gap: 4 },
    bar: { width: '80%', borderRadius: 4 },
    barLabel: { fontSize: 9, fontWeight: '700', color: Colors.textMuted },
    marketRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md, padding: Spacing.md },
    marketDivider: { borderTopWidth: 1, borderTopColor: Colors.divider },
    marketPrice: { fontSize: 15, fontWeight: '800', color: Colors.textPrimary },
  })
);
