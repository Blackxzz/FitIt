import React, { useMemo } from 'react';
import {
  Activity,
  Ban,
  Calendar,
  CheckCircle2,
  Droplets,
  Footprints,
  Sun,
  User,
} from 'lucide-react';
import {
  EMPHASIZE_FOODS,
  LAB_MARKERS,
  LIMIT_FOODS,
  USER_PROFILE,
} from '../data/healthData';
import type { DailyProgress, LabMarker } from '../types';
import { computeCycleStats } from '../utils/storage';

interface LabsTabProps {
  startDate: string;
  progressMap: Record<string, DailyProgress>;
}

function LabRangeBar({ marker }: { marker: LabMarker }) {
  const span = marker.rangeMax - marker.rangeMin;
  const clampPct = (val: number) => Math.max(0, Math.min(100, ((val - marker.rangeMin) / span) * 100));

  const optimalLeft = clampPct(marker.optimalMin);
  const optimalWidth = clampPct(marker.optimalMax) - optimalLeft;
  const valuePct = clampPct(marker.value);

  const borderlineLeft = marker.borderlineZone ? clampPct(marker.borderlineZone.min) : 0;
  const borderlineWidth = marker.borderlineZone
    ? clampPct(marker.borderlineZone.max) - borderlineLeft
    : 0;

  return (
    <div className="mt-3">
      <div className="relative h-2.5 w-full overflow-hidden rounded-full bg-[#1E2226]">
        {/* Optimal range band */}
        <div
          className="absolute inset-y-0 bg-[#14533E]"
          style={{ left: `${optimalLeft}%`, width: `${optimalWidth}%` }}
        />
        {/* Borderline band if applicable */}
        {marker.borderlineZone && (
          <div
            className="absolute inset-y-0 bg-[#8A5D0E]"
            style={{ left: `${borderlineLeft}%`, width: `${borderlineWidth}%` }}
          />
        )}
        {/* Marker pin */}
        <div
          className={`absolute top-1/2 h-4 w-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full ring-2 ring-[#111315] ${
            marker.status === 'normal' ? 'bg-[#34D399]' : 'bg-[#FBBF24]'
          }`}
          style={{ left: `${valuePct}%` }}
        />
      </div>
      <div className="mt-1.5 flex items-center justify-between text-[10px] font-medium text-[#6E7874] tabular-nums">
        <span>{marker.rangeMin}</span>
        <span>{marker.referenceLabel}</span>
        <span>{marker.rangeMax}</span>
      </div>
    </div>
  );
}

