import type {
  AlertItem,
  FarmTask,
  LanguageCode,
  LivestockProfile,
  LivestockSpecies,
  TreePlot,
  TreeSpecies,
  WeatherData,
} from './types'

const L = (lang: LanguageCode, en: string, rw: string, fr: string) =>
  lang === 'rw' ? rw : lang === 'fr' ? fr : en

export interface SpeciesSpec {
  id: LivestockSpecies
  label: Record<LanguageCode, string>
  fodderKgPerHead: number
  concentrateKgPerHead: number
  waterLitersPerHead: number
  dewormIntervalDays: number
  vaccineIntervalDays: number
  gestationDays: number
  defaultUnit: string
  defaultUnitPrice: number
}

export const LIVESTOCK_SPECS: Record<LivestockSpecies, SpeciesSpec> = {
  cattle: {
    id: 'cattle',
    label: { en: 'Cattle (Cows)', rw: 'Inka', fr: 'Bovins (Vaches)' },
    fodderKgPerHead: 35,
    concentrateKgPerHead: 3,
    waterLitersPerHead: 45,
    dewormIntervalDays: 90,
    vaccineIntervalDays: 180,
    gestationDays: 283,
    defaultUnit: 'L milk/day',
    defaultUnitPrice: 450,
  },
  goats: {
    id: 'goats',
    label: { en: 'Goats', rw: 'Ihene', fr: 'Chèvres' },
    fodderKgPerHead: 4,
    concentrateKgPerHead: 0.4,
    waterLitersPerHead: 5,
    dewormIntervalDays: 90,
    vaccineIntervalDays: 180,
    gestationDays: 150,
    defaultUnit: 'kg live wt',
    defaultUnitPrice: 2600,
  },
  sheep: {
    id: 'sheep',
    label: { en: 'Sheep', rw: 'Intama', fr: 'Moutons' },
    fodderKgPerHead: 4,
    concentrateKgPerHead: 0.35,
    waterLitersPerHead: 5,
    dewormIntervalDays: 90,
    vaccineIntervalDays: 180,
    gestationDays: 152,
    defaultUnit: 'kg live wt',
    defaultUnitPrice: 2400,
  },
  pigs: {
    id: 'pigs',
    label: { en: 'Pigs', rw: 'Ingurube', fr: 'Porcs' },
    fodderKgPerHead: 3,
    concentrateKgPerHead: 2.2,
    waterLitersPerHead: 12,
    dewormIntervalDays: 90,
    vaccineIntervalDays: 180,
    gestationDays: 114,
    defaultUnit: 'kg live wt',
    defaultUnitPrice: 2300,
  },
  poultry: {
    id: 'poultry',
    label: { en: 'Poultry (Chickens)', rw: 'Inkoko', fr: 'Volailles (Poulets)' },
    fodderKgPerHead: 0.05,
    concentrateKgPerHead: 0.12,
    waterLitersPerHead: 0.3,
    dewormIntervalDays: 60,
    vaccineIntervalDays: 90,
    gestationDays: 21,
    defaultUnit: 'trays/month',
    defaultUnitPrice: 4800,
  },
  rabbits: {
    id: 'rabbits',
    label: { en: 'Rabbits', rw: 'Inkwavu', fr: 'Lapins' },
    fodderKgPerHead: 0.5,
    concentrateKgPerHead: 0.1,
    waterLitersPerHead: 0.4,
    dewormIntervalDays: 90,
    vaccineIntervalDays: 180,
    gestationDays: 31,
    defaultUnit: 'rabbits/month',
    defaultUnitPrice: 5000,
  },
}

export const LIVESTOCK_SPECIES_LIST: LivestockSpecies[] = ['cattle', 'goats', 'poultry', 'pigs', 'sheep', 'rabbits']

