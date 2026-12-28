export type LanguageCode = 'rw' | 'en' | 'fr'

export type PresetCropId = 'maize' | 'beans' | 'irish_potatoes' | 'cassava'
export type CropId = PresetCropId | (string & {})

export type FarmMode = 'crops' | 'livestock' | 'trees'
export type ScannerDomain = 'crop' | 'livestock' | 'tree'

export type LivestockSpecies = 'cattle' | 'goats' | 'sheep' | 'pigs' | 'poultry' | 'rabbits'
export type LivestockPurpose = 'dairy' | 'meat' | 'eggs' | 'breeding' | 'dual'
export type LivestockHousing = 'zero-grazing' | 'free-range' | 'mixed' | 'coop' | 'hutch'

export interface LivestockProfile {
  id: string
  species: LivestockSpecies
  purpose: LivestockPurpose
  headcount: number
  youngCount?: number
  adultCount?: number
  pregnantOrLactating?: number
  housing: LivestockHousing
  notes?: string
}

export type TreeSpecies =
  | 'avocado'
  | 'mango'
  | 'citrus'
  | 'macadamia'
  | 'tree_tomato'
  | 'grevillea'
  | 'eucalyptus'
  | 'coffee'
  | 'banana'
export type TreePlotType = 'backyard' | 'orchard' | 'agroforestry'

export interface TreePlot {
  id: string
  species: TreeSpecies
  count: number
  plantedDate: string
  plotType: TreePlotType
  spacing?: string
  intercrop?: string
  slopeRisk?: 'low' | 'medium' | 'high'
}

export type AreaUnit = 'm2' | 'are' | 'ha'

export interface FarmProfile {
  language: LanguageCode
  province: string
  district: string
  sector: string
  cell: string
  village: string
  crops: CropId[]
  modes?: FarmMode[]
  livestockProfiles?: LivestockProfile[]
  treePlots?: TreePlot[]
  farmSize: number
  farmSizeUnit: AreaUnit
  phoneNumber: string
  smsEnabled: boolean
  updatedAt: string
}

export interface DailyForecast {
  date: string
  dayLabel: string
  rainChance: number
  rainMm: number
  tempMax: number
  tempMin: number
  weatherCode: number
  condition: 'rain' | 'drizzle' | 'partly_cloudy' | 'sunny' | 'storm'
}

export interface WeatherData {
  district: string
  sector: string
  dateLabel: string
  temperature: number
  rainChance: number
  rainMm: number
  conditionLabel: string
  condition: 'rain' | 'drizzle' | 'partly_cloudy' | 'sunny' | 'storm'
  steadyRainDays: number
  forecast: DailyForecast[]
  lastUpdated: string
  isLive: boolean
}

export type AlertSeverity = 'danger' | 'info' | 'warning'

export interface AlertItem {
  id: string
  title: string
  message: string
  timeLabel: string
  severity: AlertSeverity
  district: string
  rainMm?: number
  domain?: ScannerDomain
}

export interface ClimateZoneProfile {
  id: 'virunga' | 'congo_nile' | 'central_plateau' | 'eastern_savanna' | 'kivu_imbo'
  name: Record<LanguageCode, string>
  altitude: string
  soilType: Record<LanguageCode, string>
  climateSummary: Record<LanguageCode, string>
  idealCrops: string[]
}

export interface FarmClimateTelemetry {
  zone: ClimateZoneProfile
  seasonName: string
  cumulativeRainMm: number
  soilMoistureLabel: string
  soilMoistureTone: 'good' | 'warn' | 'danger'
  diseaseRiskLabel: string
  diseaseRiskTone: 'good' | 'warn' | 'danger'
  plantingScore: number
  plantingVerdict: string
}

export type TaskCategory =
  | 'planting'
  | 'fertilizer'
  | 'weeding'
  | 'spraying'
  | 'irrigation'
  | 'scouting'
  | 'harvest'
  | 'other'

export interface FarmTask {
  id: string
  title: string
  notes?: string
  date: string
  time?: string
  category: TaskCategory
  crop?: string
  done: boolean
  source: 'user' | 'ai'
  createdAt: string
}

export type DiaryActivityType =
  | 'milk'
  | 'eggs'
  | 'weight'
  | 'treatment'
  | 'breeding'
  | 'mortality'
  | 'tree_yield'

export interface DiaryEntry {
  id: string
  date: string
  plot: string
  crop: string
  kind: 'planting' | 'expense' | 'harvest' | 'note'
  summary: string
  amountRwf?: number
  quantityKg?: number
  domain?: ScannerDomain
  activityType?: DiaryActivityType
  withdrawalUntil?: string
  productionQty?: number
  productionUnit?: string
}

export interface OutbreakItem {
  key: string
  domain?: ScannerDomain
  names: Partial<Record<LanguageCode, string>>
  plants: string[]
  kind: string
  reports: number
  neighbours: number
  inSector: number
  mine: number
  severity: 'low' | 'medium' | 'high'
  lastReportedAt: string
  prevention: Partial<Record<LanguageCode, string[]>>
  alert: boolean
}

export interface CatalogProduct {
  id: string
  domain: 'livestock' | 'tree'
  label: Record<LanguageCode, string>
  unit: string
  currency: string
  refPrice: number
}
