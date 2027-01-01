export type TabId = 'today' | 'walk' | 'check' | 'chat' | 'labs';

export type DayOfWeek =
  | 'Monday'
  | 'Tuesday'
  | 'Wednesday'
  | 'Thursday'
  | 'Friday'
  | 'Saturday'
  | 'Sunday';

export type MealKey = 'breakfast' | 'lunch' | 'evening' | 'dinner';

export interface MealPlanDay {
  day: DayOfWeek;
  shortLabel: string;
  meals: Record<MealKey, string>;
  note?: string;
}

export interface WatchMetrics {
  date: string;
  steps: number;
  distanceMeters: number;
  caloriesKcal: number;
  caloriesType?: 'active' | 'total';
  heartRateLatestBpm?: number;
  heartRateAvgBpm?: number;
  heartRateMinBpm?: number;
  heartRateMaxBpm?: number;
  spo2LatestPct?: number;
  exerciseMinutes: number;
  lastSyncedAt: string;
  sourcePackages: string[];
  source: 'health_connect' | 'manual';
}

export interface WalkSession {
  id: string;
  date: string;
  mealSlot: 'breakfast' | 'lunch' | 'dinner' | 'any';
  startedAt: string;
  durationSec: number;
  distanceMeters: number;
  steps: number;
  caloriesKcal: number;
  mode: 'gps' | 'motion' | 'timer';
  avgHrBpm?: number;
}

export type FoodCategory =
  | 'kerala'
  | 'protein'
  | 'grains'
  | 'veg'
  | 'fruits'
  | 'snacks'
  | 'dairy'
  | 'drinks';

export interface FoodCatalogItem {
  id: string;
  name: string;
  malayalam?: string;
  keywords: string[];
  category: FoodCategory;
  defaultServing: string;
  calories: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  fiberG: number;
  healthTag: FoodVerdict;
  labNote: string;
  isCustom?: boolean;
}

export interface LoggedFoodItem {
  id: string;
  catalogId?: string;
  name: string;
  servingLabel: string;
  quantity: number;
  calories: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  fiberG: number;
  healthTag: FoodVerdict;
  labNote?: string;
  loggedAt: string;
  source: 'catalog' | 'gemini' | 'manual' | 'plan';
}

export interface DailyProgress {
  date: string; // YYYY-MM-DD
  meals: Record<MealKey, boolean>;
  foodLogs?: Partial<Record<MealKey, LoggedFoodItem[]>>;
  waterMl: number; // Target: 3000 ml (3L)
  sunlightDone: boolean;
  sunlightMinutes: number; // Target: 15-20 min
  walkDone: boolean;
  walkMinutes: number; // Target: 10-15 min
  walkMeals: Partial<Record<'breakfast' | 'lunch' | 'dinner', boolean>>;
  watchMetrics?: WatchMetrics;
  walkSessions?: WalkSession[];
}

export type LabStatus = 'normal' | 'borderline' | 'high' | 'low';

export interface LabMarker {
  id: string;
  name: string;
  shortName: string;
  value: number;
  unit: string;
  displayValue: string;
  subValue?: string;
  status: LabStatus;
  statusLabel: string;
  referenceLabel: string;
  rangeMin: number;
  rangeMax: number;
  optimalMin: number;
  optimalMax: number;
  borderlineZone?: { min: number; max: number; label: string };
  goal: string;
  guidance: string[];
}

export type FoodVerdict = 'safe' | 'caution' | 'avoid';

export interface FoodCheckResult {
  verdict: FoodVerdict;
  verdictLabel: string;
  foodName: string;
  why: string;
  biomarkersReferenced: string[];
  quickTip: string;
  language: string;
}

export interface FoodCheckEntry {
  id: string;
  timestamp: string;
  mealSlot: MealKey | 'snack' | 'any';
  question: string;
  imageDataUrl: string;
  result: FoodCheckResult;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  timestamp: string;
  error?: boolean;
}

export interface AppSettings {
  apiKey: string;
  startDate: string; // YYYY-MM-DD for Day 1 of 30
}
