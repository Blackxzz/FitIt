import React, { useMemo, useRef, useState } from 'react';
import {
  CalendarDays,
  Camera,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Droplets,
  Flame,
  Footprints,
  Minus,
  Plus,
  Sun,
  Utensils,
} from 'lucide-react';
import { MEAL_META, USER_PROFILE } from '../data/healthData';
import type { DailyProgress, MealKey } from '../types';
import {
  addDays,
  computeCycleStats,
  diffDays,
  formatReadableDate,
  formatShortDate,
  getDayCompletionScore,
  getMealPlanForDate,
  toDateKey,
} from '../utils/storage';

interface TodayTabProps {
  selectedDate: string;
  onSelectDate: (dateKey: string) => void;
  startDate: string;
  progressMap: Record<string, DailyProgress>;
  currentProgress: DailyProgress;
  onToggleMeal: (mealKey: MealKey) => void;
  onUpdateWater: (deltaMl: number) => void;
  onSetWater: (ml: number) => void;
  onToggleSunlight: () => void;
  onSetSunlightMinutes: (min: number) => void;
  onToggleWalk: () => void;
  onToggleWalkMeal: (meal: 'breakfast' | 'lunch' | 'dinner') => void;
  onOpenWeeklyPlan: () => void;
  onQuickCheckFood: (mealSlot: MealKey) => void;
  onOpenWalkTab: () => void;
}

const MEAL_ORDER: MealKey[] = ['breakfast', 'lunch', 'evening', 'dinner'];
const SUN_OPTIONS = [10, 15, 20, 30];

