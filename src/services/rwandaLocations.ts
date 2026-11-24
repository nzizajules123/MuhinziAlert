import { Cells, Districts, Provinces, Sectors, Villages } from 'rwanda';

export interface ProvinceOption {
  value: string;
  label: string;
}

const PROVINCE_DISPLAY_NAMES: Record<string, string> = {
  North: 'Northern Province (Amajyaruguru)',
  South: 'Southern Province (Amajyepfo)',
  East: 'Eastern Province (Iburasirazuba)',
  West: 'Western Province (Iburengerazuba)',
  Kigali: 'Kigali City (Umujyi wa Kigali)',
};

export function getProvinces(): ProvinceOption[] {
  const list = Provinces() as string[];
  return list.map((p) => ({
    value: p,
    label: PROVINCE_DISPLAY_NAMES[p] ?? p,
  }));
}

export function getProvinceLabel(provinceValue: string): string {
  return PROVINCE_DISPLAY_NAMES[provinceValue] ?? provinceValue;
}

export function getDistrictsByProvince(province: string): string[] {
  try {
    const result = Districts({ provinces: province });
    return Array.isArray(result) ? result : [];
  } catch {
    return [];
  }
}

export function getSectorsByLocation(province: string, district: string): string[] {
  try {
    const raw = Sectors({ province, district });
    if (!Array.isArray(raw)) {
      return [];
    }
    // Filter to sectors strictly belonging to this district using Cells() check
    const unique = Array.from(new Set(raw));
    const exact = unique.filter((sector) => {
      try {
        const cells = Cells({ province, district, sector });
        return Array.isArray(cells) && cells.length > 0;
      } catch {
        return false;
      }
    });
    return (exact.length > 0 ? exact : unique).sort();
  } catch {
    return [];
  }
}

export function getCellsByLocation(
  province: string,
  district: string,
  sector: string
): string[] {
  try {
    const result = Cells({ province, district, sector });
    return Array.isArray(result) ? [...result].sort() : [];
  } catch {
    return [];
  }
}

export function getVillagesByLocation(
  province: string,
  district: string,
  sector: string,
  cell: string
): string[] {
  try {
    const result = Villages({ province, district, sector, cell });
    return Array.isArray(result) ? [...result].sort() : [];
  } catch {
    return [];
  }
}

// Accurate GPS centroids for all 30 Rwanda districts (for Open-Meteo live weather)
const DISTRICT_COORDS: Record<string, { lat: number; lon: number }> = {
  // Northern Province
  Burera: { lat: -1.491, lon: 29.878 },
  Gakenke: { lat: -1.692, lon: 29.789 },
  Gicumbi: { lat: -1.576, lon: 30.067 },
  Musanze: { lat: -1.499, lon: 29.634 },
  Rulindo: { lat: -1.734, lon: 29.998 },
  // Kigali
  Gasabo: { lat: -1.894, lon: 30.129 },
  Kicukiro: { lat: -1.987, lon: 30.103 },
  Nyarugenge: { lat: -1.954, lon: 30.060 },
  // Southern Province
  Gisagara: { lat: -2.616, lon: 29.845 },
  Huye: { lat: -2.596, lon: 29.739 },
  Kamonyi: { lat: -2.011, lon: 29.903 },
  Muhanga: { lat: -2.084, lon: 29.756 },
  Nyamagabe: { lat: -2.473, lon: 29.556 },
  Nyanza: { lat: -2.351, lon: 29.750 },
  Nyaruguru: { lat: -2.710, lon: 29.512 },
  Ruhango: { lat: -2.230, lon: 29.780 },
  // Eastern Province
  Bugesera: { lat: -2.208, lon: 30.148 },
  Gatsibo: { lat: -1.588, lon: 30.415 },
  Kayonza: { lat: -1.891, lon: 30.517 },
  Kirehe: { lat: -2.270, lon: 30.654 },
  Ngoma: { lat: -2.185, lon: 30.489 },
  Nyagatare: { lat: -1.292, lon: 30.327 },
  Rwamagana: { lat: -1.948, lon: 30.434 },
  // Western Province
  Karongi: { lat: -2.074, lon: 29.348 },
  Ngororero: { lat: -1.868, lon: 29.546 },
  Nyabihu: { lat: -1.653, lon: 29.506 },
  Nyamasheke: { lat: -2.356, lon: 29.115 },
  Rubavu: { lat: -1.676, lon: 29.260 },
  Rusizi: { lat: -2.484, lon: 28.907 },
  Rutsiro: { lat: -1.941, lon: 29.325 },
};

export function getDistrictCoordinates(district: string): { lat: number; lon: number } {
  return DISTRICT_COORDS[district] ?? { lat: -1.499, lon: 29.634 }; // Default: Musanze
}
