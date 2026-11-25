import { useRouter } from 'expo-router';
import {
  ArrowLeft,
  Check,
  ChevronDown,
  CircleDot,
  Flower2,
  Leaf,
  Plus,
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
import {
  getCellsByLocation,
  getDistrictsByProvince,
  getProvinceLabel,
  getProvinces,
  getSectorsByLocation,
  getVillagesByLocation,
} from '@/services/rwandaLocations';
import { CropId, PresetCropId } from '@/types/app';
import { makeStyles, useColors } from '@/context/ThemeContext';

const CROP_ITEMS: { id: PresetCropId; icon: 'wheat' | 'leaf' | 'potato' | 'cassava' }[] = [
  { id: 'maize', icon: 'wheat' },
  { id: 'beans', icon: 'leaf' },
  { id: 'irish_potatoes', icon: 'potato' },
  { id: 'cassava', icon: 'cassava' },
];
const PRESET_IDS = new Set<string>(CROP_ITEMS.map((c) => c.id));

export default function FarmSetupScreen() {
  const Colors = useColors();
  const styles = useStyles();
  const router = useRouter();
  const { profile, completeOnboarding } = useApp();
  const dict = t(profile.language);

  const [province, setProvince] = useState(profile.province || 'North');
  const [district, setDistrict] = useState(profile.district || 'Musanze');
  const [sector, setSector] = useState(profile.sector || 'Muhoza');
  const [cell, setCell] = useState(profile.cell || 'Cyabararika');
  const [village, setVillage] = useState(profile.village || 'Buhuye');
  const [selectedCrops, setSelectedCrops] = useState<CropId[]>(
    profile.crops.length > 0 ? profile.crops : ['maize', 'beans']
  );
  const [customCropInput, setCustomCropInput] = useState('');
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

  const toggleCrop = (cropId: CropId) => {
    setSelectedCrops((prev) => {
      if (prev.includes(cropId)) {
        return prev.length > 1 ? prev.filter((c) => c !== cropId) : prev;
      }
      return [...prev, cropId];
    });
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      await completeOnboarding({
        province,
        district,
        sector,
        cell,
        village,
        crops: selectedCrops,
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

        {/* Crop Multi-Select Grid */}
        <Text style={styles.cropHeading}>{dict.whatDoYouGrow}</Text>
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
