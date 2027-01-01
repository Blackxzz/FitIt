import { DAYS_BY_JS_INDEX, USER_PROFILE, WEEKLY_DIET_PLAN } from '../data/healthData';
import type {
  AppSettings,
  ChatMessage,
  DailyProgress,
  FoodCatalogItem,
  FoodCheckEntry,
  LoggedFoodItem,
  MealKey,
  MealPlanDay,
} from '../types';

const KEYS = {
  progress: 'fitit_noel_progress_v1',
  settings: 'fitit_noel_settings_v1',
  foodChecks: 'fitit_noel_food_checks_v1',
  chat: 'fitit_noel_chat_v1',
  customFoods: 'fitit_noel_custom_foods_v1',
};

export function toDateKey(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function parseDateKey(dateKey: string): Date {
  const [y, m, d] = dateKey.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

export function addDays(dateKey: string, delta: number): string {
  const dt = parseDateKey(dateKey);
  dt.setDate(dt.getDate() + delta);
  return toDateKey(dt);
}

export function diffDays(fromKey: string, toKey: string): number {
  const a = parseDateKey(fromKey);
  const b = parseDateKey(toKey);
  const msPerDay = 24 * 60 * 60 * 1000;
  return Math.round((b.getTime() - a.getTime()) / msPerDay);
}

export function getMealPlanForDate(dateKey: string): MealPlanDay {
  const dt = parseDateKey(dateKey);
  const dayName = DAYS_BY_JS_INDEX[dt.getDay()];
  return WEEKLY_DIET_PLAN.find((p) => p.day === dayName) ?? WEEKLY_DIET_PLAN[0];
}

export function formatReadableDate(dateKey: string): string {
  const dt = parseDateKey(dateKey);
  return dt.toLocaleDateString('en-IN', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  });
}

export function formatShortDate(dateKey: string): string {
  const dt = parseDateKey(dateKey);
  return dt.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
  });
}

export function createEmptyProgress(dateKey: string): DailyProgress {
  return {
    date: dateKey,
    meals: {
      breakfast: false,
      lunch: false,
      evening: false,
      dinner: false,
    },
    waterMl: 0,
    sunlightDone: false,
    sunlightMinutes: 0,
    walkDone: false,
    walkMinutes: 0,
    walkMeals: {},
  };
}

export function getMealLoggedItems(progress: DailyProgress, mealKey: MealKey): LoggedFoodItem[] {
  return progress.foodLogs?.[mealKey] ?? [];
}

export function isMealDone(progress: DailyProgress, mealKey: MealKey): boolean {
  return Boolean(progress.meals[mealKey]);
}

export function getDailyNutritionTotals(progress: DailyProgress): {
  calories: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  fiberG: number;
  itemCount: number;
  safeCount: number;
  cautionCount: number;
  avoidCount: number;
} {
  const keys: MealKey[] = ['breakfast', 'lunch', 'evening', 'dinner'];
  let calories = 0;
  let proteinG = 0;
  let carbsG = 0;
  let fatG = 0;
  let fiberG = 0;
  let itemCount = 0;
  let safeCount = 0;
  let cautionCount = 0;
  let avoidCount = 0;

  for (const key of keys) {
    for (const item of getMealLoggedItems(progress, key)) {
      itemCount += 1;
      calories += item.calories;
      proteinG += item.proteinG;
      carbsG += item.carbsG;
      fatG += item.fatG;
      fiberG += item.fiberG;
      if (item.healthTag === 'safe') safeCount += 1;
      else if (item.healthTag === 'caution') cautionCount += 1;
      else avoidCount += 1;
    }
  }

  return {
    calories: Math.round(calories),
    proteinG: Math.round(proteinG * 10) / 10,
    carbsG: Math.round(carbsG * 10) / 10,
    fatG: Math.round(fatG * 10) / 10,
    fiberG: Math.round(fiberG * 10) / 10,
    itemCount,
    safeCount,
    cautionCount,
    avoidCount,
  };
}

export function getDayCompletionScore(progress: DailyProgress): {
  completed: number;
  total: number;
  percent: number;
  mealsDone: number;
} {
  const mealsDone =
    Number(isMealDone(progress, 'breakfast')) +
    Number(isMealDone(progress, 'lunch')) +
    Number(isMealDone(progress, 'evening')) +
    Number(isMealDone(progress, 'dinner'));
  const waterDone = progress.waterMl >= USER_PROFILE.dailyWaterTargetMl ? 1 : 0;
  const sunDone = progress.sunlightDone || progress.sunlightMinutes >= USER_PROFILE.sunlightTargetMin ? 1 : 0;
  const walkDone = progress.walkDone || progress.walkMinutes >= USER_PROFILE.walkTargetMin ? 1 : 0;

  const total = 7; // 4 meals + water + sunlight + walk
  const completed = mealsDone + waterDone + sunDone + walkDone;
  return {
    completed,
    total,
    percent: Math.round((completed / total) * 100),
    mealsDone,
  };
}

