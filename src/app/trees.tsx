import { useRouter } from 'expo-router';
import {
  AlertTriangle,
  Camera,
  Mountain,
  Plus,
  Trash2,
  Trees,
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
  buildTreeAlerts,
  getTreeStage,
  TREE_SPECS,
  treeAgeYears,
} from '@/services/trees';
import { TreePlot, TreePlotType, TreeSpecies } from '@/types/app';

const SPECIES_LIST: TreeSpecies[] = [
  'avocado',
  'mango',
  'citrus',
  'macadamia',
  'tree_tomato',
  'grevillea',
  'eucalyptus',
  'coffee',
  'banana',
];
const PLOT_TYPES: TreePlotType[] = ['agroforestry', 'orchard', 'backyard'];
const SLOPES: ('low' | 'medium' | 'high')[] = ['low', 'medium', 'high'];

export default function TreesScreen() {
  const Colors = useColors();
  const ts = useToolStyles();
  const styles = useStyles();
  const router = useRouter();
  const { profile, weather, updateProfile } = useApp();
  const lang = profile.language;

  const plots = useMemo(() => profile.treePlots ?? [], [profile.treePlots]);
  const weatherAlerts = useMemo(
    () => buildTreeAlerts(plots, weather, profile.district, lang),
    [plots, weather, profile.district, lang]
  );

  const [sheetOpen, setSheetOpen] = useState(false);
  const [species, setSpecies] = useState<TreeSpecies>('avocado');
  const [plotType, setPlotType] = useState<TreePlotType>('agroforestry');
  const [slopeRisk, setSlopeRisk] = useState<'low' | 'medium' | 'high'>('low');
  const [countText, setCountText] = useState('12');
  const [plantedDate, setPlantedDate] = useState(() => {
    const d = new Date();
    d.setFullYear(d.getFullYear() - 1);
    return d.toISOString().split('T')[0];
  });

  const handleSavePlot = async () => {
    const count = Math.max(1, parseInt(countText, 10) || 1);
    const next: TreePlot = {
      id: `tr-${Date.now()}`,
      species,
      count,
      plantedDate: plantedDate.trim() || new Date().toISOString().split('T')[0],
      plotType,
      spacing: TREE_SPECS[species].spacing,
      intercrop: TREE_SPECS[species].intercrop,
      slopeRisk,
    };
    const nextModes = Array.from(new Set([...(profile.modes ?? ['crops']), 'trees' as const]));
    await updateProfile({
      modes: nextModes,
      treePlots: [...plots, next],
    });
    setSheetOpen(false);
  };

  const handleRemovePlot = async (id: string) => {
    await updateProfile({
      treePlots: plots.filter((p) => p.id !== id),
    });
  };

  return (
    <SafeAreaView style={ts.safeArea} edges={['top']}>
      <ScreenHeader
        title={
          lang === 'rw'
            ? 'Ibiti n’amashyamba'
            : lang === 'fr'
              ? 'Arbres & Agroforesterie'
              : 'Trees & Agroforestry'
        }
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

        {plots.length === 0 ? (
          <Card>
            <EmptyState
              icon={<Trees size={34} color={Colors.primary} />}
              text={
                lang === 'rw'
                  ? 'Nta biti birandikwa. Kanda "Ongeraho" ukurikirane ikura ry’ibiti n’imiringoti irwanya isuri.'
                  : lang === 'fr'
                    ? 'Aucune parcelle enregistrée. Appuyez sur « Ajouter » pour suivre la croissance et l’érosion.'
                    : 'No tree plots yet. Tap "Add" to track age, multi-year growth stages, intercropping, and slope erosion alerts.'
              }
              action={<Button label="Add tree plot" onPress={() => setSheetOpen(true)} />}
            />
          </Card>
        ) : (
          plots.map((plot) => {
            const spec = TREE_SPECS[plot.species];
            const age = treeAgeYears(plot.plantedDate);
            const stage = getTreeStage(plot, lang);
            return (
              <Card key={plot.id} style={styles.card}>
                <View style={ts.row}>
                  <IconBadge tone="good" size={44}>
                    <Trees size={20} color={Colors.primary} strokeWidth={2.2} />
                  </IconBadge>
                  <View style={ts.flex}>
                    <Text style={ts.h3}>
                      {spec.label[lang]} · {plot.count}
                    </Text>
                    <Text style={ts.muted}>
                      {age} yrs · {stage.label}
                    </Text>
                  </View>
                  <Pressable onPress={() => handleRemovePlot(plot.id)} hitSlop={8}>
                    <Trash2 size={18} color={Colors.danger} />
                  </Pressable>
                </View>

                <View style={ts.wrap}>
                  <Pill label={plot.plotType} tone="good" />
                  <Pill label={plot.spacing || spec.spacing} tone="info" />
                  {plot.slopeRisk && plot.slopeRisk !== 'low' && (
                    <Pill label={`${plot.slopeRisk} slope`} tone="warn" />
                  )}
                </View>

                <View style={styles.tipBox}>
                  <Text style={ts.small}>Intercrop companion</Text>
                  <Text style={ts.body}>{plot.intercrop || spec.intercrop}</Text>
                </View>
              </Card>
            );
          })
        )}

        <Card style={styles.card}>
          <View style={ts.row}>
            <Mountain size={18} color={Colors.primary} />
            <Text style={ts.h3}>
              {lang === 'rw'
                ? 'Kurinda isuri & amashyamba'
                : lang === 'fr'
                  ? 'Santé des arbres & photo'
                  : 'Check tree leaf or bark health'}
            </Text>
          </View>
          <Button
            label={
              lang === 'rw'
                ? 'Suzuma igiti (Ifoto)'
                : lang === 'fr'
                  ? 'Diagnostiquer un arbre'
                  : 'Open Tree Health Photo Check'
            }
            icon={<Camera size={18} color={Colors.textWhite} strokeWidth={2.2} />}
            onPress={() => router.push({ pathname: '/advisor', params: { photo: '1', domain: 'tree' } })}
          />
        </Card>
      </ScrollView>

      <Sheet visible={sheetOpen} title="Add tree / orchard plot" onClose={() => setSheetOpen(false)}>
        <Text style={ts.h3}>Species</Text>
        <ChipRow>
          {SPECIES_LIST.map((sp) => (
            <Chip
              key={sp}
              label={TREE_SPECS[sp].label[lang]}
              selected={species === sp}
              onPress={() => setSpecies(sp)}
            />
          ))}
        </ChipRow>

        <Text style={ts.h3}>Plot type</Text>
        <ChipRow>
          {PLOT_TYPES.map((pt) => (
            <Chip key={pt} label={pt} selected={plotType === pt} onPress={() => setPlotType(pt)} />
          ))}
        </ChipRow>

        <Text style={ts.h3}>Slope erosion risk</Text>
        <ChipRow>
          {SLOPES.map((sl) => (
            <Chip key={sl} label={sl} selected={slopeRisk === sl} onPress={() => setSlopeRisk(sl)} />
          ))}
        </ChipRow>

        <Field
          label="Tree count"
          value={countText}
          onChangeText={setCountText}
          keyboardType="number-pad"
          placeholder="e.g. 12"
        />

        <Field
          label="Planted date (YYYY-MM-DD)"
          value={plantedDate}
          onChangeText={setPlantedDate}
          placeholder="2025-10-01"
        />

        <Button label="Save tree plot" onPress={handleSavePlot} />
      </Sheet>
    </SafeAreaView>
  );
}

const useStyles = makeStyles((Colors) =>
  StyleSheet.create({
    card: { gap: Spacing.md },
    alertCard: { backgroundColor: Colors.warningSoft },
    tipBox: {
      backgroundColor: Colors.mintSoft,
      borderRadius: Radius.md,
      padding: Spacing.md,
      gap: 2,
    },
  })
);
