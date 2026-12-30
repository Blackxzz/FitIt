export type TabId = 'today' | 'check' | 'chat' | 'labs';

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

export interface DailyProgress {
  date: string; // YYYY-MM-DD
  meals: Record<MealKey, boolean>;
  waterMl: number; // Target: 3000 ml (3L)
  sunlightDone: boolean;
  sunlightMinutes: number; // Target: 15-20 min
  walkDone: boolean;
  walkMinutes: number; // Target: 10-15 min
  walkMeals: Partial<Record<'breakfast' | 'lunch' | 'dinner', boolean>>;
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
