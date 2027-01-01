import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Camera,
  ClipboardList,
  Footprints,
  MessageCircle,
  Settings,
  SunMedium,
} from 'lucide-react';
import { DietChatTab } from './components/DietChatTab';
import { FoodCheckerTab } from './components/FoodCheckerTab';
import { FoodLogModal } from './components/FoodLogModal';
import { LabsTab } from './components/LabsTab';
import { SettingsModal } from './components/SettingsModal';
import { TodayTab } from './components/TodayTab';
import { WalkTab } from './components/WalkTab';
import { WeeklyPlanModal } from './components/WeeklyPlanModal';
import { USER_PROFILE } from './data/healthData';
import type {
  AppSettings,
  ChatMessage,
  DailyProgress,
  FoodCatalogItem,
  FoodCheckEntry,
  LoggedFoodItem,
  MealKey,
  TabId,
  WalkSession,
  WatchMetrics,
} from './types';
import {
  createEmptyProgress,
  diffDays,
  getEffectiveApiKey,
  getMealPlanForDate,
  loadAllProgress,
  loadChatMessages,
  loadCustomFoods,
  loadFoodChecks,
  loadSettings,
  resetAllData,
  saveAllProgress,
  saveChatMessages,
  saveCustomFoods,
  saveFoodChecks,
  saveSettings,
  toDateKey,
} from './utils/storage';

const NAV_ITEMS: Array<{
  id: TabId;
  label: string;
  shortLabel: string;
  icon: React.FC<{ className?: string }>;
}> = [
  { id: 'today', label: "Today's Plan", shortLabel: 'Today', icon: SunMedium },
  { id: 'walk', label: 'Walk & Watch', shortLabel: 'Walk', icon: Footprints },
  { id: 'check', label: 'Can I Eat This?', shortLabel: 'Check', icon: Camera },
  { id: 'chat', label: 'Diet Q&A Chat', shortLabel: 'Ask AI', icon: MessageCircle },
  { id: 'labs', label: 'Lab Summary', shortLabel: 'Labs', icon: ClipboardList },
];

