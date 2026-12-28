import { useRouter } from 'expo-router';
import { Bug, Camera, ChevronDown, ChevronUp, ShieldCheck, Users } from 'lucide-react-native';
import React, { useEffect, useState } from 'react';
import { Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button, Chip, ChipRow, EmptyState, OfflineBanner, ScreenHeader, useToolStyles } from '@/components/muhinzi/ToolKit';
import { Card, IconBadge, Pill } from '@/components/ui/primitives';
import { Radius, Spacing } from '@/constants/colors';
import { t } from '@/constants/i18n';
import { fill, tt } from '@/constants/toolsText';
import { useApp } from '@/context/AppContext';
import { makeStyles, useColors } from '@/context/ThemeContext';
import { OutbreakItem, outbreakAdvice, outbreakName } from '@/services/outbreaks';

export default function OutbreaksScreen() {
  const Colors = useColors();
  const ts = useToolStyles();
  const router = useRouter();
  const { profile, outbreaks, isLoadingWeather, refreshWeatherAndAlerts, markAlertsSeen } = useApp();
  const lang = profile.language;
  const text = tt(lang);
  const [domainFilter, setDomainFilter] = useState<'all' | 'crop' | 'livestock' | 'tree'>('all');

  useEffect(() => {
    markAlertsSeen();
  }, [markAlertsSeen]);

  const allItems = outbreaks?.items ?? [];
  const items = domainFilter === 'all' ? allItems : allItems.filter((item) => (item.domain || 'crop') === domainFilter);

  return (
    <SafeAreaView style={ts.safeArea} edges={['top']}>
      <ScreenHeader title={text.outbreaksTitle} subtitle={fill(text.outbreaksSub, { district: profile.district })} />
      <OfflineBanner />
      <ScrollView
        contentContainerStyle={ts.scroll}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={isLoadingWeather} onRefresh={refreshWeatherAndAlerts} tintColor={Colors.primary} />}>
        <ChipRow>
          <Chip label="All" selected={domainFilter === 'all'} onPress={() => setDomainFilter('all')} />
          <Chip label="Crops" selected={domainFilter === 'crop'} onPress={() => setDomainFilter('crop')} />
          <Chip label="Livestock" selected={domainFilter === 'livestock'} onPress={() => setDomainFilter('livestock')} />
          <Chip label="Trees" selected={domainFilter === 'tree'} onPress={() => setDomainFilter('tree')} />
        </ChipRow>
        {items.length === 0 ? (
          <Card>
            <EmptyState icon={<ShieldCheck size={34} color={Colors.success} />} text={text.outbreaksEmpty} />
          </Card>
        ) : (
          items.map((item) => <OutbreakCard key={`${item.domain || 'crop'}-${item.key}`} item={item} />)
        )}

        <Button
          label={text.outbreakCheck}
          icon={<Camera size={18} color={Colors.textWhite} strokeWidth={2.3} />}
          onPress={() => router.push({ pathname: '/advisor', params: { photo: '1' } })}
        />
        <Text style={ts.small}>🔒 {text.outbreakPrivacy}</Text>
      </ScrollView>
    </SafeAreaView>
  );
}

function OutbreakCard({ item }: { item: OutbreakItem }) {
  const Colors = useColors();
  const ts = useToolStyles();
  const styles = useStyles();
  const { profile } = useApp();
  const lang = profile.language;
  const text = tt(lang);
  const dict = t(lang);
  const [open, setOpen] = useState(item.alert);
  const advice = outbreakAdvice(item, lang);
  const tone = item.severity === 'high' ? 'danger' : item.alert ? 'warn' : 'neutral';
  const levelLabel = item.severity === 'high' ? dict.levelHigh : item.severity === 'medium' ? dict.levelMedium : dict.levelLow;

  return (
    <Card style={styles.card}>
      <Pressable onPress={() => setOpen((v) => !v)} style={ts.row} accessibilityRole="button">
        <IconBadge tone={tone} size={44}>
          <Bug size={20} color={tone === 'danger' ? Colors.danger : tone === 'warn' ? Colors.warning : Colors.textSecondary} strokeWidth={2.2} />
        </IconBadge>
        <View style={ts.flex}>
          <Text style={ts.h3}>{outbreakName(item, lang)}</Text>
          {item.plants.length > 0 && (
            <Text style={ts.muted} numberOfLines={1}>
              {text.outbreakOn}: {item.plants.join(', ')}
            </Text>
          )}
        </View>
        {open ? <ChevronUp size={18} color={Colors.textMuted} /> : <ChevronDown size={18} color={Colors.textMuted} />}
      </Pressable>

      <View style={ts.wrap}>
        {item.alert && <Pill label={text.outbreakWatch} tone="danger" />}
        <Pill label={levelLabel} tone={tone} />
        <View style={styles.countPill}>
          <Users size={13} color={Colors.textSecondary} />
          <Text style={styles.countText}>{fill(text.outbreakFarmers, { n: item.neighbours })}</Text>
        </View>
        {item.inSector > 0 && <Pill label={fill(text.outbreakInSector, { n: item.inSector })} tone="warn" />}
        {item.mine > 0 && <Pill label={text.outbreakYours} tone="info" />}
      </View>
      <Text style={ts.small}>{fill(text.outbreakLast, { date: item.lastReportedAt.slice(0, 10) })}</Text>

      {open && advice.length > 0 && (
        <View style={styles.advice}>
          <Text style={styles.adviceTitle}>{text.outbreakHowToProtect}</Text>
          {advice.map((a, i) => (
            <View key={i} style={styles.bullet}>
              <View style={styles.dot} />
              <Text style={[ts.body, ts.flex]}>{a}</Text>
            </View>
          ))}
        </View>
      )}
    </Card>
  );
}

const useStyles = makeStyles((Colors) =>
  StyleSheet.create({
    card: { gap: Spacing.sm },
    countPill: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 5,
      paddingHorizontal: 10,
      paddingVertical: 5,
      borderRadius: Radius.pill,
      backgroundColor: Colors.pillBg,
    },
    countText: { fontSize: 12, fontWeight: '700', color: Colors.textSecondary },
    advice: { gap: 6, padding: Spacing.md, borderRadius: Radius.md, backgroundColor: Colors.successSoft },
    adviceTitle: { fontSize: 13, fontWeight: '800', color: Colors.success },
    bullet: { flexDirection: 'row', gap: 8, alignItems: 'flex-start' },
    dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: Colors.success, marginTop: 7 },
  })
);