export const AI_VET_DISCLAIMER: Record<LanguageCode, string> = {
  en: 'Preliminary first-aid guidance only — never replaces a licensed veterinarian. Do not give restricted antibiotics or dosages without a vet. Contact your Sector Veterinary Officer urgently for severe signs.',
  rw: 'Izi ni inama z’ubutabazi bw’ibanze gusa — ntizisimbura muganga w’amatungo (veterineri). Ntugahe amatungo imiti ikomeye utabiherewe uburenganzira na veterineri. Hamagara veterineri w’umurenge igihe ibimenyetso bikomeye.',
  fr: 'Conseils préliminaires de premiers secours uniquement — ne remplace jamais un vétérinaire agréé. N’administrez aucun médicament restreint sans avis vétérinaire. Contactez d’urgence le vétérinaire de secteur.',
}

export const TREE_SCANNER_TIPS: Record<LanguageCode, string[]> = {
  en: [
    'Photograph both the upper and lower sides of affected leaves in natural daylight.',
    'Include trunk bark cracks, sap/gum oozing, or borer entry holes if present.',
    'Check surrounding soil drainage and root flare before treating.',
  ],
  rw: [
    'Fata ifoto y’ibibabi hejuru no hasi ku rumuri rwa karemano.',
    'Fata n’ifoto y’igishishwa cy’igiti niba hari udusebe, amavuta cyangwa utwenge tw’udukoko.',
    'Banza ugenzure imikoreshereze y’amazi n’imizi mbere yo gutera imiti.',
  ],
  fr: [
    'Photographiez le dessus et le dessous des feuilles atteintes à la lumière du jour.',
    'Incluez l’écorce, les suintements ou les trous de foreurs sur le tronc.',
    'Vérifiez le drainage du sol et le collet des racines avant d’intervenir.',
  ],
}

export function calculateDailyRation(profile: LivestockProfile, weather?: WeatherData) {
  const spec = LIVESTOCK_SPECS[profile.species]
  const count = Math.max(1, profile.headcount || 1)
  const drySpell = Boolean(weather && weather.forecast.slice(0, 4).every((d) => d.rainChance < 25))
  const hotDay = Boolean(weather && weather.temperature >= 26)
  const waterMultiplier = drySpell || hotDay ? 1.2 : 1

  return {
    fodderKg: Math.round(spec.fodderKgPerHead * count * 10) / 10,
    concentrateKg: Math.round(spec.concentrateKgPerHead * count * 10) / 10,
    waterLiters: Math.round(spec.waterLitersPerHead * count * waterMultiplier * 10) / 10,
    waterBoosted: drySpell || hotDay,
  }
}

export function calculateLivestockProfit(params: {
  feedCostRwf: number
  medicineCostRwf: number
  laborCostRwf: number
  outputQty: number
  unitPriceRwf: number
}) {
  const totalCost = Math.max(0, params.feedCostRwf) + Math.max(0, params.medicineCostRwf) + Math.max(0, params.laborCostRwf)
  const revenue = Math.max(0, params.outputQty) * Math.max(0, params.unitPriceRwf)
  const profit = revenue - totalCost
  const marginPct = revenue > 0 ? Math.round((profit / revenue) * 100) : 0
  return { totalCost, revenue, profit, marginPct }
}

export function isWithdrawalActive(withdrawalUntil?: string): boolean {
  if (!withdrawalUntil) return false
  return withdrawalUntil >= new Date().toISOString().split('T')[0]
}

