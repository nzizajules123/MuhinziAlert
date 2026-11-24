import { LanguageCode, WeatherData } from '@/types/app';

export interface ClimateZoneProfile {
  id: 'virunga' | 'congo_nile' | 'central_plateau' | 'eastern_savanna' | 'kivu_imbo';
  name: Record<LanguageCode, string>;
  altitude: string;
  soilType: Record<LanguageCode, string>;
  climateSummary: Record<LanguageCode, string>;
  idealCrops: string[];
}

export interface FarmClimateTelemetry {
  zone: ClimateZoneProfile;
  seasonName: string;
  cumulativeRainMm: number;
  soilMoistureLabel: string;
  soilMoistureTone: 'good' | 'warn' | 'danger';
  diseaseRiskLabel: string;
  diseaseRiskTone: 'good' | 'warn' | 'danger';
  plantingScore: number;
  plantingVerdict: string;
}

const ZONES: Record<ClimateZoneProfile['id'], ClimateZoneProfile> = {
  virunga: {
    id: 'virunga',
    name: {
      en: 'Virunga Volcanic Highlands',
      rw: 'Imisozi y’Ibirunga',
      fr: 'Hauts Plateaux Volcaniques',
    },
    altitude: '1,800 – 2,500m',
    soilType: {
      en: 'Rich volcanic loam',
      rw: 'Ubutaka bw’ibirunga burumbuka',
      fr: 'Limon volcanique fertile',
    },
    climateSummary: {
      en: 'Cool highland climate with frequent gentle rains; ideal for Irish potatoes, climbing beans & maize.',
      rw: 'Ikirere gikonje n’imvura nyinshi yoroheje; bibereye ibirayi, ibishyimbo bishisha n’ibigori.',
      fr: 'Climat frais d’altitude avec pluies fréquentes ; idéal pour pommes de terre, haricots et maïs.',
    },
    idealCrops: ['Irish Potatoes', 'Climbing Beans', 'Maize', 'Pyrethrum', 'Cabbage'],
  },
  congo_nile: {
    id: 'congo_nile',
    name: {
      en: 'Congo-Nile Crest Highlands',
      rw: 'Isunzu rya Kongo-Nili',
      fr: 'Crête Congo-Nil',
    },
    altitude: '1,900 – 2,400m',
    soilType: {
      en: 'Highland acidic clay-loam (terraced)',
      rw: 'Ubutaka bw’imisozi miremire (amaterasi)',
      fr: 'Sol argilo-limoneux acide en terrasses',
    },
    climateSummary: {
      en: 'Cool, humid slopes with high runoff risk; prioritize erosion trenches, lime/compost & blight monitoring.',
      rw: 'Imisozi ikonje kandi itose; siba imiringoti irwanya isuri kandi urinde mubabaro.',
      fr: 'Pentes fraîches et humides ; priorisez le drainage anti-érosion et le compost.',
    },
    idealCrops: ['Tea', 'Irish Potatoes', 'Wheat', 'Climbing Beans', 'Peas'],
  },
  central_plateau: {
    id: 'central_plateau',
    name: {
      en: 'Central Plateau Sub-Humid',
      rw: 'Ubutumburuke bwo Hagati',
      fr: 'Plateau Central Sub-Humide',
    },
    altitude: '1,400 – 1,800m',
    soilType: {
      en: 'Moderately fertile sandy-clay loam',
      rw: 'Ubutaka buvanze bw’ibumba n’umucanga',
      fr: 'Sol sablo-argileux fertile',
    },
    climateSummary: {
      en: 'Balanced warm days and cool nights; well suited for intercropping beans, maize, coffee & bananas.',
      rw: 'Ubushyuhe buri mu rugero; bibereye kuvanga ibishyimbo, ibigori, ikawa n’ibitoki.',
      fr: 'Températures équilibrées ; idéal pour associer haricots, maïs, café et bananes.',
    },
    idealCrops: ['Beans', 'Maize', 'Coffee', 'Bananas', 'Cassava', 'Sweet Potatoes'],
  },
  eastern_savanna: {
    id: 'eastern_savanna',
    name: {
      en: 'Eastern Savanna Lowlands',
      rw: 'Imirambi y’Iburasirazuba',
      fr: 'Savanes Basses de l’Est',
    },
    altitude: '1,200 – 1,500m',
    soilType: {
      en: 'Warm sandy-loam savanna soil',
      rw: 'Ubutaka bw’imirambi bushyuha',
      fr: 'Sol sablo-limoneux chaud',
    },
    climateSummary: {
      en: 'Warmer & drier lowland belt; mulching, rainwater harvesting and drought-tolerant varieties boost yields.',
      rw: 'Harashyuha kandi imvura iba nke; gukoresha isaso no gufata amazi y’imvura bitanga umusaruro mwiza.',
      fr: 'Zone plus chaude et sèche ; le paillage et les variétés résistantes à la sécheresse sont clés.',
    },
    idealCrops: ['Maize', 'Sorghum', 'Cassava', 'Bananas', 'Rice', 'Groundnuts'],
  },
  kivu_imbo: {
    id: 'kivu_imbo',
    name: {
      en: 'Lake Kivu & Imbo Belt',
      rw: 'Inkengero za Kivu n’Ikibaya cya Imbo',
      fr: 'Bassin du Lac Kivu & Imbo',
    },
    altitude: '1,000 – 1,600m',
    soilType: {
      en: 'Deep alluvial & lakeside volcanic loam',
      rw: 'Ubutaka bw’inkengero za Kivu burumbuka',
      fr: 'Sol alluvial profond du lac Kivu',
    },
    climateSummary: {
      en: 'Warm, humid lakeside microclimate; prime zone for specialty coffee, rice, bananas, tomatoes & beans.',
      rw: 'Ikirere gishyushye kandi gitose hafi ya Kivu; bibereye ikawa, umuceri, inyanya n’ibishyimbo.',
      fr: 'Microclimat chaud et humide ; zone idéale pour café, riz, tomates, bananes et haricots.',
    },
    idealCrops: ['Coffee', 'Rice', 'Bananas', 'Tomatoes', 'Beans', 'Cassava'],
  },
};

