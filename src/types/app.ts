export type LanguageCode = 'rw' | 'en' | 'fr';

export type PresetCropId = 'maize' | 'beans' | 'irish_potatoes' | 'cassava';

export type CropId = PresetCropId | (string & {});

export interface FarmProfile {
  id: string;
  language: LanguageCode;
  province: string;
  district: string;
  sector: string;
  cell: string;
  village: string;
  crops: CropId[];
  phoneNumber: string;
  smsEnabled: boolean;
  source: 'mobile' | 'ussd';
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
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  timestamp: string;
  live?: boolean;
  actions?: AgentAction[];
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

export type AgentActionKind = 'task_added' | 'task_completed' | 'task_deleted' | 'plan_created';

export interface AgentAction {
  kind: AgentActionKind;
  label: string;
  taskIds: string[];
}