export function buildLivestockAlerts(
  profiles: LivestockProfile[],
  weather: WeatherData,
  district: string,
  lang: LanguageCode,
): AlertItem[] {
  if (!profiles.length) return []
  const alerts: AlertItem[] = []
  const heavyDay = weather.forecast.slice(0, 3).find((d) => d.rainMm >= 20 || d.condition === 'storm')
  if (heavyDay) {
    alerts.push({
      id: `livestock-rain-${district}-${heavyDay.date}`,
      domain: 'livestock',
      title: L(
        lang,
        `Shelter herds before heavy rain (${heavyDay.rainMm}mm)`,
        `Rinda amatungo imvura nyinshi (${heavyDay.rainMm}mm)`,
        `Abritez le bétail avant la forte pluie (${heavyDay.rainMm}mm)`,
      ),
      message: L(
        lang,
        'Keep young animals and chicks warm on dry bedding, secure dry feed storage, and clear barn runoff.',
        'Rinda amatungo mato n’imishwi ubukonje n’ubushuhe, ubike ubwatsi ahantu humutse.',
        'Gardez jeunes animaux et poussins au sec et sécurisez le stock de fourrage.',
      ),
      timeLabel: heavyDay.dayLabel,
      severity: 'warning',
      district,
      rainMm: heavyDay.rainMm,
    })
  }
  const drySpell = weather.forecast.slice(0, 4).every((d) => d.rainChance < 25)
  if (drySpell) {
    alerts.push({
      id: `livestock-dry-${district}-${weather.forecast[0]?.date ?? ''}`,
      domain: 'livestock',
      title: L(
        lang,
        'Extra drinking water & hay reminder',
        'Ibutsa ry’amazi meza n’ubwatsi',
        'Rappel eau potable et foin',
      ),
      message: L(
        lang,
        'Dry spell ahead: increase clean water supply by 20% and prepare hay/silage reserves.',
        'Izuba riraje: ongera amazi meza yo kunywa ho 20% kandi utegure ubwatsi bwo kubika.',
        'Période sèche : augmentez l’eau propre de 20 % et préparez des réserves de foin.',
      ),
      timeLabel: L(lang, 'Dry spell', 'Izuba', 'Sécheresse'),
      severity: 'info',
      district,
    })
  }
  if (weather.temperature <= 14) {
    alerts.push({
      id: `livestock-cold-${district}-${weather.forecast[0]?.date ?? ''}`,
      domain: 'livestock',
      title: L(
        lang,
        'Cold night protection for young stock',
        'Rinda imishwi n’amatungo mato ubukonje',
        'Protection contre le froid pour les jeunes',
      ),
      message: L(
        lang,
        'Close draft gaps and add clean dry bedding for calves, kids, piglets, and brooder chicks.',
        'Funga aho umuyaga winjirira kandi wongere ibisaso byumutse mu kiraro.',
        'Fermez les courants d’air et ajoutez de la litière sèche pour les jeunes animaux.',
      ),
      timeLabel: `${weather.temperature}°C`,
      severity: 'info',
      district,
    })
  }
  return alerts
}

export function buildLivestockCalendarTasks(profile: LivestockProfile, lang: LanguageCode): FarmTask[] {
  const spec = LIVESTOCK_SPECS[profile.species]
  const label = spec.label[lang]
  const addDays = (days: number) => {
    const d = new Date()
    d.setDate(d.getDate() + days)
    return d.toISOString().split('T')[0]
  }
  const now = new Date().toISOString()
  return [
    {
      id: `lv-clean-${profile.id}`,
      title: L(lang, `Clean & disinfect ${label} shelter`, `Sukura ikiraro cya ${label}`, `Nettoyer l’abri (${label})`),
      date: addDays(2),
      category: 'scouting',
      done: false,
      source: 'ai',
      createdAt: now,
    },
    {
      id: `lv-deworm-${profile.id}`,
      title: L(lang, `Deworming check (${label})`, `Igenzura ry’inzoka (${label})`, `Contrôle vermifuge (${label})`),
      date: addDays(7),
      category: 'spraying',
      done: false,
      source: 'ai',
      createdAt: now,
    },
    {
      id: `lv-vax-${profile.id}`,
      title: L(lang, `Vaccination review with sector vet (${label})`, `Inkingo za ${label} na veterineri`, `Vaccination ${label} (vétérinaire)`),
      date: addDays(14),
      category: 'other',
      done: false,
      source: 'ai',
      createdAt: now,
    },
    {
      id: `lv-breed-${profile.id}`,
      title: L(
        lang,
        `Breeding & gestation check (${spec.gestationDays}d cycle, ${label})`,
        `Igenzura ry’imyororokere (${label})`,
        `Suivi gestation (${spec.gestationDays}j, ${label})`,
      ),
      date: addDays(21),
      category: 'scouting',
      done: false,
      source: 'ai',
      createdAt: now,
    },
  ]
}

