import { useRouter } from 'expo-router';
import {
  ArrowLeft,
  Check,
  ChevronDown,
  CircleDot,
  Flower2,
  Leaf,
  Plus,
  Ruler,
  Wheat,
  X,
} from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { SelectModal } from '@/components/muhinzi/SelectModal';
import { getCropDisplayName, t } from '@/constants/i18n';
import { useApp } from '@/context/AppContext';
import { AreaUnit, formatRwf } from '@/services/farmDiary';
import { calculateInputs, usePrices } from '@/services/inputCalculator';
import {
  getCellsByLocation,
  getDistrictsByProvince,
  getProvinceLabel,
  getProvinces,
  getSectorsByLocation,
  getVillagesByLocation,
} from '@/services/rwandaLocations';
import { LIVESTOCK_SPECS } from '@/services/livestock';
import { TREE_SPECS } from '@/services/trees';
import {
  CropId,
  FarmMode,
  LivestockProfile,
  LivestockSpecies,
  PresetCropId,
  TreePlot,
  TreeSpecies,
} from '@/types/app';
import { makeStyles, useColors } from '@/context/ThemeContext';

const CROP_ITEMS: { id: PresetCropId; icon: 'wheat' | 'leaf' | 'potato' | 'cassava' }[] = [
  { id: 'maize', icon: 'wheat' },
  { id: 'beans', icon: 'leaf' },
  { id: 'irish_potatoes', icon: 'potato' },
  { id: 'cassava', icon: 'cassava' },
];
const PRESET_IDS = new Set<string>(CROP_ITEMS.map((c) => c.id));

const AREA_UNITS: { id: AreaUnit; label: string }[] = [
  { id: 'are', label: 'are' },
  { id: 'ha', label: 'ha' },
  { id: 'm2', label: 'm²' },
];

const SIZE_PRESETS: { label: string; size: string; unit: AreaUnit }[] = [
  { label: '5 are', size: '5', unit: 'are' },
  { label: '10 are', size: '10', unit: 'are' },
  { label: '25 are', size: '25', unit: 'are' },
  { label: '0.5 ha', size: '0.5', unit: 'ha' },
  { label: '1 ha', size: '1', unit: 'ha' },
];

const SIZE_COPY = {
  en: {
    heading: 'Farm size',
    subtitle: 'Helps AI calculate seeds, fertilizer, planting budget & expected harvest.',
    placeholder: 'e.g. 10',
    estPrefix: 'Est. planting budget for',
  },
  rw: {
    heading: 'Ubuso bw’umurima',
    subtitle: 'Bifasha AI kubara imbuto, ifumbire, amafaranga yo guhinga n’umusaruro.',
    placeholder: 'urugero: 10',
    estPrefix: 'Ikigereranyo cy’amafaranga kuri',
  },
  fr: {
    heading: 'Taille du champ',
    subtitle: 'Aide l’IA à calculer les semences, l’engrais, le budget et la récolte.',
    placeholder: 'ex. 10',
    estPrefix: 'Budget estimé pour',
  },
} as const;

const MODE_ITEMS: { id: FarmMode; label: Record<'en' | 'rw' | 'fr', string> }[] = [
  { id: 'crops', label: { en: 'Crops', rw: 'Imyaka', fr: 'Cultures' } },
  { id: 'livestock', label: { en: 'Livestock (Aborozi)', rw: 'Ubworozi (Aborozi)', fr: 'Élevage' } },
  { id: 'trees', label: { en: 'Trees & Agroforestry', rw: 'Ibiti n’amashyamba', fr: 'Arbres & Agroforesterie' } },
];

const LIVESTOCK_SPECIES_LIST: LivestockSpecies[] = ['cattle', 'goats', 'poultry', 'pigs', 'sheep', 'rabbits'];
const TREE_SPECIES_LIST: TreeSpecies[] = ['avocado', 'mango', 'citrus', 'macadamia', 'tree_tomato', 'grevillea', 'eucalyptus', 'coffee', 'banana'];