export const LabsTab: React.FC<LabsTabProps> = ({ startDate, progressMap }) => {
  const stats = useMemo(
    () => computeCycleStats(startDate, progressMap),
    [startDate, progressMap],
  );

  const normalCount = LAB_MARKERS.filter((m) => m.status === 'normal').length;
  const watchCount = LAB_MARKERS.length - normalCount;

  return (
    <div className="space-y-5 animate-fade-up">
      {/* Patient Profile Summary Banner */}
      <section className="rounded-2xl border border-[#23272B] bg-[#111315] p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#147C5B] text-white">
              <User className="h-6 w-6" />
            </div>
            <div>
              <h2 className="text-lg font-bold tracking-tight text-[#F4F5F6]">
                {USER_PROFILE.name}
              </h2>
              <p className="flex flex-wrap items-center gap-x-2 text-xs text-[#9CA6A2]">
                <span>
                  {USER_PROFILE.age}Y · {USER_PROFILE.sex}
                </span>
                <span className="inline-flex items-center gap-1">
                  <Calendar className="h-3 w-3" />
                  Tested {USER_PROFILE.testDate}
                </span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 tabular-nums">
            <div className="rounded-xl border border-[#1F5441] bg-[#0E241C] px-3 py-2 text-center">
              <div className="text-base font-extrabold leading-none text-[#34D399]">
                {normalCount}
              </div>
              <div className="mt-1 text-[10px] font-semibold text-[#6EE7B7]">Normal</div>
            </div>
            <div className="rounded-xl border border-[#6B4A10] bg-[#271C08] px-3 py-2 text-center">
              <div className="text-base font-extrabold leading-none text-[#FBBF24]">
                {watchCount}
              </div>
              <div className="mt-1 text-[10px] font-semibold text-[#FCD34D]">Watch</div>
            </div>
          </div>
        </div>

        {/* Live 30-day adherence stats */}
        <div className="mt-4 grid grid-cols-2 gap-2.5 border-t border-[#23272B] pt-4 sm:grid-cols-4">
          <div className="rounded-xl bg-[#16191C] p-3">
            <div className="flex items-center gap-1.5 text-[11px] font-medium text-[#9CA6A2]">
              <Activity className="h-3.5 w-3.5 text-[#34D399]" />
              Meal Adherence
            </div>
            <div className="mt-1 text-lg font-extrabold text-[#F4F5F6] tabular-nums">
              {stats.mealAdherencePct}%
            </div>
          </div>
          <div className="rounded-xl bg-[#16191C] p-3">
            <div className="flex items-center gap-1.5 text-[11px] font-medium text-[#9CA6A2]">
              <Droplets className="h-3.5 w-3.5 text-[#34D399]" />
              Avg Water
            </div>
            <div className="mt-1 text-lg font-extrabold text-[#F4F5F6] tabular-nums">
              {stats.avgWaterL}L
            </div>
          </div>
          <div className="rounded-xl bg-[#16191C] p-3">
            <div className="flex items-center gap-1.5 text-[11px] font-medium text-[#9CA6A2]">
              <Sun className="h-3.5 w-3.5 text-[#FBBF24]" />
              Sunlight Days
            </div>
            <div className="mt-1 text-lg font-extrabold text-[#F4F5F6] tabular-nums">
              {stats.sunlightDays}
            </div>
          </div>
          <div className="rounded-xl bg-[#16191C] p-3">
            <div className="flex items-center gap-1.5 text-[11px] font-medium text-[#9CA6A2]">
              <Footprints className="h-3.5 w-3.5 text-[#34D399]" />
              Walk Days
            </div>
            <div className="mt-1 text-lg font-extrabold text-[#F4F5F6] tabular-nums">
              {stats.walkDays}
            </div>
          </div>
        </div>
      </section>

      {/* 5 Biomarker Cards */}
      <section className="grid grid-cols-1 gap-3.5 md:grid-cols-2">
        {LAB_MARKERS.map((marker) => {
          const isWatch = marker.status !== 'normal';
          return (
            <article
              key={marker.id}
              className="rounded-2xl border border-[#23272B] bg-[#111315] p-4 transition hover:border-[#32383D] sm:p-5"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="text-sm font-bold text-[#F4F5F6]">{marker.name}</h3>
                  {marker.subValue && (
                    <p className="mt-0.5 text-[11px] font-medium text-[#9CA6A2] tabular-nums">
                      {marker.subValue}
                    </p>
                  )}
                </div>
                <span
                  className={`shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                    isWatch
                      ? 'bg-[#271C08] text-[#FCD34D]'
                      : 'bg-[#0E241C] text-[#6EE7B7]'
                  }`}
                >
                  {marker.statusLabel}
                </span>
              </div>

              <div className="mt-2.5 flex items-baseline gap-1.5 tabular-nums">
                <span className="text-2xl font-extrabold tracking-tight text-[#F4F5F6]">
                  {marker.value}
                </span>
                <span className="text-xs font-semibold text-[#9CA6A2]">{marker.unit}</span>
              </div>

              <LabRangeBar marker={marker} />

              <p className="mt-3 text-xs font-semibold text-[#6EE7B7]">{marker.goal}</p>
              <ul className="mt-1.5 space-y-1 text-xs leading-relaxed text-[#9CA6A2]">
                {marker.guidance.map((g, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-[#34D399]" />
                    <span>{g}</span>
                  </li>
                ))}
              </ul>
            </article>
          );
        })}
      </section>

      {/* Food Guidelines Split */}
      <section className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div className="rounded-2xl border border-[#1F5441] bg-[#0C1F18] p-4 sm:p-5">
          <h3 className="flex items-center gap-2 text-sm font-bold text-[#6EE7B7]">
            <CheckCircle2 className="h-4 w-4 text-[#34D399]" />
            Prioritize Daily
          </h3>
          <div className="mt-3 space-y-2">
            {EMPHASIZE_FOODS.map((item) => (
              <div
                key={item.label}
                className="flex items-center justify-between gap-2 rounded-xl border border-white/5 bg-black/30 px-3 py-2 text-xs"
              >
                <span className="font-semibold text-[#F4F5F6]">{item.label}</span>
                <span className="shrink-0 text-[11px] font-medium text-[#34D399]">
                  {item.reason}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-2xl border border-[#6E2329] bg-[#210E11] p-4 sm:p-5">
          <h3 className="flex items-center gap-2 text-sm font-bold text-[#FCA5A5]">
            <Ban className="h-4 w-4 text-[#F87171]" />
            Limit or Avoid
          </h3>
          <div className="mt-3 space-y-2">
            {LIMIT_FOODS.map((item) => (
              <div
                key={item.label}
                className="flex items-center justify-between gap-2 rounded-xl border border-white/5 bg-black/30 px-3 py-2 text-xs"
              >
                <span className="font-semibold text-[#F4F5F6]">{item.label}</span>
                <span className="shrink-0 text-[11px] font-medium text-[#F87171]">
                  {item.reason}
                </span>
              </div>
            ))}
          </div>
        </div>
      </section>

      <p className="text-center text-[11px] text-[#6E7874]">
        This companion tracks personal nutrition goals from Noel&apos;s 19-Dec-2026 lab report and is not a substitute for medical advice.
      </p>
    </div>
  );
};