function safeReadJson<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function safeWriteJson<T>(key: string, value: T): boolean {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

export function loadAllProgress(): Record<string, DailyProgress> {
  return safeReadJson<Record<string, DailyProgress>>(KEYS.progress, {});
}

export function saveAllProgress(data: Record<string, DailyProgress>): void {
  safeWriteJson(KEYS.progress, data);
}

export function loadSettings(): AppSettings {
  const stored = safeReadJson<Partial<AppSettings>>(KEYS.settings, {});
  return {
    apiKey: stored.apiKey ?? '',
    startDate: stored.startDate || toDateKey(new Date()),
  };
}

export function saveSettings(settings: AppSettings): void {
  safeWriteJson(KEYS.settings, settings);
}

export function getEnvApiKey(): string {
  try {
    return (typeof __ENV_GEMINI_API_KEY__ !== 'undefined' ? __ENV_GEMINI_API_KEY__ : '') || '';
  } catch {
    return '';
  }
}

export function getEffectiveApiKey(settings: AppSettings): {
  key: string;
  source: 'localStorage' | 'env' | 'none';
} {
  const trimmedLocal = settings.apiKey.trim();
  if (trimmedLocal) {
    return { key: trimmedLocal, source: 'localStorage' };
  }
  const envKey = getEnvApiKey().trim();
  if (envKey) {
    return { key: envKey, source: 'env' };
  }
  return { key: '', source: 'none' };
}

export function loadFoodChecks(): FoodCheckEntry[] {
  return safeReadJson<FoodCheckEntry[]>(KEYS.foodChecks, []);
}

export function saveFoodChecks(entries: FoodCheckEntry[]): void {
  // Keep latest 12 entries so localStorage stays lean
  const trimmed = entries.slice(0, 12);
  if (!safeWriteJson(KEYS.foodChecks, trimmed)) {
    // If quota exceeded due to thumbnails, trim further
    safeWriteJson(KEYS.foodChecks, trimmed.slice(0, 5));
  }
}

export function loadChatMessages(): ChatMessage[] {
  return safeReadJson<ChatMessage[]>(KEYS.chat, []);
}

export function saveChatMessages(messages: ChatMessage[]): void {
  safeWriteJson(KEYS.chat, messages.slice(-60));
}

export function loadCustomFoods(): FoodCatalogItem[] {
  return safeReadJson<FoodCatalogItem[]>(KEYS.customFoods, []);
}

export function saveCustomFoods(items: FoodCatalogItem[]): void {
  safeWriteJson(KEYS.customFoods, items.slice(0, 100));
}

export function resetAllData(): void {
  window.localStorage.removeItem(KEYS.progress);
  window.localStorage.removeItem(KEYS.foodChecks);
  window.localStorage.removeItem(KEYS.chat);
  window.localStorage.removeItem(KEYS.customFoods);
}

export function exportBackupJson(
  settings: AppSettings,
  progressMap: Record<string, DailyProgress>,
  foodChecks: FoodCheckEntry[],
  customFoods: FoodCatalogItem[] = [],
): string {
  const exportPayload = {
    exportedAt: new Date().toISOString(),
    profile: USER_PROFILE.name,
    startDate: settings.startDate,
    progress: progressMap,
    customFoods,
    foodCheckCount: foodChecks.length,
    foodChecks: foodChecks.map(({ imageDataUrl: _omit, ...rest }) => rest),
  };
  return JSON.stringify(exportPayload, null, 2);
}

export function computeCycleStats(
  startDate: string,
  progressMap: Record<string, DailyProgress>,
): {
  daysTracked: number;
  avgWaterL: number;
  waterGoalDays: number;
  sunlightDays: number;
  walkDays: number;
  mealAdherencePct: number;
  currentStreak: number;
} {
  let daysTracked = 0;
  let totalWaterMl = 0;
  let waterGoalDays = 0;
  let sunlightDays = 0;
  let walkDays = 0;
  let totalMealsDone = 0;
  let currentStreak = 0;

  const todayKey = toDateKey(new Date());

  for (let i = 0; i < 30; i += 1) {
    const dk = addDays(startDate, i);
    const entry = progressMap[dk];
    if (!entry) continue;
    const score = getDayCompletionScore(entry);
    const hasActivity =
      score.mealsDone > 0 ||
      entry.waterMl > 0 ||
      entry.sunlightDone ||
      entry.sunlightMinutes > 0 ||
      entry.walkDone ||
      entry.walkMinutes > 0;

    if (hasActivity) {
      daysTracked += 1;
      totalWaterMl += entry.waterMl;
      totalMealsDone += score.mealsDone;
      if (entry.waterMl >= USER_PROFILE.dailyWaterTargetMl) waterGoalDays += 1;
      if (entry.sunlightDone || entry.sunlightMinutes >= USER_PROFILE.sunlightTargetMin) sunlightDays += 1;
      if (entry.walkDone || entry.walkMinutes >= USER_PROFILE.walkTargetMin) walkDays += 1;
    }
  }

  // Compute streak walking back from today
  for (let back = 0; back < 30; back += 1) {
    const dk = addDays(todayKey, -back);
    const entry = progressMap[dk];
    if (!entry) {
      if (back === 0) continue; // Allow today to not be logged yet
      break;
    }
    const score = getDayCompletionScore(entry);
    if (score.completed >= 1) {
      currentStreak += 1;
    } else if (back > 0) {
      break;
    }
  }

  return {
    daysTracked,
    avgWaterL: daysTracked > 0 ? Number((totalWaterMl / daysTracked / 1000).toFixed(1)) : 0,
    waterGoalDays,
    sunlightDays,
    walkDays,
    mealAdherencePct: daysTracked > 0 ? Math.round((totalMealsDone / (daysTracked * 4)) * 100) : 0,
    currentStreak,
  };
}