export interface BiosecurityTemplate {
  id: string
  name: Record<LanguageCode, string>
  species: LivestockSpecies[]
  severity: 'high' | 'medium'
  signs: string
  checklist: string[]
}

export const LIVESTOCK_OUTBREAK_TEMPLATES: BiosecurityTemplate[] = [
  {
    id: 'fmd',
    name: { en: 'Foot-and-Mouth Disease (FMD)', rw: 'Uburenge (FMD)', fr: 'Fièvre aphteuse' },
    species: ['cattle', 'goats', 'sheep', 'pigs'],
    severity: 'high',
    signs: 'Fever, drooling, mouth/hoof blisters, sudden lameness or drop in milk.',
    checklist: [
      'Isolate suspected animals immediately — stop sharing grazing land or water troughs.',
      'Halt movement, sale, or borrowing of livestock to/from neighboring farms.',
      'Notify your Sector Veterinary Officer and RAB hotline immediately.',
      'Disinfect boots, tools, and vehicle tires at farm entry points.',
    ],
  },
  {
    id: 'rvf',
    name: { en: 'Rift Valley Fever (RVF)', rw: 'Indwara ya Rift Valley', fr: 'Fièvre de la Vallée du Rift' },
    species: ['cattle', 'goats', 'sheep'],
    severity: 'high',
    signs: 'Sudden abortions in pregnant stock, high fever, weakness after heavy rains.',
    checklist: [
      'Do NOT touch aborted tissues or blood with bare hands — zoonotic risk to humans.',
      'Drain standing water around barns and use mosquito control where possible.',
      'Report clusters of abortions or sudden deaths urgently to the Sector Vet.',
      'Ask the vet about seasonal vaccination before heavy rain seasons.',
    ],
  },
  {
    id: 'newcastle',
    name: { en: 'Newcastle Disease', rw: 'Umuriro w’inkoko (Newcastle)', fr: 'Maladie de Newcastle' },
    species: ['poultry'],
    severity: 'high',
    signs: 'Sudden flock deaths, green diarrhea, twisted neck, gasping, drop in eggs.',
    checklist: [
      'Quarantine sick birds and restrict visitors from entering poultry houses.',
      'Never sell or share sick birds or uncleaned egg trays.',
      'Disinfect feeders, drinkers, and coop floors with approved disinfectant.',
      'Maintain regular Newcastle vaccination schedule with a licensed vet.',
    ],
  },
  {
    id: 'asf',
    name: { en: 'African Swine Fever (ASF)', rw: 'Murera w’ingurube (ASF)', fr: 'Peste porcine africaine' },
    species: ['pigs'],
    severity: 'high',
    signs: 'High fever, purple skin blotches, loss of appetite, sudden death in pigs.',
    checklist: [
      'No vaccine or cure exists — strict biosecurity is the only defense.',
      'Stop feeding uncooked kitchen swill or pork scraps.',
      'Place disinfectant footbaths at pen entrances and keep wild/stray pigs out.',
      'Report suspected cases immediately to the Sector Veterinary Officer.',
    ],
  },
]

export interface TreeSpec {
  id: TreeSpecies
  label: Record<LanguageCode, string>
  yearsToFirstHarvest: number
  spacing: string
  intercrop: string
  pruningTip: string
  fertilizingTip: string
}