const DISTRICT_TO_ZONE: Record<string, ClimateZoneProfile['id']> = {
  // Virunga
  Musanze: 'virunga',
  Burera: 'virunga',
  Nyabihu: 'virunga',
  Rubavu: 'virunga',
  // Congo-Nile
  Gakenke: 'congo_nile',
  Gicumbi: 'congo_nile',
  Rulindo: 'congo_nile',
  Nyamagabe: 'congo_nile',
  Nyaruguru: 'congo_nile',
  Rutsiro: 'congo_nile',
  Ngororero: 'congo_nile',
  // Eastern Savanna
  Nyagatare: 'eastern_savanna',
  Gatsibo: 'eastern_savanna',
  Kayonza: 'eastern_savanna',
  Rwamagana: 'eastern_savanna',
  Bugesera: 'eastern_savanna',
  Ngoma: 'eastern_savanna',
  Kirehe: 'eastern_savanna',
  // Lake Kivu & Imbo
  Karongi: 'kivu_imbo',
  Nyamasheke: 'kivu_imbo',
  Rusizi: 'kivu_imbo',
  // Central Plateau (default)
  Gasabo: 'central_plateau',
  Kicukiro: 'central_plateau',
  Nyarugenge: 'central_plateau',
  Muhanga: 'central_plateau',
  Kamonyi: 'central_plateau',
  Ruhango: 'central_plateau',
  Nyanza: 'central_plateau',
  Huye: 'central_plateau',
  Gisagara: 'central_plateau',
};

