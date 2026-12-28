import { useRouter } from 'expo-router';
import {
  AlertTriangle,
  CalendarPlus,
  Droplets,
  HeartPulse,
  Plus,
  ShieldAlert,
  Stethoscope,
  Trash2,
} from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import {
  Button,
  Chip,
  ChipRow,
  EmptyState,
  Field,
  OfflineBanner,
  ScreenHeader,
  Sheet,
  useToolStyles,
} from '@/components/muhinzi/ToolKit';
import { Card, IconBadge, Pill } from '@/components/ui/primitives';
import { Radius, Spacing } from '@/constants/colors';
import { useApp } from '@/context/AppContext';
import { makeStyles, useColors } from '@/context/ThemeContext';
import {
  AI_VET_DISCLAIMER,
  buildLivestockAlerts,
  buildLivestockCalendarTasks,
  calculateDailyRation,
  LIVESTOCK_SPECS,
} from '@/services/livestock';
import {
  LivestockHousing,
  LivestockProfile,
  LivestockPurpose,
  LivestockSpecies,
} from '@/types/app';

const SPECIES_LIST: LivestockSpecies[] = ['cattle', 'goats', 'poultry', 'pigs', 'sheep', 'rabbits'];
const PURPOSE_LIST: LivestockPurpose[] = ['dairy', 'meat', 'eggs', 'breeding', 'dual'];
const HOUSING_LIST: LivestockHousing[] = ['zero-grazing', 'free-range', 'mixed', 'coop', 'hutch'];

const BIOSECURITY_CHECKLIST = {
  en: [
    'Isolate sick animals immediately; stop shared grazing or water troughs.',
    'Halt animal sales or movement when fever, blisters, or sudden deaths appear.',
    'Disinfect boots, tools, feeders, and pen entrances daily.',
    'Contact your local Sector Veterinary Officer immediately for urgent signs.',
  ],
  rw: [
    'Tanda itungo rirwaye ako kanya; uribuze gusangira amazi cyangwa ubwatsi.',
    'Hagarika kugurisha cyangwa kwimura amatungo igihe hari umuriro cyangwa ibisebe.',
    'Sukura inkweto, ibikoresho n’ibiraro ukoresheje imiti isukura.',
    'Hamagara veterineri w’umurenge ako kanya igihe ibimenyetso bikomeye.',
  ],
  fr: [
    'Isolez immédiatement tout animal malade et séparez abreuvoirs et pâturages.',
    'Stoppez tout déplacement ou vente en cas de fièvre, lésions ou pertes soudaines.',
    'Désinfectez bottes, outils, mangeoires et entrées des enclos.',
    'Contactez d’urgence le vétérinaire de secteur pour tout signe grave.',
  ],
} as const;