export const TodayTab: React.FC<TodayTabProps> = ({
  selectedDate,
  onSelectDate,
  startDate,
  progressMap,
  currentProgress,
  onToggleMeal,
  onUpdateWater,
  onSetWater,
  onToggleSunlight,
  onSetSunlightMinutes,
  onToggleWalk,
  onToggleWalkMeal,
  onOpenWeeklyPlan,
  onQuickCheckFood,
  onOpenWalkTab,
}) => {
  const [showFullGrid, setShowFullGrid] = useState(false);
  const stripRef = useRef<HTMLDivElement>(null);

  const todayKey = toDateKey(new Date());
  const plan = useMemo(() => getMealPlanForDate(selectedDate), [selectedDate]);
  const score = useMemo(() => getDayCompletionScore(currentProgress), [currentProgress]);
  const cycleStats = useMemo(
    () => computeCycleStats(startDate, progressMap),
    [startDate, progressMap],
  );

  const dayIndex = diffDays(startDate, selectedDate) + 1;
  const isInCycle = dayIndex >= 1 && dayIndex <= 30;
  const isToday = selectedDate === todayKey;

  const thirtyDays = useMemo(() => {
    return Array.from({ length: 30 }, (_, idx) => {
      const dk = addDays(startDate, idx);
      const entry = progressMap[dk];
      const pct = entry ? getDayCompletionScore(entry).percent : 0;
      return {
        num: idx + 1,
        dateKey: dk,
        dayShort: getMealPlanForDate(dk).shortLabel,
        dateShort: formatShortDate(dk),
        pct,
        isToday: dk === todayKey,
        isSelected: dk === selectedDate,
      };
    });
  }, [startDate, progressMap, todayKey, selectedDate]);

  const waterPct = Math.min(
    100,
    Math.round((currentProgress.waterMl / USER_PROFILE.dailyWaterTargetMl) * 100),
  );
  const totalGlasses = 12; // 12 x 250ml = 3L
  const filledGlasses = Math.min(totalGlasses, Math.round(currentProgress.waterMl / 250));
  const waterGoalMet = currentProgress.waterMl >= USER_PROFILE.dailyWaterTargetMl;
  const sunMet =
    currentProgress.sunlightDone ||
    currentProgress.sunlightMinutes >= USER_PROFILE.sunlightTargetMin;
  const walkMet =
    currentProgress.walkDone || currentProgress.walkMinutes >= USER_PROFILE.walkTargetMin;

  const ringRadius = 26;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringDashOffset = ringCircumference * (1 - score.percent / 100);

  return (
    <div className="space-y-5 animate-fade-up">
      {/* Daily Summary & 30-Day Progress Card */}
      <section className="rounded-2xl border border-[#23272B] bg-[#111315] p-4 sm:p-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center rounded-full bg-[#0E241C] px-2.5 py-0.5 text-xs font-semibold text-[#6EE7B7]">
                {isInCycle ? `Day ${dayIndex} of 30` : '30-Day Plan'}
              </span>
              {cycleStats.currentStreak > 0 && (
                <span className="inline-flex items-center gap-1 rounded-full bg-[#271C08] px-2.5 py-0.5 text-xs font-semibold text-[#FCD34D]">
                  <Flame className="h-3 w-3" />
                  {cycleStats.currentStreak}d streak
                </span>
              )}
              {!isToday && (
                <button
                  type="button"
                  onClick={() => onSelectDate(todayKey)}
                  className="rounded-full border border-[#1F5441] bg-[#0E241C] px-2.5 py-0.5 text-xs font-medium text-[#6EE7B7] transition hover:bg-[#143328]"
                >
                  Jump to Today
                </button>
              )}
            </div>

            <div className="mt-2 flex items-center gap-2">
              <button
                type="button"
                aria-label="Previous day"
                onClick={() => onSelectDate(addDays(selectedDate, -1))}
                className="flex h-8 w-8 items-center justify-center rounded-full border border-[#23272B] bg-[#1A1D20] text-[#9CA6A2] transition hover:border-[#32383D] hover:text-[#F4F5F6]"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <div>
                <h2 className="text-lg font-bold tracking-tight text-[#F4F5F6] sm:text-xl">
                  {plan.day}&apos;s Plan
                </h2>
                <p className="text-xs font-medium text-[#9CA6A2]">
                  {formatReadableDate(selectedDate)}
                  {isToday ? ' · Today' : ''}
                </p>
              </div>
              <button
                type="button"
                aria-label="Next day"
                onClick={() => onSelectDate(addDays(selectedDate, 1))}
                className="flex h-8 w-8 items-center justify-center rounded-full border border-[#23272B] bg-[#1A1D20] text-[#9CA6A2] transition hover:border-[#32383D] hover:text-[#F4F5F6]"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
            {plan.note && (
              <p className="mt-2 text-xs text-[#9CA6A2]">{plan.note}</p>
            )}
          </div>

          {/* Progress Ring */}
          <div className="flex items-center gap-3">
            <div className="relative h-16 w-16 shrink-0">
              <svg className="h-16 w-16 -rotate-90" viewBox="0 0 64 64" aria-hidden="true">
                <circle
                  cx="32"
                  cy="32"
                  r={ringRadius}
                  fill="none"
                  stroke="#1F2428"
                  strokeWidth="6"
                />
                <circle
                  cx="32"
                  cy="32"
                  r={ringRadius}
                  fill="none"
                  stroke="#10B981"
                  strokeWidth="6"
                  strokeLinecap="round"
                  strokeDasharray={ringCircumference}
                  strokeDashoffset={ringDashOffset}
                  className="transition-all duration-300"
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center tabular-nums">
                <span className="text-sm font-bold leading-none text-[#F4F5F6]">
                  {score.percent}%
                </span>
              </div>
            </div>
            <div className="text-right text-xs tabular-nums">
              <div className="font-semibold text-[#F4F5F6]">
                {score.completed}/{score.total} done
              </div>
              <div className="text-[#9CA6A2]">
                {score.mealsDone}/4 meals
              </div>
            </div>
          </div>
        </div>

        {/* 30-Day Tracker Strip */}
        <div className="mt-4 border-t border-[#23272B] pt-3">
          <div className="mb-2 flex items-center justify-between">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-[#9CA6A2]">
              <CalendarDays className="h-3.5 w-3.5 text-[#34D399]" />
              <span>30-Day Tracker</span>
              <span className="font-normal text-[#6E7874]">
                · {cycleStats.daysTracked} active {cycleStats.daysTracked === 1 ? 'day' : 'days'}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onOpenWeeklyPlan}
                className="text-xs font-semibold text-[#34D399] transition hover:text-[#6EE7B7] hover:underline"
              >
                7-Day Menu
              </button>
              <button
                type="button"
                onClick={() => setShowFullGrid((v) => !v)}
                className="inline-flex items-center gap-0.5 rounded-lg bg-[#1A1D20] px-2 py-1 text-[11px] font-semibold text-[#F4F5F6] transition hover:bg-[#252A2E]"
              >
                {showFullGrid ? 'Compact' : 'All 30'}
                {showFullGrid ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
              </button>
            </div>
          </div>

          {showFullGrid ? (
            <div className="grid grid-cols-6 gap-1.5 sm:grid-cols-10">
              {thirtyDays.map((d) => {
                const bg =
                  d.pct === 100
                    ? 'bg-[#147C5B] text-white border-[#147C5B]'
                    : d.pct > 0
                      ? 'bg-[#0E241C] text-[#6EE7B7] border-[#1F5441]'
                      : 'bg-[#1A1D20] text-[#9CA6A2] border-[#23272B]';
                return (
                  <button
                    key={d.dateKey}
                    type="button"
                    onClick={() => onSelectDate(d.dateKey)}
                    title={`Day ${d.num} (${d.dateShort}) · ${d.pct}%`}
                    className={`flex flex-col items-center justify-center rounded-xl border py-1.5 text-center transition ${bg} ${
                      d.isSelected ? 'ring-2 ring-[#10B981] ring-offset-1 ring-offset-[#111315]' : 'hover:border-[#34D399]/50'
                    }`}
                  >
                    <span className="text-[11px] font-bold leading-none tabular-nums">
                      D{d.num}
                    </span>
                    <span className="mt-0.5 text-[9px] leading-none opacity-80">
                      {d.dayShort}
                    </span>
                  </button>
                );
              })}
            </div>
          ) : (
            <div
              ref={stripRef}
              className="no-scrollbar flex gap-1.5 overflow-x-auto pb-1"
            >
              {thirtyDays.map((d) => (
                <button
                  key={d.dateKey}
                  type="button"
                  onClick={() => onSelectDate(d.dateKey)}
                  className={`flex min-w-[46px] shrink-0 flex-col items-center rounded-xl border px-1.5 py-2 transition ${
                    d.isSelected
                      ? 'border-[#10B981] bg-[#147C5B] text-white shadow-sm'
                      : d.isToday
                        ? 'border-[#1F5441] bg-[#0E241C] text-[#6EE7B7]'
                        : 'border-[#23272B] bg-[#1A1D20] text-[#9CA6A2] hover:bg-[#22262A] hover:text-[#F4F5F6]'
                  }`}
                >
                  <span className="text-[10px] font-medium leading-none opacity-85">
                    {d.dayShort}
                  </span>
                  <span className="mt-1 text-xs font-bold leading-none tabular-nums">
                    D{d.num}
                  </span>
                  <span className="mt-1.5 flex gap-0.5">
                    <span
                      className={`h-1.5 w-1.5 rounded-full ${
                        d.pct === 100
                          ? d.isSelected
                            ? 'bg-white'
                            : 'bg-[#10B981]'
                          : d.pct > 0
                            ? d.isSelected
                              ? 'bg-[#A7F3D0]'
                              : 'bg-[#34D399]'
                            : d.isSelected
                              ? 'bg-white/30'
                              : 'bg-[#2E343A]'
                      }`}
                    />
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Main Content Grid: Meals + Daily Habits */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Meals Column */}
        <section className="space-y-3 lg:col-span-7">
          <div className="flex items-center justify-between px-0.5">
            <h3 className="flex items-center gap-2 text-sm font-bold tracking-tight text-[#F4F5F6]">
              <Utensils className="h-4 w-4 text-[#34D399]" />
              Kerala-Friendly Meals
            </h3>
            <span className="text-xs font-medium text-[#9CA6A2] tabular-nums">
              {score.mealsDone} of 4 completed
            </span>
          </div>

          <div className="space-y-2.5">
            {MEAL_ORDER.map((mealKey) => {
              const meta = MEAL_META[mealKey];
              const done = currentProgress.meals[mealKey];
              return (
                <div
                  key={mealKey}
                  className={`group rounded-2xl border p-4 transition-all ${
                    done
                      ? 'border-[#1F5441] bg-[#0D1E18]'
                      : 'border-[#23272B] bg-[#111315] hover:border-[#32383D]'
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <button
                      type="button"
                      role="checkbox"
                      aria-checked={done}
                      aria-label={`Mark ${meta.label} completed`}
                      onClick={() => onToggleMeal(mealKey)}
                      className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 transition ${
                        done
                          ? 'border-[#10B981] bg-[#10B981] text-[#051B14]'
                          : 'border-[#3C444A] bg-transparent hover:border-[#34D399]'
                      }`}
                    >
                      {done && <Check className="h-3.5 w-3.5 stroke-[3]" />}
                    </button>

                    <button
                      type="button"
                      onClick={() => onToggleMeal(mealKey)}
                      className="min-w-0 flex-1 text-left"
                    >
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                        <span
                          className={`text-sm font-bold ${
                            done ? 'text-[#6EE7B7]' : 'text-[#F4F5F6]'
                          }`}
                        >
                          {meta.label}
                        </span>
                        <span className="text-[11px] font-medium text-[#6E7874]">
                          {meta.timeHint}
                        </span>
                      </div>
                      <p
                        className={`mt-1 text-sm leading-relaxed ${
                          done ? 'text-[#6FA58E] line-through decoration-[#10B981]/40' : 'text-[#C8D0CC]'
                        }`}
                      >
                        {plan.meals[mealKey]}
                      </p>
                    </button>

                    <button
                      type="button"
                      onClick={() => onQuickCheckFood(mealKey)}
                      title={`Check ${meta.label} photo with Gemini`}
                      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-[#23272B] bg-[#1A1D20] text-[#9CA6A2] transition hover:border-[#1F5441] hover:bg-[#0E241C] hover:text-[#34D399]"
                    >
                      <Camera className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Daily Health Habits Column */}
        <section className="space-y-3 lg:col-span-5">
          <h3 className="flex items-center gap-2 px-0.5 text-sm font-bold tracking-tight text-[#F4F5F6]">
            Daily Health Targets
          </h3>

          {/* Water Tracker */}
          <div className="rounded-2xl border border-[#23272B] bg-[#111315] p-4">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <div
                  className={`flex h-9 w-9 items-center justify-center rounded-xl ${
                    waterGoalMet ? 'bg-[#147C5B] text-white' : 'bg-[#0E241C] text-[#34D399]'
                  }`}
                >
                  <Droplets className="h-5 w-5" />
                </div>
                <div>
                  <div className="text-sm font-bold text-[#F4F5F6]">Water Intake</div>
                  <div className="text-[11px] font-medium text-[#9CA6A2]">
                    Goal: 3.0 L · For Uric Acid (6.4)
                  </div>
                </div>
              </div>
              <div className="text-right tabular-nums">
                <span className="text-base font-extrabold text-[#F4F5F6]">
                  {(currentProgress.waterMl / 1000).toFixed(2).replace(/\.00$/, '.0')}L
                </span>
                <span className="text-xs font-medium text-[#6E7874]"> / 3L</span>
              </div>
            </div>

            <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-[#1A1D20]">
              <div
                className="h-full rounded-full bg-[#10B981] transition-all duration-300"
                style={{ width: `${waterPct}%` }}
              />
            </div>

            {/* 12 glass pills (250ml each) */}
            <div className="mt-3 grid grid-cols-12 gap-1" aria-label="250ml water glasses">
              {Array.from({ length: totalGlasses }, (_, idx) => {
                const filled = idx < filledGlasses;
                return (
                  <button
                    key={idx}
                    type="button"
                    title={`Set water to ${((idx + 1) * 0.25).toFixed(2)}L`}
                    onClick={() => onSetWater((idx + 1) * 250)}
                    className={`h-5 rounded-md transition ${
                      filled
                        ? 'bg-[#10B981] hover:bg-[#34D399]'
                        : 'bg-[#1E2226] hover:bg-[#2A3330]'
                    }`}
                  />
                );
              })}
            </div>

            <div className="mt-3 flex items-center gap-2">
              <button
                type="button"
                aria-label="Remove 250ml water"
                disabled={currentProgress.waterMl <= 0}
                onClick={() => onUpdateWater(-250)}
                className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#23272B] bg-[#1A1D20] text-[#9CA6A2] transition hover:bg-[#252A2E] hover:text-[#F4F5F6] disabled:opacity-35"
              >
                <Minus className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => onUpdateWater(250)}
                className="flex flex-1 items-center justify-center gap-1 rounded-xl bg-[#0E241C] py-2 text-xs font-bold text-[#6EE7B7] transition hover:bg-[#143328]"
              >
                <Plus className="h-3.5 w-3.5" />
                250 ml
              </button>
              <button
                type="button"
                onClick={() => onUpdateWater(500)}
                className="flex flex-1 items-center justify-center gap-1 rounded-xl bg-[#147C5B] py-2 text-xs font-bold text-white transition hover:bg-[#18916B]"
              >
                <Plus className="h-3.5 w-3.5" />
                500 ml
              </button>
            </div>
          </div>

          {/* Sunlight Tracker */}
          <div
            className={`rounded-2xl border p-4 transition ${
              sunMet ? 'border-[#1F5441] bg-[#0D1E18]' : 'border-[#23272B] bg-[#111315]'
            }`}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div
                  className={`flex h-9 w-9 items-center justify-center rounded-xl ${
                    sunMet ? 'bg-[#D97706] text-white' : 'bg-[#271C08] text-[#FBBF24]'
                  }`}
                >
                  <Sun className="h-5 w-5" />
                </div>
                <div>
                  <div className="text-sm font-bold text-[#F4F5F6]">Midday Sunlight</div>
                  <div className="text-[11px] font-medium text-[#9CA6A2]">
                    15–20 min · For Vitamin D (28.4)
                  </div>
                </div>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={sunMet}
                onClick={onToggleSunlight}
                className={`rounded-full px-3 py-1.5 text-xs font-bold transition ${
                  sunMet
                    ? 'bg-[#147C5B] text-white'
                    : 'border border-[#2D3238] bg-[#1A1D20] text-[#F4F5F6] hover:bg-[#252A2E]'
                }`}
              >
                {sunMet ? 'Done ✓' : 'Mark Done'}
              </button>
            </div>
            <div className="mt-3 flex flex-wrap gap-1.5">
              {SUN_OPTIONS.map((min) => {
                const active = currentProgress.sunlightMinutes === min;
                return (
                  <button
                    key={min}
                    type="button"
                    onClick={() => onSetSunlightMinutes(min)}
                    className={`rounded-lg px-2.5 py-1 text-xs font-semibold tabular-nums transition ${
                      active
                        ? 'bg-[#D97706] text-white'
                        : 'bg-[#1A1D20] text-[#9CA6A2] hover:bg-[#252A2E] hover:text-[#F4F5F6]'
                    }`}
                  >
                    {min} min
                  </button>
                );
              })}
            </div>
          </div>

          {/* Post-meal Walk Tracker */}
          <div
            className={`rounded-2xl border p-4 transition ${
              walkMet ? 'border-[#1F5441] bg-[#0D1E18]' : 'border-[#23272B] bg-[#111315]'
            }`}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div
                  className={`flex h-9 w-9 items-center justify-center rounded-xl ${
                    walkMet ? 'bg-[#147C5B] text-white' : 'bg-[#0E241C] text-[#34D399]'
                  }`}
                >
                  <Footprints className="h-5 w-5" />
                </div>
                <div>
                  <div className="text-sm font-bold text-[#F4F5F6]">Post-Meal Walk</div>
                  <div className="text-[11px] font-medium text-[#9CA6A2]">
                    10–15 min · For HbA1c (5.6%)
                  </div>
                </div>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={walkMet}
                onClick={onToggleWalk}
                className={`rounded-full px-3 py-1.5 text-xs font-bold transition ${
                  walkMet
                    ? 'bg-[#147C5B] text-white'
                    : 'border border-[#2D3238] bg-[#1A1D20] text-[#F4F5F6] hover:bg-[#252A2E]'
                }`}
              >
                {walkMet ? 'Done ✓' : 'Mark Done'}
              </button>
            </div>
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="mr-1 text-[11px] font-medium text-[#6E7874]">After:</span>
                {(['breakfast', 'lunch', 'dinner'] as const).map((slot) => {
                  const active = Boolean(currentProgress.walkMeals?.[slot]);
                  return (
                    <button
                      key={slot}
                      type="button"
                      onClick={() => onToggleWalkMeal(slot)}
                      className={`rounded-lg px-2.5 py-1 text-xs font-semibold capitalize transition ${
                        active
                          ? 'bg-[#147C5B] text-white'
                          : 'bg-[#1A1D20] text-[#9CA6A2] hover:bg-[#252A2E] hover:text-[#F4F5F6]'
                      }`}
                    >
                      {active ? '✓ ' : ''}
                      {slot}
                    </button>
                  );
                })}
              </div>
              <button
                type="button"
                onClick={onOpenWalkTab}
                className="inline-flex items-center gap-1 rounded-lg bg-[#0E241C] px-2.5 py-1 text-[11px] font-bold text-[#6EE7B7] transition hover:bg-[#143328]"
              >
                Track / Watch →
              </button>
            </div>
            {(currentProgress.watchMetrics?.steps || currentProgress.watchMetrics?.heartRateLatestBpm || (currentProgress.walkSessions?.length ?? 0) > 0) && (
              <div className="mt-2.5 flex flex-wrap gap-x-3 gap-y-1 border-t border-[#23272B] pt-2 text-[11px] text-[#9CA6A2] tabular-nums">
                {currentProgress.watchMetrics?.steps ? (
                  <span>
                    <strong className="text-[#F4F5F6]">{currentProgress.watchMetrics.steps.toLocaleString()}</strong> steps
                  </span>
                ) : null}
                {currentProgress.watchMetrics?.heartRateLatestBpm ? (
                  <span>
                    <strong className="text-[#FCA5A5]">{currentProgress.watchMetrics.heartRateLatestBpm}</strong> BPM
                  </span>
                ) : null}
                {currentProgress.watchMetrics?.spo2LatestPct ? (
                  <span>
                    SpO2 <strong className="text-[#93C5FD]">{Math.round(currentProgress.watchMetrics.spo2LatestPct)}%</strong>
                  </span>
                ) : null}
                {(currentProgress.walkSessions?.length ?? 0) > 0 && (
                  <span>
                    <strong className="text-[#6EE7B7]">{currentProgress.walkSessions!.length}</strong> logged walk{currentProgress.walkSessions!.length === 1 ? '' : 's'}
                  </span>
                )}
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
};
