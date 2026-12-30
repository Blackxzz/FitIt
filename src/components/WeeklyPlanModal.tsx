import React from 'react';
import { X } from 'lucide-react';
import { MEAL_META, WEEKLY_DIET_PLAN } from '../data/healthData';
import type { DayOfWeek, MealKey } from '../types';

interface WeeklyPlanModalProps {
  open: boolean;
  activeDay: DayOfWeek;
  onClose: () => void;
}

const MEALS: MealKey[] = ['breakfast', 'lunch', 'evening', 'dinner'];

export const WeeklyPlanModal: React.FC<WeeklyPlanModalProps> = ({
  open,
  activeDay,
  onClose,
}) => {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/75 p-0 backdrop-blur-[3px] sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="weekly-plan-title"
      onClick={onClose}
    >
      <div
        className="flex max-h-[85dvh] w-full max-w-2xl flex-col rounded-t-3xl border border-[#23272B] bg-[#111315] shadow-2xl sm:rounded-3xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-[#23272B] px-5 py-4">
          <div>
            <h2 id="weekly-plan-title" className="text-base font-bold text-[#F4F5F6]">
              7-Day Kerala-Friendly Diet Plan
            </h2>
            <p className="text-xs text-[#9CA6A2]">
              Repeats cleanly across your 30-day cycle
            </p>
          </div>
          <button
            type="button"
            aria-label="Close weekly plan"
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-full bg-[#1A1D20] text-[#9CA6A2] hover:bg-[#252A2E] hover:text-[#F4F5F6]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 space-y-3 overflow-y-auto p-5">
          {WEEKLY_DIET_PLAN.map((plan) => {
            const isCurrent = plan.day === activeDay;
            return (
              <div
                key={plan.day}
                className={`rounded-2xl border p-4 ${
                  isCurrent
                    ? 'border-[#1F5441] bg-[#0D1E18]'
                    : 'border-[#23272B] bg-[#16191C]'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-sm font-bold text-[#F4F5F6]">{plan.day}</h3>
                  {isCurrent && (
                    <span className="rounded-full bg-[#147C5B] px-2 py-0.5 text-[10px] font-bold text-white">
                      Selected Day
                    </span>
                  )}
                </div>
                <dl className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {MEALS.map((mealKey) => (
                    <div key={mealKey} className="rounded-xl border border-white/5 bg-black/35 p-2.5">
                      <dt className="text-[10px] font-bold uppercase tracking-wide text-[#34D399]">
                        {MEAL_META[mealKey].label}
                      </dt>
                      <dd className="mt-0.5 text-xs leading-relaxed text-[#C8D0CC]">
                        {plan.meals[mealKey]}
                      </dd>
                    </div>
                  ))}
                </dl>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