export default function FarmSetupScreen() {
  const Colors = useColors();
  const styles = useStyles();
  const router = useRouter();
  const { profile, completeOnboarding } = useApp();
  const dict = t(profile.language);
  const lang = profile.language === 'rw' ? 'rw' : profile.language === 'fr' ? 'fr' : 'en';

  const [province, setProvince] = useState(profile.province || 'North');
  const [district, setDistrict] = useState(profile.district || 'Musanze');
  const [sector, setSector] = useState(profile.sector || 'Muhoza');
  const [cell, setCell] = useState(profile.cell || 'Cyabararika');
  const [village, setVillage] = useState(profile.village || 'Buhuye');
  const [selectedModes, setSelectedModes] = useState<FarmMode[]>(
    profile.modes && profile.modes.length > 0 ? profile.modes : ['crops']
  );
  const [selectedCrops, setSelectedCrops] = useState<CropId[]>(
    profile.crops.length > 0 ? profile.crops : ['maize', 'beans']
  );
  const [livestockProfiles, setLivestockProfiles] = useState<LivestockProfile[]>(
    profile.livestockProfiles ?? []
  );
  const [newSpecies, setNewSpecies] = useState<LivestockSpecies>('cattle');
  const [newHeadcount, setNewHeadcount] = useState('2');
  const [treePlots, setTreePlots] = useState<TreePlot[]>(profile.treePlots ?? []);
  const [newTreeSpecies, setNewTreeSpecies] = useState<TreeSpecies>('avocado');
  const [newTreeCount, setNewTreeCount] = useState('10');
  const [customCropInput, setCustomCropInput] = useState('');
  const [farmSizeText, setFarmSizeText] = useState(
    profile.farmSize && profile.farmSize > 0 ? String(profile.farmSize) : '10'
  );
  const [farmSizeUnit, setFarmSizeUnit] = useState<AreaUnit>(profile.farmSizeUnit || 'are');
  const inputPrices = usePrices();
  const [pickerType, setPickerType] = useState<
    'province' | 'district' | 'sector' | 'cell' | 'village' | null
  >(null);
  const [saving, setSaving] = useState(false);

  const customCrops = useMemo(
    () => selectedCrops.filter((c) => !PRESET_IDS.has(c)),
    [selectedCrops]
  );

  const handleAddCustomCrop = () => {
    const cleaned = customCropInput.trim();
    if (!cleaned) {
      return;
    }
    const normalized = cleaned.toLowerCase().replace(/\s+/g, '_');
    setSelectedCrops((prev) => (prev.includes(normalized) ? prev : [...prev, normalized]));
    setCustomCropInput('');
  };

  const provinces = useMemo(() => getProvinces(), []);
  const districts = useMemo(() => getDistrictsByProvince(province), [province]);
  const sectors = useMemo(
    () => getSectorsByLocation(province, district),
    [province, district]
  );
  const cells = useMemo(
    () => getCellsByLocation(province, district, sector),
    [province, district, sector]
  );
  const villages = useMemo(
    () => getVillagesByLocation(province, district, sector, cell),
    [province, district, sector, cell]
  );

  const handleProvinceChange = (nextProvince: string) => {
    setProvince(nextProvince);
    const nextDistricts = getDistrictsByProvince(nextProvince);
    const firstDistrict = nextDistricts[0] ?? '';
    setDistrict(firstDistrict);
    const nextSectors = firstDistrict ? getSectorsByLocation(nextProvince, firstDistrict) : [];
    const firstSector = nextSectors[0] ?? '';
    setSector(firstSector);
    const nextCells = firstSector
      ? getCellsByLocation(nextProvince, firstDistrict, firstSector)
      : [];
    const firstCell = nextCells[0] ?? '';
    setCell(firstCell);
    const nextVillages = firstCell
      ? getVillagesByLocation(nextProvince, firstDistrict, firstSector, firstCell)
      : [];
    setVillage(nextVillages[0] ?? '');
  };

  const handleDistrictChange = (nextDistrict: string) => {
    setDistrict(nextDistrict);
    const nextSectors = getSectorsByLocation(province, nextDistrict);
    const firstSector = nextSectors[0] ?? '';
    setSector(firstSector);
    const nextCells = firstSector
      ? getCellsByLocation(province, nextDistrict, firstSector)
      : [];
    const firstCell = nextCells[0] ?? '';
    setCell(firstCell);
    const nextVillages = firstCell
      ? getVillagesByLocation(province, nextDistrict, firstSector, firstCell)
      : [];
    setVillage(nextVillages[0] ?? '');
  };

  const handleSectorChange = (nextSector: string) => {
    setSector(nextSector);
    const nextCells = getCellsByLocation(province, district, nextSector);
    const firstCell = nextCells[0] ?? '';
    setCell(firstCell);
    const nextVillages = firstCell
      ? getVillagesByLocation(province, district, nextSector, firstCell)
      : [];
    setVillage(nextVillages[0] ?? '');
  };

  const handleCellChange = (nextCell: string) => {
    setCell(nextCell);
    const nextVillages = getVillagesByLocation(province, district, sector, nextCell);
    setVillage(nextVillages[0] ?? '');
  };

  const toggleMode = (mode: FarmMode) => {
    setSelectedModes((prev) => {
      if (prev.includes(mode)) {
        return prev.length > 1 ? prev.filter((m) => m !== mode) : prev;
      }
      return [...prev, mode];
    });
  };

  const handleAddLivestock = () => {
    const count = Math.max(1, Number(newHeadcount) || 1);
    const defaultPurpose = newSpecies === 'poultry' ? 'eggs' : newSpecies === 'cattle' ? 'dairy' : 'dual';
    const defaultHousing = newSpecies === 'poultry' ? 'coop' : newSpecies === 'rabbits' ? 'hutch' : 'zero-grazing';
    setLivestockProfiles((prev) => [
      ...prev,
      {
        id: `lv-${Date.now()}`,
        species: newSpecies,
        purpose: defaultPurpose,
        headcount: count,
        housing: defaultHousing,
      },
    ]);
  };

  const handleAddTreePlot = () => {
    const count = Math.max(1, Number(newTreeCount) || 1);
    setTreePlots((prev) => [
      ...prev,
      {
        id: `tr-${Date.now()}`,
        species: newTreeSpecies,
        count,
        plantedDate: new Date().toISOString().split('T')[0],
        plotType: 'agroforestry',
        slopeRisk: 'low',
      },
    ]);
  };

  const toggleCrop = (cropId: CropId) => {
    setSelectedCrops((prev) => {
      if (prev.includes(cropId)) {
        return prev.length > 1 ? prev.filter((c) => c !== cropId) : prev;
      }
      return [...prev, cropId];
    });
  };

  const parsedFarmSize = useMemo(() => {
    const n = Number(farmSizeText.replace(',', '.').trim());
    return Number.isFinite(n) && n > 0 ? n : undefined;
  }, [farmSizeText]);

  const primaryBudget = useMemo(() => {
    const first = selectedCrops[0];
    if (!first || !parsedFarmSize) return null;
    const calc = calculateInputs(first, parsedFarmSize, farmSizeUnit, inputPrices);
    return calc ? { crop: first, total: calc.total } : null;
  }, [selectedCrops, parsedFarmSize, farmSizeUnit, inputPrices]);

  const sizeCopy = SIZE_COPY[profile.language] || SIZE_COPY.en;

  const handleSave = async () => {
    setSaving(true);
    try {
      await completeOnboarding({
        province,
        district,
        sector,
        cell,
        village,
        modes: selectedModes,
        crops: selectedCrops,
        livestockProfiles,
        treePlots: selectedModes.includes('trees') ? treePlots : [],
        farmSize: parsedFarmSize,
        farmSizeUnit: parsedFarmSize ? farmSizeUnit : undefined,
      });
      router.replace('/(tabs)');
    } finally {
      setSaving(false);
    }
  };

  const renderCropIcon = (icon: 'wheat' | 'leaf' | 'potato' | 'cassava', active: boolean) => {
    const color = active ? Colors.primary : Colors.textSecondary;
    switch (icon) {
      case 'wheat':
        return <Wheat size={28} color={color} strokeWidth={2} />;
      case 'leaf':
        return <Leaf size={28} color={color} strokeWidth={2} />;
      case 'potato':
        return <CircleDot size={28} color={color} strokeWidth={2} />;
      case 'cassava':
        return <Flower2 size={28} color={color} strokeWidth={2} />;
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView
        contentContainerStyle={styles.container}
        showsVerticalScrollIndicator={false}>
        {/* Top Navigation + Step Pill */}
        <View style={styles.topRow}>
          <Pressable
            onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))}
            style={({ pressed }) => [styles.backBtn, pressed && styles.pressed]}>
            <ArrowLeft size={20} color={Colors.textPrimary} strokeWidth={2.2} />
          </Pressable>

          <View style={styles.stepPill}>
            <Text style={styles.stepPillText}>{dict.stepOf}</Text>
          </View>
        </View>

        {/* Progress Bar */}
        <View style={styles.progressTrack}>
          <View style={styles.progressFill} />
        </View>

        {/* Heading */}
        <Text style={styles.heading}>{dict.whereDoYouFarm}</Text>
        <Text style={styles.subtitle}>{dict.selectSectorSubtitle}</Text>

        {/* Location Card */}
        <View style={styles.locationCard}>
          <View style={styles.fieldGroup}>
            <Text style={styles.fieldLabel}>{dict.province}</Text>
            <Pressable
              style={styles.dropdown}
              onPress={() => setPickerType('province')}>
              <Text style={styles.dropdownText} numberOfLines={1}>
                {getProvinceLabel(province)}
              </Text>
              <ChevronDown size={20} color={Colors.textSecondary} />
            </Pressable>
          </View>

          <View style={styles.fieldGroup}>
            <Text style={styles.fieldLabel}>{dict.district}</Text>
            <Pressable
              style={styles.dropdown}
              onPress={() => setPickerType('district')}>
              <Text style={styles.dropdownText} numberOfLines={1}>
                {district || dict.selectOption}
              </Text>
              <ChevronDown size={20} color={Colors.textSecondary} />
            </Pressable>
          </View>

          <View style={styles.fieldGroup}>
            <Text style={styles.fieldLabel}>{dict.sector}</Text>
            <Pressable
              style={styles.dropdown}
              onPress={() => setPickerType('sector')}>
              <Text style={styles.dropdownText} numberOfLines={1}>
                {sector || dict.selectOption}
              </Text>
              <ChevronDown size={20} color={Colors.textSecondary} />
            </Pressable>
          </View>

          <View style={styles.fieldRow}>
            <View style={[styles.fieldGroup, styles.halfField]}>
              <Text style={styles.fieldLabel}>{dict.cell}</Text>
              <Pressable
                style={styles.dropdown}
                onPress={() => setPickerType('cell')}>
                <Text style={styles.dropdownText} numberOfLines={1}>
                  {cell || dict.selectOption}
                </Text>
                <ChevronDown size={18} color={Colors.textSecondary} />
              </Pressable>
            </View>

            <View style={[styles.fieldGroup, styles.halfField]}>
              <Text style={styles.fieldLabel}>{dict.village}</Text>
              <Pressable
                style={styles.dropdown}
                onPress={() => setPickerType('village')}>
                <Text style={styles.dropdownText} numberOfLines={1}>
                  {village || dict.selectOption}
                </Text>
                <ChevronDown size={18} color={Colors.textSecondary} />
              </Pressable>
            </View>
          </View>
        </View>

        {/* Farm Modes (Crops / Livestock / Trees) */}
        <Text style={styles.cropHeading}>
          {lang === 'rw'
            ? 'Hitamo ubwoko bw’ubuhinzi / ubworozi'
            : lang === 'fr'
              ? 'Que pratiquez-vous ?'
              : 'What do you farm?'}
        </Text>
        <View style={styles.modeRow}>
          {MODE_ITEMS.map((m) => {
            const active = selectedModes.includes(m.id);
            return (
              <Pressable
                key={m.id}
                onPress={() => toggleMode(m.id)}
                style={[styles.presetChip, active && styles.presetChipActive]}>
                <Text style={[styles.presetChipText, active && styles.presetChipTextActive]}>
                  {m.label[lang]}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {selectedModes.includes('livestock') && (
          <View style={styles.customCropCard}>
            <Text style={styles.customCropLabel}>
              {lang === 'rw'
                ? 'Amatungo yawe (Aborozi)'
                : lang === 'fr'
                  ? 'Votre troupeau / élevage'
                  : 'Your livestock herd / flock'}
            </Text>
            <View style={styles.modeRow}>
              {LIVESTOCK_SPECIES_LIST.map((sp) => (
                <Pressable
                  key={sp}
                  onPress={() => setNewSpecies(sp)}
                  style={[styles.presetChip, newSpecies === sp && styles.presetChipActive]}>
                  <Text
                    style={[
                      styles.presetChipText,
                      newSpecies === sp && styles.presetChipTextActive,
                    ]}>
                    {LIVESTOCK_SPECS[sp].label[lang]}
                  </Text>
                </Pressable>
              ))}
            </View>
            <View style={styles.customInputRow}>
              <TextInput
                value={newHeadcount}
                onChangeText={setNewHeadcount}
                keyboardType="number-pad"
                placeholder={lang === 'rw' ? 'Umubare' : lang === 'fr' ? 'Nombre' : 'Headcount'}
                placeholderTextColor={Colors.textMuted}
                style={styles.customInput}
              />
              <Pressable style={styles.addCropBtn} onPress={handleAddLivestock}>
                <Plus size={16} color={Colors.textWhite} strokeWidth={2.6} />
                <Text style={styles.addCropBtnText}>{dict.addCropBtn}</Text>
              </Pressable>
            </View>
            {livestockProfiles.length > 0 && (
              <View style={styles.customChipsRow}>
                {livestockProfiles.filter(lp => !lp.archivedAt).map((lp) => (
                  <View key={lp.id} style={styles.customChip}>
                    <Text style={styles.customChipText}>
                      {LIVESTOCK_SPECS[lp.species].label[lang]} · {lp.headcount}
                    </Text>
                    {!profile.livestockLedger?.animals.some(a => a.groupId === lp.id) &&
                      !profile.livestockLedger?.events.some(e => e.groupId === lp.id) && <Pressable
                      onPress={() =>
                        setLivestockProfiles((prev) => prev.filter((x) => x.id !== lp.id))
                      }
                      hitSlop={8}>
                      <X size={14} color={Colors.primaryDark} strokeWidth={2.6} />
                    </Pressable>}
                  </View>
                ))}
              </View>
            )}
          </View>
        )}

        {selectedModes.includes('trees') && (
          <View style={styles.customCropCard}>
            <Text style={styles.customCropLabel}>
              {lang === 'rw'
                ? 'Ibiti n’amashyamba yawe'
                : lang === 'fr'
                  ? 'Vos arbres et parcelles agroforestières'
                  : 'Your trees & orchard plots'}
            </Text>
            <View style={styles.modeRow}>
              {TREE_SPECIES_LIST.map((sp) => (
                <Pressable
                  key={sp}
                  onPress={() => setNewTreeSpecies(sp)}
                  style={[styles.presetChip, newTreeSpecies === sp && styles.presetChipActive]}>
                  <Text
                    style={[
                      styles.presetChipText,
                      newTreeSpecies === sp && styles.presetChipTextActive,
                    ]}>
                    {TREE_SPECS[sp].label[lang]}
                  </Text>
                </Pressable>
              ))}
            </View>
            <View style={styles.customInputRow}>
              <TextInput
                value={newTreeCount}
                onChangeText={setNewTreeCount}
                keyboardType="number-pad"
                placeholder={lang === 'rw' ? 'Umubare w’ibiti' : lang === 'fr' ? 'Nombre' : 'Tree count'}
                placeholderTextColor={Colors.textMuted}
                style={styles.customInput}
              />
              <Pressable style={styles.addCropBtn} onPress={handleAddTreePlot}>
                <Plus size={16} color={Colors.textWhite} strokeWidth={2.6} />
                <Text style={styles.addCropBtnText}>{dict.addCropBtn}</Text>
              </Pressable>
            </View>
            {treePlots.length > 0 && (
              <View style={styles.customChipsRow}>
                {treePlots.map((tp) => (
                  <View key={tp.id} style={styles.customChip}>
                    <Text style={styles.customChipText}>
                      {TREE_SPECS[tp.species].label[lang]} · {tp.count}
                    </Text>
                    <Pressable
                      onPress={() => setTreePlots((prev) => prev.filter((x) => x.id !== tp.id))}
                      hitSlop={8}>
                      <X size={14} color={Colors.primaryDark} strokeWidth={2.6} />
                    </Pressable>
                  </View>
                ))}
              </View>
            )}
          </View>
        )}

        {/* Crop Multi-Select Grid */}
        <Text style={[styles.cropHeading, { marginTop: 18 }]}>{dict.whatDoYouGrow}</Text>
        <View style={styles.cropGrid}>
          {CROP_ITEMS.map((item) => {
            const active = selectedCrops.includes(item.id);
            return (
              <Pressable
                key={item.id}
                onPress={() => toggleCrop(item.id)}
                style={({ pressed }) => [
                  styles.cropCard,
                  active && styles.cropCardActive,
                  pressed && styles.pressed,
                ]}>
                {active && (
                  <View style={styles.cropCheck}>
                    <Check size={12} color={Colors.textWhite} strokeWidth={3} />
                  </View>
                )}
                {renderCropIcon(item.icon, active)}
                <Text style={[styles.cropName, active && styles.cropNameActive]}>
                  {dict.crops[item.id]}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {/* Custom Crop Input (any crop can be typed & analyzed by AI) */}
        <View style={styles.customCropCard}>
          <Text style={styles.customCropLabel}>{dict.addOtherCrop}</Text>
          <View style={styles.customInputRow}>
            <TextInput
              value={customCropInput}
              onChangeText={setCustomCropInput}
              placeholder={dict.otherCropPlaceholder}
              placeholderTextColor={Colors.textMuted}
              style={styles.customInput}
              returnKeyType="done"
              onSubmitEditing={handleAddCustomCrop}
            />
            <Pressable
              style={({ pressed }) => [styles.addCropBtn, pressed && styles.pressed]}
              onPress={handleAddCustomCrop}>
              <Plus size={16} color={Colors.textWhite} strokeWidth={2.6} />
              <Text style={styles.addCropBtnText}>{dict.addCropBtn}</Text>
            </Pressable>
          </View>

          {customCrops.length > 0 && (
            <View style={styles.customChipsRow}>
              {customCrops.map((cropId) => (
                <View key={cropId} style={styles.customChip}>
                  <Text style={styles.customChipText}>
                    {getCropDisplayName(cropId, profile.language)}
                  </Text>
                  <Pressable onPress={() => toggleCrop(cropId)} hitSlop={8}>
                    <X size={14} color={Colors.primaryDark} strokeWidth={2.6} />
                  </Pressable>
                </View>
              ))}
            </View>
          )}
        </View>

        {/* Farm Size Card (powers AI task planning, input budget & market profit estimates) */}
        <View style={styles.sizeCard}>
          <View style={styles.sizeHeader}>
            <View style={styles.sizeIconBox}>
              <Ruler size={18} color={Colors.primary} strokeWidth={2.3} />
            </View>
            <View style={styles.sizeHeaderText}>
              <Text style={styles.customCropLabel}>{sizeCopy.heading}</Text>
              <Text style={styles.sizeSub}>{sizeCopy.subtitle}</Text>
            </View>
          </View>

          <View style={styles.sizeInputRow}>
            <TextInput
              value={farmSizeText}
              onChangeText={setFarmSizeText}
              placeholder={sizeCopy.placeholder}
              placeholderTextColor={Colors.textMuted}
              keyboardType="decimal-pad"
              style={[styles.customInput, styles.sizeInput]}
            />
            <View style={styles.unitGroup}>
              {AREA_UNITS.map((u) => {
                const active = farmSizeUnit === u.id;
                return (
                  <Pressable
                    key={u.id}
                    onPress={() => setFarmSizeUnit(u.id)}
                    style={[styles.unitBtn, active && styles.unitBtnActive]}>
                    <Text style={[styles.unitBtnText, active && styles.unitBtnTextActive]}>
                      {u.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          <View style={styles.presetRow}>
            {SIZE_PRESETS.map((p) => {
              const active = farmSizeText === p.size && farmSizeUnit === p.unit;
              return (
                <Pressable
                  key={p.label}
                  onPress={() => {
                    setFarmSizeText(p.size);
                    setFarmSizeUnit(p.unit);
                  }}
                  style={[styles.presetChip, active && styles.presetChipActive]}>
                  <Text style={[styles.presetChipText, active && styles.presetChipTextActive]}>
                    {p.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          {primaryBudget && (
            <View style={styles.budgetHint}>
              <Text style={styles.budgetHintText}>
                {sizeCopy.estPrefix} {getCropDisplayName(primaryBudget.crop, profile.language)}:{' '}
                <Text style={styles.budgetHintAmount}>{formatRwf(primaryBudget.total)}</Text>
              </Text>
            </View>
          )}
        </View>
      </ScrollView>

      {/* Bottom CTA */}
      <View style={styles.footer}>
        <Pressable
          style={({ pressed }) => [styles.saveBtn, pressed && styles.pressed]}
          onPress={handleSave}
          disabled={saving}>
          {saving ? (
            <ActivityIndicator color={Colors.textWhite} />
          ) : (
            <Text style={styles.saveBtnText}>{dict.saveAndViewForecast}</Text>
          )}
        </Pressable>
      </View>

      {/* Cascading Location Pickers powered by `rwanda` */}
      <SelectModal
        visible={pickerType === 'province'}
        title={dict.province}
        searchPlaceholder={dict.searchPlace}
        options={provinces}
        selectedValue={province}
        onSelect={handleProvinceChange}
        onClose={() => setPickerType(null)}
      />
      <SelectModal
        visible={pickerType === 'district'}
        title={dict.district}
        searchPlaceholder={dict.searchPlace}
        options={districts.map((d) => ({ value: d, label: d }))}
        selectedValue={district}
        onSelect={handleDistrictChange}
        onClose={() => setPickerType(null)}
      />
      <SelectModal
        visible={pickerType === 'sector'}
        title={dict.sector}
        searchPlaceholder={dict.searchPlace}
        options={sectors.map((s) => ({ value: s, label: s }))}
        selectedValue={sector}
        onSelect={handleSectorChange}
        onClose={() => setPickerType(null)}
      />
      <SelectModal
        visible={pickerType === 'cell'}
        title={dict.cell}
        searchPlaceholder={dict.searchPlace}
        options={cells.map((c) => ({ value: c, label: c }))}
        selectedValue={cell}
        onSelect={handleCellChange}
        onClose={() => setPickerType(null)}
      />
      <SelectModal
        visible={pickerType === 'village'}
        title={dict.village}
        searchPlaceholder={dict.searchPlace}
        options={villages.map((v) => ({ value: v, label: v }))}
        selectedValue={village}
        onSelect={setVillage}
        onClose={() => setPickerType(null)}
      />
    </SafeAreaView>
  );
}

const useStyles = makeStyles((Colors) =>
  StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  container: {
    paddingHorizontal: 18,
    paddingTop: 10,
    paddingBottom: 24,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  backBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: Colors.card,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepPill: {
    backgroundColor: Colors.mint,
    borderRadius: 18,
    paddingHorizontal: 14,
    paddingVertical: 7,
  },
  stepPillText: {
    color: Colors.primaryDark,
    fontSize: 13,
    fontWeight: '700',
  },
  progressTrack: {
    height: 6,
    borderRadius: 3,
    backgroundColor: Colors.divider,
    marginBottom: 20,
    overflow: 'hidden',
  },
  progressFill: {
    width: '50%',
    height: '100%',
    borderRadius: 3,
    backgroundColor: Colors.primary,
  },
  heading: {
    fontSize: 28,
    fontWeight: '800',
    color: Colors.textPrimary,
    letterSpacing: -0.4,
  },
  subtitle: {
    fontSize: 15,
    color: Colors.textSecondary,
    marginTop: 6,
    marginBottom: 18,
    lineHeight: 21,
  },
  locationCard: {
    backgroundColor: Colors.card,
    borderRadius: 20,
    padding: 16,
    borderWidth: 1,
    borderColor: Colors.border,
    gap: 14,
    marginBottom: 22,
  },
  fieldGroup: {
    gap: 6,
  },
  fieldRow: {
    flexDirection: 'row',
    gap: 10,
  },
  halfField: {
    flex: 1,
  },
  fieldLabel: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.textPrimary,
  },
  dropdown: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1.2,
    borderColor: Colors.textSecondary,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 14,
    backgroundColor: Colors.card,
  },
  dropdownText: {
    flex: 1,
    fontSize: 16,
    color: Colors.textPrimary,
    marginRight: 8,
  },
  cropHeading: {
    fontSize: 19,
    fontWeight: '800',
    color: Colors.textPrimary,
    marginBottom: 12,
  },
  modeRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 8,
  },
  cropGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: 12,
  },
  cropCard: {
    width: '48%',
    backgroundColor: Colors.card,
    borderRadius: 18,
    paddingVertical: 22,
    paddingHorizontal: 12,
    borderWidth: 1.5,
    borderColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  cropCardActive: {
    borderColor: Colors.primary,
    borderWidth: 2,
    backgroundColor: Colors.surfaceSelected,
  },
  cropCheck: {
    position: 'absolute',
    top: 10,
    right: 10,
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cropName: {
    fontSize: 16,
    fontWeight: '700',
    color: Colors.textPrimary,
    textAlign: 'center',
  },
  cropNameActive: {
    color: Colors.primaryDark,
  },
  customCropCard: {
    marginTop: 14,
    backgroundColor: Colors.card,
    borderRadius: 18,
    padding: 14,
    borderWidth: 1,
    borderColor: Colors.border,
    gap: 10,
  },
  customCropLabel: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.textPrimary,
  },
  customInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  customInput: {
    flex: 1,
    borderWidth: 1.2,
    borderColor: Colors.borderStrong,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 11,
    fontSize: 14,
    color: Colors.textPrimary,
    backgroundColor: Colors.background,
  },
  addCropBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: Colors.primary,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  addCropBtnText: {
    color: Colors.textWhite,
    fontSize: 14,
    fontWeight: '700',
  },
  customChipsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  customChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: Colors.mint,
    borderWidth: 1,
    borderColor: Colors.primary,
    borderRadius: 20,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  customChipText: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.primaryDark,
  },
  sizeCard: {
    marginTop: 14,
    backgroundColor: Colors.card,
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    borderColor: Colors.border,
    gap: 12,
  },
  sizeHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  sizeIconBox: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: Colors.mintSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sizeHeaderText: {
    flex: 1,
  },
  sizeSub: {
    fontSize: 12,
    color: Colors.textSecondary,
    marginTop: 2,
    lineHeight: 16,
  },
  sizeInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  sizeInput: {
    flex: 1,
  },
  unitGroup: {
    flexDirection: 'row',
    backgroundColor: Colors.cardSubtle,
    borderRadius: 12,
    padding: 3,
    gap: 2,
  },
  unitBtn: {
    paddingHorizontal: 11,
    paddingVertical: 9,
    borderRadius: 9,
  },
  unitBtnActive: {
    backgroundColor: Colors.primary,
  },
  unitBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.textSecondary,
  },
  unitBtnTextActive: {
    color: Colors.textWhite,
  },
  presetRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  presetChip: {
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 14,
    backgroundColor: Colors.cardSubtle,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  presetChipActive: {
    backgroundColor: Colors.mintSoft,
    borderColor: Colors.primary,
  },
  presetChipText: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.textSecondary,
  },
  presetChipTextActive: {
    color: Colors.primaryDark,
  },
  budgetHint: {
    backgroundColor: Colors.mintSoft,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 9,
  },
  budgetHintText: {
    fontSize: 12,
    color: Colors.primaryDark,
    fontWeight: '600',
  },
  budgetHintAmount: {
    fontWeight: '800',
    color: Colors.primary,
  },
  footer: {
    paddingHorizontal: 18,
    paddingBottom: 18,
    paddingTop: 10,
    backgroundColor: Colors.background,
  },
  saveBtn: {
    backgroundColor: Colors.primary,
    borderRadius: 16,
    paddingVertical: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveBtnText: {
    color: Colors.textWhite,
    fontSize: 17,
    fontWeight: '700',
  },
  pressed: {
    opacity: 0.85,
  },
})
);