export const TREE_SPECS: Record<TreeSpecies, TreeSpec> = {
  avocado: {
    id: 'avocado',
    label: { en: 'Avocado', rw: 'Avoka', fr: 'Avocatier' },
    yearsToFirstHarvest: 3,
    spacing: '7 × 7 m',
    intercrop: 'Beans, sweet potatoes, fodder grass',
    pruningTip: 'Prune dead inside branches after harvest and cap height at ~5m for easier picking.',
    fertilizingTip: 'Apply well-rotted compost around the drip line at the start of rainy seasons.',
  },
  mango: {
    id: 'mango',
    label: { en: 'Mango', rw: 'Umwembe', fr: 'Manguier' },
    yearsToFirstHarvest: 4,
    spacing: '8 × 8 m',
    intercrop: 'Groundnuts, beans, vegetables',
    pruningTip: 'Thin dense center shoots after harvest to let sunlight reach flowering wood.',
    fertilizingTip: 'Top-dress organic manure 1m from trunk; avoid excess nitrogen during flowering.',
  },
  citrus: {
    id: 'citrus',
    label: { en: 'Citrus (Orange/Lemon)', rw: 'Amacunga / Indimu', fr: 'Agrumes' },
    yearsToFirstHarvest: 3,
    spacing: '5 × 5 m',
    intercrop: 'Beans, soybeans',
    pruningTip: 'Remove water sprouts, crossing branches, and low twigs touching the soil.',
    fertilizingTip: 'Feed compost + wood ash lightly twice a year at the start of Season A & B.',
  },
  macadamia: {
    id: 'macadamia',
    label: { en: 'Macadamia', rw: 'Macadamia', fr: 'Macadamia' },
    yearsToFirstHarvest: 5,
    spacing: '8 × 8 m',
    intercrop: 'Coffee, beans',
    pruningTip: 'Train a strong central leader during years 1–3; prune skirting branches off ground.',
    fertilizingTip: 'Keep heavy organic mulch around the canopy edge (never touching bark).',
  },
  tree_tomato: {
    id: 'tree_tomato',
    label: { en: 'Tree Tomato (Ibinyomoro)', rw: 'Ibinyomoro', fr: 'Tamarillo' },
    yearsToFirstHarvest: 1,
    spacing: '2 × 2 m',
    intercrop: 'Climbing beans, cabbage',
    pruningTip: 'Tip main stem at 1m height to encourage branching; prune old fruiting stems yearly.',
    fertilizingTip: 'Apply compost every 3 months and stake firmly against strong winds.',
  },
  grevillea: {
    id: 'grevillea',
    label: { en: 'Grevillea (Timber/Shade)', rw: 'Gereveriya', fr: 'Grevillea' },
    yearsToFirstHarvest: 6,
    spacing: '4 × 4 m boundary',
    intercrop: 'Maize, beans, coffee',
    pruningTip: 'Side-prune lower branches every dry season for straight timber and crop light.',
    fertilizingTip: 'Minimal fertilizer needed; fallen leaves naturally mulch surrounding crops.',
  },
  eucalyptus: {
    id: 'eucalyptus',
    label: { en: 'Eucalyptus', rw: 'Inturusu', fr: 'Eucalyptus' },
    yearsToFirstHarvest: 5,
    spacing: '3 × 3 m',
    intercrop: 'Boundary windbreak only',
    pruningTip: 'Keep clear of annual crop root zones and coppice neatly at 20–30 cm height.',
    fertilizingTip: 'Plant away from water springs and crop fields to avoid moisture competition.',
  },
  coffee: {
    id: 'coffee',
    label: { en: 'Coffee', rw: 'Ikawa', fr: 'Caféier' },
    yearsToFirstHarvest: 3,
    spacing: '2 × 2 m',
    intercrop: 'Shade trees (grevillea), beans',
    pruningTip: 'Select 2–3 vigorous stems per bush and remove suckers regularly.',
    fertilizingTip: 'Mulch thickly with grass/coffee husks and apply manure before main rains.',
  },
  banana: {
    id: 'banana',
    label: { en: 'Banana', rw: 'Insina / Ibitoki', fr: 'Bananier' },
    yearsToFirstHarvest: 1,
    spacing: '3 × 3 m',
    intercrop: 'Beans, taro',
    pruningTip: 'Maintain 3 stems per mat (mother, daughter, granddaughter) and trim dry leaves.',
    fertilizingTip: 'Feed kitchen ash and compost in a ring 50cm from pseudostem base.',
  },
}

