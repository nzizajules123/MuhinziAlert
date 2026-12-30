export type LanguageCode = 'rw' | 'en' | 'fr';

export type PresetCropId = 'maize' | 'beans' | 'irish_potatoes' | 'cassava';

export type CropId = PresetCropId | (string & {});

export type FarmMode = 'crops' | 'livestock' | 'trees';

export type ScannerDomain = 'crop' | 'livestock' | 'tree';

export type LivestockSpecies = 'cattle' | 'goats' | 'sheep' | 'pigs' | 'poultry' | 'rabbits';
export type LivestockPurpose = 'dairy' | 'meat' | 'eggs' | 'breeding' | 'dual';
export type LivestockHousing = 'zero-grazing' | 'free-range' | 'mixed' | 'coop' | 'hutch';

export interface LivestockProfile {
  id: string;
  species: LivestockSpecies;
  purpose: LivestockPurpose;
  headcount: number;
  youngCount?: number;
  adultCount?: number;
  pregnantOrLactating?: number;
  housing: LivestockHousing;
  notes?: string;
  name?: string;
  location?: string;
  /** Animals from older aggregate records that have not yet been individually identified. */
  unregisteredCount?: number;
  archivedAt?: string;
}

export type AnimalSex = 'female' | 'male' | 'unknown';
export interface LivestockAnimal {
  id: string;
  tag: string;
  species: LivestockSpecies;
  breed?: string;
  sex: AnimalSex;
  birthDate?: string;
  estimatedAgeMonths?: number;
  damId?: string;
  groupId?: string;
  archivedAt?: string;
}