export function getRwandaSeason(lang: LanguageCode): string {
  const month = new Date().getMonth() + 1; // 1..12
  if (month >= 9 || month <= 1) {
    return lang === 'rw'
      ? 'Igihembwe A (Umuhindo)'
      : lang === 'fr'
        ? 'Saison A (Pluies)'
        : 'Season A (Main Rains)';
  }
  if (month >= 2 && month <= 6) {
    return lang === 'rw'
      ? 'Igihembwe B (Itumba)'
      : lang === 'fr'
        ? 'Saison B (Grandes Pluies)'
        : 'Season B (Long Rains)';
  }
  return lang === 'rw'
    ? 'Icyi (Igihembwe C)'
    : lang === 'fr'
      ? 'Saison Sèche (C)'
      : 'Dry Season (Season C)';
}

export function getClimateZoneForDistrict(district: string): ClimateZoneProfile {
  const zoneId = DISTRICT_TO_ZONE[district] ?? 'central_plateau';
  return ZONES[zoneId];
}

export function computeFarmTelemetry(
  district: string,
  weather: WeatherData,
  lang: LanguageCode
): FarmClimateTelemetry {
  const zone = getClimateZoneForDistrict(district);
  const seasonName = getRwandaSeason(lang);
  const cumulativeRainMm = weather.forecast.reduce((sum, d) => sum + d.rainMm, 0);

  // Soil moisture estimate from 7-day rain accumulation
  let soilMoistureLabel = lang === 'rw' ? 'Buringaniye' : lang === 'fr' ? 'Optimal' : 'Optimal';
  let soilMoistureTone: 'good' | 'warn' | 'danger' = 'good';
  if (cumulativeRainMm >= 95) {
    soilMoistureLabel = lang === 'rw' ? 'Amazi Menshi' : lang === 'fr' ? 'Saturé' : 'Very Wet';
    soilMoistureTone = 'warn';
  } else if (cumulativeRainMm < 15) {
    soilMoistureLabel = lang === 'rw' ? 'Byumye' : lang === 'fr' ? 'Sec' : 'Dry';
    soilMoistureTone = 'warn';
  }

  // Fungal / pest risk from humidity/rain + cool-mild temperature
  let diseaseRiskLabel = lang === 'rw' ? 'Buke' : lang === 'fr' ? 'Faible' : 'Low';
  let diseaseRiskTone: 'good' | 'warn' | 'danger' = 'good';
  if (weather.rainChance >= 70 && weather.temperature >= 15 && weather.temperature <= 24) {
    diseaseRiskLabel = lang === 'rw' ? 'Buringaniye' : lang === 'fr' ? 'Modéré' : 'Moderate';
    diseaseRiskTone = 'warn';
  }
  if (cumulativeRainMm >= 110) {
    diseaseRiskLabel = lang === 'rw' ? 'Bwinshi (Blight)' : lang === 'fr' ? 'Élevé (Mildiou)' : 'High (Blight)';
    diseaseRiskTone = 'danger';
  }

  // Planting readiness score (0..100)
  let score = 84;
  if (cumulativeRainMm < 15) score -= 24;
  if (cumulativeRainMm > 110) score -= 18;
  if (weather.rainMm >= 30) score -= 14;
  if (weather.steadyRainDays >= 3 && weather.steadyRainDays <= 5) score += 8;
  score = Math.max(35, Math.min(96, score));

  const plantingVerdict =
    score >= 75
      ? lang === 'rw'
        ? 'Igihe Cyiza'
        : lang === 'fr'
          ? 'Favorable'
          : 'Ideal Window'
      : score >= 55
        ? lang === 'rw'
          ? 'Witonde'
          : lang === 'fr'
            ? 'Prudence'
            : 'Use Caution'
        : lang === 'rw'
          ? 'Tegereza'
          : lang === 'fr'
            ? 'Attendre'
            : 'Wait';

  return {
    zone,
    seasonName,
    cumulativeRainMm,
    soilMoistureLabel,
    soilMoistureTone,
    diseaseRiskLabel,
    diseaseRiskTone,
    plantingScore: score,
    plantingVerdict,
  };
}