export const TREE_SPECIES_LIST: TreeSpecies[] = [
  'avocado',
  'mango',
  'citrus',
  'macadamia',
  'tree_tomato',
  'grevillea',
  'eucalyptus',
  'coffee',
  'banana',
]

export function treeAgeYears(plantedDate: string): number {
  const planted = new Date(plantedDate).getTime()
  if (Number.isNaN(planted)) return 0
  return Math.max(0, Math.round(((Date.now() - planted) / (365.25 * 86400000)) * 10) / 10)
}

export const GROWTH_STAGES = ['nursery', 'establishment', 'pruning', 'flowering', 'fruiting', 'mature'] as const
export type TreeGrowthStage = (typeof GROWTH_STAGES)[number]

export function getTreeStage(plot: TreePlot, lang: LanguageCode): { key: TreeGrowthStage; index: number; label: string } {
  const spec = TREE_SPECS[plot.species]
  const age = treeAgeYears(plot.plantedDate)
  if (age < 0.5) return { key: 'nursery', index: 0, label: L(lang, 'Nursery / Seedling', 'Ingemwe', 'Pépinière') }
  if (age < spec.yearsToFirstHarvest * 0.45) {
    return { key: 'establishment', index: 1, label: L(lang, 'Establishment', 'Gufata ubutaka', 'Établissement') }
  }
  if (age < spec.yearsToFirstHarvest * 0.8) {
    return { key: 'pruning', index: 2, label: L(lang, 'Formative Pruning', 'Gukata amashami', 'Taille de formation') }
  }
  if (age < spec.yearsToFirstHarvest) {
    return { key: 'flowering', index: 3, label: L(lang, 'Flowering', 'Kurabya', 'Floraison') }
  }
  if (age < spec.yearsToFirstHarvest + 2) {
    return { key: 'fruiting', index: 4, label: L(lang, 'Fruiting / Early Harvest', 'Gutanga imbuto', 'Fructification') }
  }
  return { key: 'mature', index: 5, label: L(lang, 'Mature & Productive', 'Bikuze / Bitanga umusaruro', 'Mature') }
}