export type LivestockEventKind = 'health' | 'vaccination' | 'deworming' | 'treatment' | 'vet' | 'feeding' | 'weight' | 'mating' | 'pregnancy' | 'birth' | 'milk' | 'eggs' | 'meat' | 'feedExpense' | 'vetExpense' | 'purchase' | 'sale' | 'groupTransfer' | 'animalArchive' | 'groupArchive';
export interface LivestockEvent {
  id: string;
  kind: LivestockEventKind;
  date: string;
  animalId?: string;
  groupId?: string;
  notes?: string;
  quantity?: number;
  amount?: number;
  dueDate?: string;
  completed?: boolean;
  scheduled?: boolean;
  fromGroupId?: string;
  toGroupId?: string;
}
export interface LivestockLedger {
  animals: LivestockAnimal[];
  events: LivestockEvent[];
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
  | 'banana';
export type TreePlotType = 'backyard' | 'orchard' | 'agroforestry';

export interface TreePlot {
  id: string;
  species: TreeSpecies;
  count: number;
  plantedDate: string;
  plotType: TreePlotType;
  spacing?: string;
  intercrop?: string;
  slopeRisk?: 'low' | 'medium' | 'high';
}

export interface FarmProfile {
  id: string;
  language: LanguageCode;
  province: string;
  district: string;
  sector: string;
  cell: string;
  village: string;
  crops: CropId[];
  /** Enabled farm modes; omitted profiles automatically default to ['crops'] */
  modes?: FarmMode[];
  livestockProfiles?: LivestockProfile[];
  livestockLedger?: LivestockLedger;
  treePlots?: TreePlot[];
  /** Total farm / plot size used for input, budget & AI calculations */
  farmSize?: number;
  farmSizeUnit?: 'm2' | 'are' | 'ha';
  phoneNumber: string;
  smsEnabled: boolean;
  source: 'mobile' | 'ussd';
  /** Monday SMS with the week's rain, a crop tip and nearby disease reports (default on) */
  weeklyTips?: boolean;
  onboardingCompleted: boolean;
  updatedAt: string;
}

export interface DailyForecast {
  date: string;
  dayLabel: string;
  rainChance: number;
  rainMm: number;
  tempMax: number;
  tempMin: number;
  weatherCode: number;
  condition: 'rain' | 'drizzle' | 'partly_cloudy' | 'sunny' | 'storm';
}

export interface WeatherData {
  district: string;
  sector: string;
  dateLabel: string;
  temperature: number;
  rainChance: number;
  rainMm: number;
  conditionLabel: string;
  condition: 'rain' | 'drizzle' | 'partly_cloudy' | 'sunny' | 'storm';
  steadyRainDays: number;
  forecast: DailyForecast[];
  lastUpdated: string;
  isLive: boolean;
}

export type AlertSeverity = 'danger' | 'info' | 'warning';

export interface AlertItem {
  id: string;
  title: string;
  message: string;
  timeLabel: string;
  severity: AlertSeverity;
  district: string;
  rainMm?: number;
  createdAt: string;
  /** Screen to open for details (e.g. '/outbreaks') */
  link?: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  timestamp: string;
  live?: boolean;
  actions?: AgentAction[];
  /** Plant photo shown in the chat (local URI while uploading, then the hosted URL) */
  imageUri?: string;
  imageUrl?: string;
  /** AI plant-doctor result attached to an assistant message */
  diagnosis?: PlantDiagnosis;
  /** Sent while offline: waiting to go out when the phone is back online */
  pending?: boolean;
}

export interface CropTimelineStep {
  id: string;
  title: string;
  statusLabel: string;
  state: 'done' | 'active' | 'upcoming';
}

export interface CropGuide {
  cropId: CropId;
  name: string;
  shortName: string;
  timeline: CropTimelineStep[];
  tips: string[];
  narration: string;
}

export type TaskCategory =
  | 'planting'
  | 'fertilizer'
  | 'weeding'
  | 'spraying'
  | 'irrigation'
  | 'scouting'
  | 'harvest'
  | 'other';

export interface FarmTask {
  id: string;
  title: string;
  notes?: string;
  /** Local calendar day, YYYY-MM-DD */
  date: string;
  /** Local time HH:mm, optional */
  time?: string;
  category: TaskCategory;
  crop?: string;
  done: boolean;
  source: 'user' | 'ai';
  notificationId?: string;
  createdAt: string;
  /** Screen the reminder opens (default: the calendar) */
  link?: string;
}

export interface AppSettings {
  weatherAlerts: boolean;
  taskReminders: boolean;
  dailyBriefing: boolean;
  briefingHour: number;
  backgroundRefresh: boolean;
  aiDetail: 'short' | 'detailed';
  aiAutoSpeak: boolean;
  theme: 'system' | 'light' | 'dark';
}

export type AgentActionKind = 'task_added' | 'task_completed' | 'task_deleted' | 'plan_created' | 'record_added';

export interface AgentAction {
  kind: AgentActionKind;
  label: string;
  taskIds: string[];
}

/** AI plant-doctor result for one photo. */
export interface PlantDiagnosis {
  /** What the plant appears to be (e.g. "Bean", "Maize") */
  plant: string;
  healthy: boolean;
  /** Disease / pest / deficiency name, or "Healthy" */
  problem: string;
  /** Type of problem */
  kind: 'fungal' | 'bacterial' | 'viral' | 'pest' | 'nutrient' | 'water' | 'healthy' | 'unknown';
  confidence: 'low' | 'medium' | 'high';
  severity: 'low' | 'medium' | 'high';
  /** One or two plain sentences */
  summary: string;
  symptoms: string[];
  causes: string[];
  treatment: {
    /** Do today */
    now: string[];
    organic: string[];
    /** Products with safety notes */
    chemical: string[];
    prevention: string[];
  };
  /** When to call an agronomist / extension officer */
  seekHelp: string;
  /** Set when the photo was not a plant or was unclear */
  unclear?: boolean;
  /** Short English name used to group reports from different farmers (e.g. "fall armyworm") */
  problemKey?: string;
  /** Follow-up photo: is the plant getting better since the last check? */
  progress?: 'better' | 'same' | 'worse' | 'unknown';
  progressNote?: string;
}

/** One saved AI conversation (the farmer can start new chats and reopen old ones). */
export interface ChatSession {
  id: string;
  title: string;
  createdAt: string;
  updatedAt: string;
  messages: ChatMessage[];
}