export default function App() {
  const [activeTab, setActiveTab] = useState<TabId>('today');
  const [selectedDate, setSelectedDate] = useState<string>(() => toDateKey(new Date()));
  const [settings, setSettings] = useState<AppSettings>(() => loadSettings());
  const [progressMap, setProgressMap] = useState<Record<string, DailyProgress>>(() =>
    loadAllProgress(),
  );
  const [foodChecks, setFoodChecks] = useState<FoodCheckEntry[]>(() => loadFoodChecks());
  const [customFoods, setCustomFoods] = useState<FoodCatalogItem[]>(() => loadCustomFoods());
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>(() => loadChatMessages());
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [weeklyPlanOpen, setWeeklyPlanOpen] = useState(false);
  const [foodLogMealKey, setFoodLogMealKey] = useState<MealKey | null>(null);
  const [defaultMealSlot, setDefaultMealSlot] = useState<MealKey | 'any'>('any');

  useEffect(() => {
    saveAllProgress(progressMap);
  }, [progressMap]);

  useEffect(() => {
    saveSettings(settings);
  }, [settings]);

  useEffect(() => {
    saveFoodChecks(foodChecks);
  }, [foodChecks]);

  useEffect(() => {
    saveCustomFoods(customFoods);
  }, [customFoods]);

  useEffect(() => {
    saveChatMessages(chatMessages);
  }, [chatMessages]);

  const effectiveKey = useMemo(() => getEffectiveApiKey(settings), [settings]);

  const currentProgress = useMemo<DailyProgress>(
    () => progressMap[selectedDate] ?? createEmptyProgress(selectedDate),
    [progressMap, selectedDate],
  );

  const todayKey = toDateKey(new Date());
  const todayProgress = useMemo<DailyProgress>(
    () => progressMap[todayKey] ?? createEmptyProgress(todayKey),
    [progressMap, todayKey],
  );

  const activeDayPlan = useMemo(
    () => getMealPlanForDate(selectedDate),
    [selectedDate],
  );
  const activeDayName = activeDayPlan.day;

  const cycleDay = useMemo(() => {
    const n = diffDays(settings.startDate, todayKey) + 1;
    return n >= 1 && n <= 30 ? n : null;
  }, [settings.startDate, todayKey]);

  const updateCurrentDay = useCallback(
    (updater: (prev: DailyProgress) => DailyProgress) => {
      setProgressMap((prevMap) => {
        const existing = prevMap[selectedDate] ?? createEmptyProgress(selectedDate);
        return {
          ...prevMap,
          [selectedDate]: updater(existing),
        };
      });
    },
    [selectedDate],
  );

  const handleToggleMeal = (mealKey: MealKey) => {
    updateCurrentDay((prev) => ({
      ...prev,
      meals: {
        ...prev.meals,
        [mealKey]: !prev.meals[mealKey],
      },
    }));
  };

  const handleAddLoggedFood = (mealKey: MealKey, item: LoggedFoodItem) => {
    updateCurrentDay((prev) => {
      const existing = prev.foodLogs?.[mealKey] ?? [];
      return {
        ...prev,
        meals: {
          ...prev.meals,
          [mealKey]: true,
        },
        foodLogs: {
          ...prev.foodLogs,
          [mealKey]: [...existing, item],
        },
      };
    });
  };

  const handleDeleteLoggedFood = (mealKey: MealKey, itemId: string) => {
    updateCurrentDay((prev) => {
      const nextList = (prev.foodLogs?.[mealKey] ?? []).filter((i) => i.id !== itemId);
      return {
        ...prev,
        meals: {
          ...prev.meals,
          [mealKey]: nextList.length > 0 ? true : false,
        },
        foodLogs: {
          ...prev.foodLogs,
          [mealKey]: nextList,
        },
      };
    });
  };

  const handleSaveCustomFood = (item: FoodCatalogItem) => {
    setCustomFoods((prev) => {
      const exists = prev.some((f) => f.name.toLowerCase() === item.name.toLowerCase());
      if (exists) return prev;
      return [item, ...prev].slice(0, 100);
    });
  };

  const handleDeleteCustomFood = (id: string) => {
    setCustomFoods((prev) => prev.filter((f) => f.id !== id));
  };

  const handleUpdateWater = (deltaMl: number) => {
    updateCurrentDay((prev) => ({
      ...prev,
      waterMl: Math.max(0, Math.min(6000, prev.waterMl + deltaMl)),
    }));
  };

  const handleSetWater = (ml: number) => {
    updateCurrentDay((prev) => ({
      ...prev,
      waterMl: prev.waterMl === ml ? Math.max(0, ml - 250) : ml,
    }));
  };

  const handleToggleSunlight = () => {
    updateCurrentDay((prev) => {
      const nextDone = !(prev.sunlightDone || prev.sunlightMinutes >= USER_PROFILE.sunlightTargetMin);
      return {
        ...prev,
        sunlightDone: nextDone,
        sunlightMinutes: nextDone ? Math.max(15, prev.sunlightMinutes) : 0,
      };
    });
  };

  const handleSetSunlightMinutes = (minutes: number) => {
    updateCurrentDay((prev) => ({
      ...prev,
      sunlightMinutes: prev.sunlightMinutes === minutes ? 0 : minutes,
      sunlightDone: prev.sunlightMinutes === minutes ? false : minutes >= USER_PROFILE.sunlightTargetMin,
    }));
  };

  const handleToggleWalk = () => {
    updateCurrentDay((prev) => {
      const nextDone = !(prev.walkDone || prev.walkMinutes >= USER_PROFILE.walkTargetMin);
      return {
        ...prev,
        walkDone: nextDone,
        walkMinutes: nextDone ? Math.max(10, prev.walkMinutes) : 0,
      };
    });
  };

  const handleToggleWalkMeal = (meal: 'breakfast' | 'lunch' | 'dinner') => {
    updateCurrentDay((prev) => {
      const nextMeals = {
        ...prev.walkMeals,
        [meal]: !prev.walkMeals?.[meal],
      };
      const anyWalk = Boolean(nextMeals.breakfast || nextMeals.lunch || nextMeals.dinner);
      return {
        ...prev,
        walkMeals: nextMeals,
        walkDone: anyWalk,
        walkMinutes: anyWalk ? Math.max(10, prev.walkMinutes) : 0,
      };
    });
  };

  const handleQuickCheckFood = (mealSlot: MealKey) => {
    setDefaultMealSlot(mealSlot);
    setActiveTab('check');
  };

  const handleSaveWalkSession = (session: WalkSession) => {
    updateCurrentDay((prev) => {
      const nextSessions = [session, ...(prev.walkSessions ?? [])];
      const totalMins = Math.round(
        nextSessions.reduce((sum, s) => sum + s.durationSec, 0) / 60,
      );
      const nextWalkMeals =
        session.mealSlot !== 'any'
          ? { ...prev.walkMeals, [session.mealSlot]: true }
          : prev.walkMeals;
      return {
        ...prev,
        walkSessions: nextSessions,
        walkMinutes: Math.max(prev.walkMinutes, totalMins),
        walkDone: prev.walkDone || totalMins >= USER_PROFILE.walkTargetMin || session.durationSec >= 60,
        walkMeals: nextWalkMeals,
      };
    });
  };

  const handleDeleteWalkSession = (id: string) => {
    updateCurrentDay((prev) => {
      const nextSessions = (prev.walkSessions ?? []).filter((s) => s.id !== id);
      const sessionMins = Math.round(
        nextSessions.reduce((sum, s) => sum + s.durationSec, 0) / 60,
      );
      const watchMins = prev.watchMetrics?.exerciseMinutes ?? 0;
      const nextWalkMins = Math.max(sessionMins, watchMins);
      const hasWalkMeal = Boolean(
        prev.walkMeals?.breakfast || prev.walkMeals?.lunch || prev.walkMeals?.dinner,
      );
      const nextWalkDone =
        nextWalkMins >= USER_PROFILE.walkTargetMin ||
        nextSessions.some((s) => s.durationSec >= 60) ||
        hasWalkMeal;
      return {
        ...prev,
        walkSessions: nextSessions,
        walkMinutes: nextWalkMins,
        walkDone: nextWalkDone,
      };
    });
  };

  const handleSaveWatchMetrics = (metrics: WatchMetrics) => {
    updateCurrentDay((prev) => ({
      ...prev,
      watchMetrics: metrics,
      walkMinutes: Math.max(prev.walkMinutes, metrics.exerciseMinutes || 0),
      walkDone: prev.walkDone || (metrics.exerciseMinutes || 0) >= USER_PROFILE.walkTargetMin,
    }));
  };

  const handleAddFoodCheck = (entry: FoodCheckEntry) => {
    setFoodChecks((prev) => [entry, ...prev].slice(0, 12));
  };

  const handleDeleteFoodCheck = (id: string) => {
    setFoodChecks((prev) => prev.filter((item) => item.id !== id));
  };

  const handleResetAll = () => {
    resetAllData();
    setProgressMap({});
    setFoodChecks([]);
    setCustomFoods([]);
    setChatMessages([]);
  };

  return (
    <div className="min-h-dvh bg-[#09090B] text-[#F4F5F6]">
      {/* Sticky Top Header */}
      <header className="pt-safe sticky top-0 z-30 border-b border-[#23272B] bg-[#09090B]/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
          <div className="flex min-w-0 items-center gap-2.5">
            <img
              src="/app-icon.png"
              alt="FIT-IT logo"
              className="h-9 w-9 shrink-0 rounded-xl border border-[#2D3238] object-cover shadow-sm"
            />
            <div className="min-w-0">
              <h1 className="truncate text-sm font-extrabold tracking-tight text-[#F4F5F6] sm:text-base">
                FIT-IT
              </h1>
              <p className="truncate text-[11px] font-medium text-[#9CA6A2]">
                {USER_PROFILE.name} ({USER_PROFILE.age}Y, M)
                {cycleDay ? ` · Day ${cycleDay}/30` : ''}
                <span className="hidden sm:inline"> · 30-Day Diet Companion</span>
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setSettingsOpen(true)}
            aria-label="Open Settings and Gemini API Key"
            className="inline-flex shrink-0 items-center gap-2 rounded-xl border border-[#23272B] bg-[#111315] px-3 py-2 text-xs font-semibold text-[#F4F5F6] transition hover:border-[#1F5441] hover:bg-[#1A1D20]"
          >
            <span
              className={`h-2 w-2 rounded-full ${
                effectiveKey.source === 'none' ? 'bg-[#F59E0B]' : 'bg-[#10B981]'
              }`}
            />
            <span className="hidden sm:inline">
              {effectiveKey.source === 'none' ? 'Add API Key' : 'Settings'}
            </span>
            <Settings className="h-4 w-4 text-[#9CA6A2]" />
          </button>
        </div>
      </header>

      {/* Main Responsive Layout */}
      <div className="mx-auto flex max-w-6xl gap-6 px-4 pb-24 pt-5 sm:px-6 md:pb-10">
        {/* Desktop Sidebar Navigation */}
        <aside className="hidden w-60 shrink-0 md:block">
          <div className="sticky top-[5.25rem] space-y-5">
            <nav aria-label="Primary navigation" className="space-y-1">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setActiveTab(item.id)}
                    className={`flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-left text-sm font-semibold transition ${
                      active
                        ? 'bg-[#147C5B] text-white shadow-sm shadow-emerald-950/40'
                        : 'text-[#9CA6A2] hover:bg-[#1A1D20] hover:text-[#F4F5F6]'
                    }`}
                  >
                    <Icon className="h-4.5 w-4.5 shrink-0" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>

            {/* Quick Lab Focus Card */}
            <div className="rounded-2xl border border-[#23272B] bg-[#111315] p-4">
              <div className="text-[11px] font-bold uppercase tracking-wide text-[#9CA6A2]">
                Focus Targets
              </div>
              <div className="mt-2.5 space-y-2 text-xs tabular-nums">
                <div className="flex items-center justify-between">
                  <span className="text-[#9CA6A2]">HbA1c</span>
                  <span className="rounded-md bg-[#271C08] px-1.5 py-0.5 font-bold text-[#FCD34D]">
                    5.6%
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-[#9CA6A2]">Vitamin D</span>
                  <span className="rounded-md bg-[#271C08] px-1.5 py-0.5 font-bold text-[#FCD34D]">
                    28.4 ng/mL
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-[#9CA6A2]">Uric Acid</span>
                  <span className="rounded-md bg-[#0E241C] px-1.5 py-0.5 font-bold text-[#6EE7B7]">
                    6.4 mg/dL
                  </span>
                </div>
              </div>
              <div className="mt-3 border-t border-[#23272B] pt-2.5 text-[10px] text-[#6E7874]">
                Lab date: {USER_PROFILE.testDate}
              </div>
            </div>
          </div>
        </aside>

        {/* Active Tab Workspace */}
        <main className="min-w-0 flex-1">
          {activeTab === 'today' && (
            <TodayTab
              selectedDate={selectedDate}
              onSelectDate={setSelectedDate}
              startDate={settings.startDate}
              progressMap={progressMap}
              currentProgress={currentProgress}
              onToggleMeal={handleToggleMeal}
              onOpenFoodLog={(mealKey) => setFoodLogMealKey(mealKey)}
              onDeleteLoggedFood={handleDeleteLoggedFood}
              onUpdateWater={handleUpdateWater}
              onSetWater={handleSetWater}
              onToggleSunlight={handleToggleSunlight}
              onSetSunlightMinutes={handleSetSunlightMinutes}
              onToggleWalk={handleToggleWalk}
              onToggleWalkMeal={handleToggleWalkMeal}
              onOpenWeeklyPlan={() => setWeeklyPlanOpen(true)}
              onQuickCheckFood={handleQuickCheckFood}
              onOpenWalkTab={() => setActiveTab('walk')}
            />
          )}

          <div className={activeTab === 'walk' ? '' : 'hidden'}>
            <WalkTab
              selectedDate={selectedDate}
              currentProgress={currentProgress}
              onSaveWalkSession={handleSaveWalkSession}
              onDeleteWalkSession={handleDeleteWalkSession}
              onSaveWatchMetrics={handleSaveWatchMetrics}
            />
          </div>

          {activeTab === 'check' && (
            <FoodCheckerTab
              apiKey={effectiveKey.key}
              history={foodChecks}
              defaultMealSlot={defaultMealSlot}
              onAddEntry={handleAddFoodCheck}
              onDeleteEntry={handleDeleteFoodCheck}
              onOpenSettings={() => setSettingsOpen(true)}
            />
          )}

          {activeTab === 'chat' && (
            <DietChatTab
              apiKey={effectiveKey.key}
              messages={chatMessages}
              todayProgress={todayProgress}
              onUpdateMessages={setChatMessages}
              onOpenSettings={() => setSettingsOpen(true)}
            />
          )}

          {activeTab === 'labs' && (
            <LabsTab startDate={settings.startDate} progressMap={progressMap} />
          )}
        </main>
      </div>

      {/* Mobile Bottom Navigation */}
      <nav
        aria-label="Mobile navigation"
        className="pb-safe fixed inset-x-0 bottom-0 z-30 border-t border-[#23272B] bg-[#09090B]/95 backdrop-blur-md md:hidden"
      >
        <div className="mx-auto grid max-w-lg grid-cols-5 px-1 pt-2">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className="flex flex-col items-center gap-1 py-1"
              >
                <span
                  className={`flex h-8 w-12 items-center justify-center rounded-full transition ${
                    active ? 'bg-[#0E241C] text-[#34D399]' : 'text-[#6E7874]'
                  }`}
                >
                  <Icon className="h-5 w-5" />
                </span>
                <span
                  className={`text-[10px] font-bold ${
                    active ? 'text-[#34D399]' : 'text-[#6E7874]'
                  }`}
                >
                  {item.shortLabel}
                </span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Modals */}
      <SettingsModal
        key={settingsOpen ? 'open' : 'closed'}
        open={settingsOpen}
        settings={settings}
        effectiveApiKey={effectiveKey.key}
        keySource={effectiveKey.source}
        progressMap={progressMap}
        foodChecks={foodChecks}
        customFoods={customFoods}
        onClose={() => setSettingsOpen(false)}
        onSaveSettings={setSettings}
        onResetAllData={handleResetAll}
      />

      <WeeklyPlanModal
        open={weeklyPlanOpen}
        activeDay={activeDayName}
        onClose={() => setWeeklyPlanOpen(false)}
      />

      <FoodLogModal
        key={foodLogMealKey ?? 'closed'}
        open={foodLogMealKey !== null}
        mealKey={foodLogMealKey ?? 'breakfast'}
        suggestedMealText={activeDayPlan.meals[foodLogMealKey ?? 'breakfast']}
        customFoods={customFoods}
        apiKey={effectiveKey.key}
        onClose={() => setFoodLogMealKey(null)}
        onAddFood={handleAddLoggedFood}
        onSaveCustomFood={handleSaveCustomFood}
        onDeleteCustomFood={handleDeleteCustomFood}
        onOpenSettings={() => {
          setFoodLogMealKey(null);
          setSettingsOpen(true);
        }}
      />
    </div>
  );
}