export function buildTreeAlerts(
  plots: TreePlot[],
  weather: WeatherData,
  district: string,
  lang: LanguageCode,
): AlertItem[] {
  if (!plots.length) return []
  const alerts: AlertItem[] = []
  const hasYoung = plots.some((p) => treeAgeYears(p.plantedDate) < 1.5)
  const hasSlope = plots.some((p) => p.slopeRisk === 'high' || p.slopeRisk === 'medium')
  const heavyDay = weather.forecast.slice(0, 3).find((d) => d.rainMm >= 20 || d.condition === 'storm')

  if (heavyDay && (hasSlope || hasYoung)) {
    alerts.push({
      id: `tree-rain-${district}-${heavyDay.date}`,
      domain: 'tree',
      title: L(
        lang,
        `Stake young trees & check drainage (${heavyDay.rainMm}mm)`,
        `Shyigikira ibiti bito & siba imiringoti (${heavyDay.rainMm}mm)`,
        `Tuteurer les jeunes arbres & drainage (${heavyDay.rainMm}mm)`,
      ),
      message: L(
        lang,
        'Reinforce stakes against wind and clear slope trenches to prevent root exposure and soil erosion.',
        'Fata ibiti bito neza bitagwa n’umuyaga kandi usibe imiringoti irwanya isuri.',
        'Renforcez les tuteurs et dégagez les rigoles contre l’érosion.',
      ),
      timeLabel: heavyDay.dayLabel,
      severity: 'warning',
      district,
      rainMm: heavyDay.rainMm,
    })
  }

  const dryDays = weather.forecast.slice(0, 4).every((d) => d.rainChance < 25)
  if (dryDays && hasYoung) {
    alerts.push({
      id: `tree-dry-${district}-${weather.forecast[0]?.date ?? ''}`,
      domain: 'tree',
      title: L(
        lang,
        'Water & mulch young seedlings',
        'Uhira kandi ushyire isaso ku biti bito',
        'Arrosez et paillez les jeunes plants',
      ),
      message: L(
        lang,
        '4+ dry days expected: water young trees in the evening and keep mulch 10cm away from the trunk.',
        'Iminsi 4+ y’izuba: uhira ibiti bito nimugoroba, ushyire isaso kuri cm 10 uvuye ku giti.',
        '4+ jours secs : arrosez le soir et gardez le paillis à 10 cm du tronc.',
      ),
      timeLabel: L(lang, 'Dry spell', 'Izuba', 'Sécheresse'),
      severity: 'info',
      district,
    })
  }
  return alerts
}

export interface TreeOutbreakTemplate {
  id: string
  name: Record<LanguageCode, string>
  severity: 'high' | 'medium'
  signs: string
  prevention: string[]
}

export const TREE_OUTBREAK_TEMPLATES: TreeOutbreakTemplate[] = [
  {
    id: 'borers',
    name: { en: 'Stem / Wood Borers', rw: 'Udukoko tw’amashami', fr: 'Foreurs de tiges' },
    severity: 'medium',
    signs: 'Small round holes in bark, sawdust-like frass, wilting canopy branches.',
    prevention: [
      'Prune and burn heavily infested branches away from the orchard.',
      'Maintain tree vigor with compost and dry-season watering.',
      'Inspect trunks quarterly and avoid injuring bark while weeding.',
    ],
  },
  {
    id: 'root_rot',
    name: { en: 'Fungal Root Rot (Phytophthora)', rw: 'Kubora kw’imizi', fr: 'Pourriture des racines' },
    severity: 'high',
    signs: 'Yellow drooping leaves, dieback from top, dark mushy roots in wet soil.',
    prevention: [
      'Improve drainage immediately — never plant avocado/citrus in waterlogged hollows.',
      'Plant on raised mounds and apply coarse organic mulch away from the trunk collar.',
      'Remove dead roots and replace soil before replanting resistant rootstock.',
    ],
  },
  {
    id: 'drought_stress',
    name: { en: 'Drought & Heat Stress', rw: 'Ikibazo cy’izuba ryinshi', fr: 'Stress hydrique' },
    severity: 'medium',
    signs: 'Leaf curling, brown crispy leaf margins, premature fruit drop on young trees.',
    prevention: [
      'Water young seedlings deeply in the late afternoon rather than shallow splashes.',
      'Build contour water-harvesting basins around trees on slopes.',
      'Shade seedlings with grass caps or grevillea intercropping during dry spells.',
    ],
  },
  {
    id: 'citrus_greening',
    name: { en: 'Citrus Greening (HLB)', rw: 'Indwara y’amacunga (HLB)', fr: 'Huanglongbing (agrumes)' },
    severity: 'high',
    signs: 'Asymmetric yellow blotches on leaves, small bitter lopsided fruit, twig dieback.',
    prevention: [
      'Source ONLY certified disease-free grafted seedlings from RAB-approved nurseries.',
      'Control citrus psyllid insects early and remove severely infected trees promptly.',
      'Never graft budwood from symptomatic trees.',
    ],
  },
]