export default function LivestockScreen() {
  const Colors = useColors();
  const ts = useToolStyles();
  const styles = useStyles();
  const router = useRouter();
  const { profile, weather, updateProfile, addTasks } = useApp();
  const lang = profile.language;

  const herds = useMemo(() => profile.livestockProfiles ?? [], [profile.livestockProfiles]);
  const weatherAlerts = useMemo(
    () => buildLivestockAlerts(herds, weather, profile.district, lang),
    [herds, weather, profile.district, lang]
  );

  const [sheetOpen, setSheetOpen] = useState(false);
  const [species, setSpecies] = useState<LivestockSpecies>('cattle');
  const [purpose, setPurpose] = useState<LivestockPurpose>('dairy');
  const [housing, setHousing] = useState<LivestockHousing>('zero-grazing');
  const [headcountText, setHeadcountText] = useState('2');
  const [notice, setNotice] = useState<string | null>(null);

  const handleSaveHerd = async () => {
    const count = Math.max(1, parseInt(headcountText, 10) || 1);
    const next: LivestockProfile = {
      id: `lv-${Date.now()}`,
      species,
      purpose,
      housing,
      headcount: count,
    };
    const nextModes = Array.from(new Set([...(profile.modes ?? ['crops']), 'livestock' as const]));
    await updateProfile({
      modes: nextModes,
      livestockProfiles: [...herds, next],
    });
    setSheetOpen(false);
    setNotice(
      lang === 'rw'
        ? 'Itungo ryabitswe!'
        : lang === 'fr'
          ? 'Troupeau enregistré !'
          : 'Herd / flock saved!'
    );
  };

  const handleRemoveHerd = async (id: string) => {
    await updateProfile({
      livestockProfiles: herds.filter((h) => h.id !== id),
    });
  };

  const handleAddCareSchedule = async (herd: LivestockProfile) => {
    const draftTasks = buildLivestockCalendarTasks(herd, lang).map((task) => ({
      title: task.title,
      date: task.date,
      category: task.category,
      source: 'ai' as const,
    }));
    await addTasks(draftTasks);
    setNotice(
      lang === 'rw'
        ? 'Gahunda y’inkingo n’isuku yongewe kuri kalendari.'
        : lang === 'fr'
          ? 'Calendrier sanitaire ajouté.'
          : 'Care schedule (cleaning, deworming, vaccination) added to Calendar.'
    );
  };

  return (
    <SafeAreaView style={ts.safeArea} edges={['top']}>
      <ScreenHeader
        title={lang === 'rw' ? 'Ubworozi (Aborozi)' : lang === 'fr' ? 'Élevage' : 'Livestock'}
        subtitle={`${profile.district} · ${profile.sector}`}
        right={
          <Button
            label={lang === 'rw' ? 'Ongeraho' : lang === 'fr' ? 'Ajouter' : 'Add'}
            icon={<Plus size={16} color={Colors.textWhite} strokeWidth={2.5} />}
            compact
            onPress={() => setSheetOpen(true)}
          />
        }
      />
      <OfflineBanner />

      <ScrollView contentContainerStyle={ts.scroll} showsVerticalScrollIndicator={false}>
        {!!notice && (
          <Card style={styles.noticeCard}>
            <Text style={styles.noticeText}>{notice}</Text>
          </Card>
        )}

        {/* Weather alerts for herds */}
        {weatherAlerts.map((alert) => (
          <Card key={alert.id} style={styles.alertCard}>
            <View style={ts.row}>
              <AlertTriangle size={18} color={Colors.warning} />
              <View style={ts.flex}>
                <Text style={ts.h3}>{alert.title}</Text>
                <Text style={ts.muted}>{alert.message}</Text>
              </View>
            </View>
          </Card>
        ))}

        {/* AI Vet First-Aid Safety Disclaimer */}
        <Card style={styles.disclaimerCard}>
          <View style={ts.row}>
            <IconBadge tone="warn" size={40}>
              <ShieldAlert size={20} color={Colors.warning} strokeWidth={2.2} />
            </IconBadge>
            <View style={ts.flex}>
              <Text style={ts.h3}>
                {lang === 'rw'
                  ? 'Ubutabazi bwa AI Vet'
                  : lang === 'fr'
                    ? 'Premiers secours IA Vétérinaire'
                    : 'AI Vet First-Aid Guidance'}
              </Text>
              <Text style={ts.muted}>{AI_VET_DISCLAIMER[lang]}</Text>
            </View>
          </View>
          <Button
            label={
              lang === 'rw'
                ? 'Baza AI Vet (Ifoto)'
                : lang === 'fr'
                  ? 'Consulter IA Vétérinaire'
                  : 'Open AI Vet Photo Check'
            }
            icon={<Stethoscope size={18} color={Colors.textWhite} strokeWidth={2.2} />}
            onPress={() => router.push({ pathname: '/advisor', params: { photo: '1', domain: 'livestock' } })}
          />
        </Card>

        {/* Herds & Daily Rations */}
        {herds.length === 0 ? (
          <Card>
            <EmptyState
              icon={<HeartPulse size={34} color={Colors.primary} />}
              text={
                lang === 'rw'
                  ? 'Nta matungo arandikwa. Kanda "Ongeraho" utangire gukurikirana amazi, ubwatsi n’inkingo.'
                  : lang === 'fr'
                    ? 'Aucun troupeau enregistré. Appuyez sur « Ajouter » pour calculer rations et rappels.'
                    : 'No herds or flocks yet. Tap "Add" to track daily feed, weather-adjusted water rations, and vaccine calendars.'
              }
              action={<Button label="Add herd / flock" onPress={() => setSheetOpen(true)} />}
            />
          </Card>
        ) : (
          herds.map((herd) => {
            const spec = LIVESTOCK_SPECS[herd.species];
            const ration = calculateDailyRation(herd, weather);
            return (
              <Card key={herd.id} style={styles.card}>
                <View style={ts.row}>
                  <IconBadge tone="good" size={44}>
                    <HeartPulse size={20} color={Colors.primary} strokeWidth={2.2} />
                  </IconBadge>
                  <View style={ts.flex}>
                    <Text style={ts.h3}>
                      {spec.label[lang]} · {herd.headcount}
                    </Text>
                    <Text style={ts.muted}>
                      {herd.purpose} · {herd.housing}
                    </Text>
                  </View>
                  <Pressable onPress={() => handleRemoveHerd(herd.id)} hitSlop={8}>
                    <Trash2 size={18} color={Colors.danger} />
                  </Pressable>
                </View>

                <View style={styles.rationRow}>
                  <View style={styles.rationBox}>
                    <Text style={ts.small}>Fodder</Text>
                    <Text style={styles.rationVal}>{ration.fodderKg} kg</Text>
                  </View>
                  <View style={styles.rationBox}>
                    <Text style={ts.small}>Concentrate</Text>
                    <Text style={styles.rationVal}>{ration.concentrateKg} kg</Text>
                  </View>
                  <View style={[styles.rationBox, ration.waterBoosted && styles.rationBoost]}>
                    <View style={styles.waterLabel}>
                      <Droplets size={12} color={Colors.info} />
                      <Text style={ts.small}>{ration.waterBoosted ? 'Water +20%' : 'Water'}</Text>
                    </View>
                    <Text style={styles.rationVal}>{ration.waterLiters} L</Text>
                  </View>
                </View>

                <Button
                  label={
                    lang === 'rw'
                      ? 'Shyira gahunda kuri kalendari'
                      : lang === 'fr'
                        ? 'Planifier soins & vaccins'
                        : 'Add vaccine & deworming schedule'
                  }
                  icon={<CalendarPlus size={16} color={Colors.primary} strokeWidth={2.2} />}
                  variant="soft"
                  compact
                  onPress={() => handleAddCareSchedule(herd)}
                />
              </Card>
            );
          })
        )}

        {/* Biosecurity checklist */}
        <Card style={styles.card}>
          <View style={ts.row}>
            <Pill label="Biosecurity" tone="danger" />
            <Text style={ts.h3}>FMD · RVF · Newcastle · ASF</Text>
          </View>
          {BIOSECURITY_CHECKLIST[lang].map((line, i) => (
            <View key={i} style={styles.bullet}>
              <View style={styles.dot} />
              <Text style={[ts.body, ts.flex]}>{line}</Text>
            </View>
          ))}
        </Card>
      </ScrollView>

      <Sheet visible={sheetOpen} title="Add herd / flock" onClose={() => setSheetOpen(false)}>
        <Text style={ts.h3}>Species</Text>
        <ChipRow>
          {SPECIES_LIST.map((sp) => (
            <Chip
              key={sp}
              label={LIVESTOCK_SPECS[sp].label[lang]}
              selected={species === sp}
              onPress={() => setSpecies(sp)}
            />
          ))}
        </ChipRow>

        <Text style={ts.h3}>Purpose</Text>
        <ChipRow>
          {PURPOSE_LIST.map((p) => (
            <Chip key={p} label={p} selected={purpose === p} onPress={() => setPurpose(p)} />
          ))}
        </ChipRow>

        <Text style={ts.h3}>Housing</Text>
        <ChipRow>
          {HOUSING_LIST.map((h) => (
            <Chip key={h} label={h} selected={housing === h} onPress={() => setHousing(h)} />
          ))}
        </ChipRow>

        <Field
          label="Headcount"
          value={headcountText}
          onChangeText={setHeadcountText}
          keyboardType="number-pad"
          placeholder="e.g. 2"
        />

        <Button label="Save herd / flock" onPress={handleSaveHerd} />
      </Sheet>
    </SafeAreaView>
  );
}

const useStyles = makeStyles((Colors) =>
  StyleSheet.create({
    card: { gap: Spacing.md },
    noticeCard: { backgroundColor: Colors.successSoft, borderColor: Colors.mintBorder },
    noticeText: { color: Colors.primaryDark, fontWeight: '700', fontSize: 13 },
    alertCard: { backgroundColor: Colors.warningSoft },
    disclaimerCard: { gap: Spacing.md, backgroundColor: Colors.warningSoft },
    rationRow: { flexDirection: 'row', gap: 8 },
    rationBox: {
      flex: 1,
      backgroundColor: Colors.cardSubtle,
      borderRadius: Radius.md,
      padding: 10,
      alignItems: 'center',
      gap: 2,
    },
    rationBoost: { backgroundColor: Colors.infoSoft },
    waterLabel: { flexDirection: 'row', alignItems: 'center', gap: 3 },
    rationVal: { fontSize: 15, fontWeight: '800', color: Colors.textPrimary },
    bullet: { flexDirection: 'row', gap: 8, alignItems: 'flex-start' },
    dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: Colors.danger, marginTop: 7 },
  })
);
