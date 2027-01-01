import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Activity,
  ChevronDown,
  ChevronUp,
  Droplets,
  ExternalLink,
  Flame,
  Footprints,
  HeartPulse,
  MapPin,
  Pause,
  PencilLine,
  Play,
  RefreshCw,
  Settings2,
  Square,
  Timer,
  Trash2,
  Watch,
} from 'lucide-react';
import {
  checkHealthPermissions,
  formatSourcePackage,
  getHealthAvailability,
  isNativeAndroid,
  openBoatCrestApp,
  openHealthConnectSettings,
  readHealthMetrics,
  requestHealthPermissions,
  type HealthAvailability,
  type PermissionStatus,
} from '../services/healthConnect';
import type { DailyProgress, WalkSession, WatchMetrics } from '../types';
import {
  estimateCaloriesFromWalk,
  estimateStepsFromDistance,
  formatDistance,
  formatPace,
  formatTimer,
  haversineMeters,
} from '../utils/walk';

interface WalkTabProps {
  selectedDate: string;
  currentProgress: DailyProgress;
  onSaveWalkSession: (session: WalkSession) => void;
  onDeleteWalkSession: (id: string) => void;
  onSaveWatchMetrics: (metrics: WatchMetrics) => void;
}

const TARGET_WALK_SEC = 10 * 60; // 10 min target
const WALK_SLOTS: Array<{ id: 'breakfast' | 'lunch' | 'dinner' | 'any'; label: string }> = [
  { id: 'breakfast', label: 'After Breakfast' },
  { id: 'lunch', label: 'After Lunch' },
  { id: 'dinner', label: 'After Dinner' },
  { id: 'any', label: 'Any Walk' },
];

export const WalkTab: React.FC<WalkTabProps> = ({
  selectedDate,
  currentProgress,
  onSaveWalkSession,
  onDeleteWalkSession,
  onSaveWatchMetrics,
}) => {
  // Live walk session state
  const [status, setStatus] = useState<'idle' | 'running' | 'paused'>('idle');
  const [mealSlot, setMealSlot] = useState<'breakfast' | 'lunch' | 'dinner' | 'any'>('lunch');
  const [elapsedSec, setElapsedSec] = useState(0);
  const [distanceMeters, setDistanceMeters] = useState(0);
  const [motionSteps, setMotionSteps] = useState(0);
  const [gpsStatus, setGpsStatus] = useState<'off' | 'searching' | 'locked' | 'denied' | 'unsupported'>('off');
  const [startedAtIso, setStartedAtIso] = useState<string>('');
  const [walkNotice, setWalkNotice] = useState<string | null>(null);

  // Health Connect & boAt Watch state
  const nativeAndroid = isNativeAndroid();
  const [hcAvailability, setHcAvailability] = useState<HealthAvailability>(nativeAndroid ? 'unavailable' : 'web');
  const [hcPerms, setHcPerms] = useState<PermissionStatus | null>(null);
  const [syncing, setSyncing] = useState(false);
  const [syncError, setSyncError] = useState<string | null>(null);
  const [showSetupGuide, setShowSetupGuide] = useState(false);
  const [showManualForm, setShowManualForm] = useState(false);

  // Manual watch entry fields
  const existingMetrics = currentProgress.watchMetrics;
  const [manualHr, setManualHr] = useState(existingMetrics?.heartRateLatestBpm?.toString() ?? '');
  const [manualSpo2, setManualSpo2] = useState(existingMetrics?.spo2LatestPct?.toString() ?? '');
  const [manualSteps, setManualSteps] = useState(existingMetrics?.steps ? String(existingMetrics.steps) : '');
  const [manualCalories, setManualCalories] = useState(
    existingMetrics?.caloriesKcal ? String(Math.round(existingMetrics.caloriesKcal)) : '',
  );
  const [manualActiveMin, setManualActiveMin] = useState(
    existingMetrics?.exerciseMinutes ? String(existingMetrics.exerciseMinutes) : '',
  );

  // Refs for sensors
  const lastCoordsRef = useRef<{ lat: number; lon: number } | null>(null);
  const watchIdRef = useRef<number | null>(null);
  const lastStepTimeRef = useRef<number>(0);

  const stopSensors = useCallback(() => {
    if (watchIdRef.current !== null && 'geolocation' in navigator) {
      navigator.geolocation.clearWatch(watchIdRef.current);
      watchIdRef.current = null;
    }
  }, []);

  // Load Health Connect status on mount (Android only)
  useEffect(() => {
    if (!nativeAndroid) return;
    let active = true;
    (async () => {
      const avail = await getHealthAvailability();
      if (!active) return;
      setHcAvailability(avail);
      if (avail === 'available') {
        try {
          const p = await checkHealthPermissions();
          if (active) setHcPerms(p);
        } catch {
          // ignore
        }
      }
    })();
    return () => {
      active = false;
    };
  }, [nativeAndroid]);

  // Keep manual form defaults aligned when switching selected date or syncing
  useEffect(() => {
    const m = currentProgress.watchMetrics;
    setManualHr(m?.heartRateLatestBpm?.toString() ?? '');
    setManualSpo2(m?.spo2LatestPct?.toString() ?? '');
    setManualSteps(m?.steps ? String(m.steps) : '');
    setManualCalories(m?.caloriesKcal ? String(Math.round(m.caloriesKcal)) : '');
    setManualActiveMin(m?.exerciseMinutes ? String(m.exerciseMinutes) : '');
  }, [selectedDate, currentProgress.watchMetrics]);

  // Elapsed timer tick
  useEffect(() => {
    if (status !== 'running') return;
    const id = window.setInterval(() => {
      setElapsedSec((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(id);
  }, [status]);

  // GPS live distance tracking
  useEffect(() => {
    if (status !== 'running') {
      stopSensors();
      return;
    }

    if (!('geolocation' in navigator)) {
      setGpsStatus('unsupported');
      return;
    }

    setGpsStatus('searching');
    const id = navigator.geolocation.watchPosition(
      (pos) => {
        const { latitude, longitude, accuracy } = pos.coords;
        if (accuracy && accuracy > 35) return; // Skip noisy fixes
        setGpsStatus('locked');
        if (lastCoordsRef.current) {
          const delta = haversineMeters(
            lastCoordsRef.current.lat,
            lastCoordsRef.current.lon,
            latitude,
            longitude,
          );
          if (delta >= 2.5 && delta < 40) {
            setDistanceMeters((prev) => prev + delta);
            lastCoordsRef.current = { lat: latitude, lon: longitude };
          }
        } else {
          lastCoordsRef.current = { lat: latitude, lon: longitude };
        }
      },
      (err) => {
        if (err.code === err.PERMISSION_DENIED) {
          setGpsStatus('denied');
        } else {
          setGpsStatus('searching');
        }
      },
      { enableHighAccuracy: true, maximumAge: 2000, timeout: 10000 },
    );
    watchIdRef.current = id;

    return () => stopSensors();
  }, [status, stopSensors]);

  // Accelerometer step detection (helpful for indoor walks)
  useEffect(() => {
    if (status !== 'running' || typeof window === 'undefined' || !('DeviceMotionEvent' in window)) {
      return;
    }

    const handleMotion = (event: DeviceMotionEvent) => {
      const acc = event.accelerationIncludingGravity;
      if (!acc || acc.x === null || acc.y === null || acc.z === null) return;
      const magnitude = Math.sqrt(acc.x * acc.x + acc.y * acc.y + acc.z * acc.z);
      const now = Date.now();
      // Simple walking peak threshold (~11.8 m/s² vs 9.8 gravity) with 350ms debounce
      if (magnitude > 11.8 && now - lastStepTimeRef.current > 350) {
        lastStepTimeRef.current = now;
        setMotionSteps((prev) => prev + 1);
      }
    };

    window.addEventListener('devicemotion', handleMotion);
    return () => window.removeEventListener('devicemotion', handleMotion);
  }, [status]);

  const gpsSteps = estimateStepsFromDistance(distanceMeters);
  const liveSteps = Math.max(motionSteps, gpsSteps);
  const liveCalories = estimateCaloriesFromWalk(liveSteps, distanceMeters);
  const ringRadius = 42;
  const ringCirc = 2 * Math.PI * ringRadius;
  const ringPct = Math.min(1, elapsedSec / TARGET_WALK_SEC);
  const ringOffset = ringCirc * (1 - ringPct);

  const handleStart = () => {
    setWalkNotice(null);
    if (status === 'idle') {
      setElapsedSec(0);
      setDistanceMeters(0);
      setMotionSteps(0);
      lastCoordsRef.current = null;
      setStartedAtIso(new Date().toISOString());
    }
    setStatus('running');
  };

  const handlePause = () => {
    setStatus('paused');
    lastCoordsRef.current = null;
  };

  const handleFinish = () => {
    stopSensors();
    const finalSec = elapsedSec;
    if (finalSec < 15) {
      setStatus('idle');
      setElapsedSec(0);
      setDistanceMeters(0);
      setMotionSteps(0);
      setGpsStatus('off');
      setWalkNotice('Walk was under 15 seconds, so it was discarded.');
      return;
    }

    const session: WalkSession = {
      id: `w-${Date.now()}`,
      date: selectedDate,
      mealSlot,
      startedAt: startedAtIso || new Date().toISOString(),
      durationSec: finalSec,
      distanceMeters: Math.round(distanceMeters),
      steps: liveSteps,
      caloriesKcal: liveCalories,
      mode: gpsStatus === 'locked' ? 'gps' : motionSteps > 0 ? 'motion' : 'timer',
      avgHrBpm: currentProgress.watchMetrics?.heartRateLatestBpm,
    };

    onSaveWalkSession(session);
    setStatus('idle');
    setElapsedSec(0);
    setDistanceMeters(0);
    setMotionSteps(0);
    setGpsStatus('off');
    lastCoordsRef.current = null;
    const mins = Math.max(1, Math.round(finalSec / 60));
    setWalkNotice(`Saved ${mins} min walk${mealSlot !== 'any' ? ` (${mealSlot})` : ''} & updated Today's tracker!`);
  };

  const handleSyncHealthConnect = async () => {
    setSyncError(null);
    setSyncing(true);
    try {
      let perms = await checkHealthPermissions();
      if (!perms.hasAny) {
        perms = await requestHealthPermissions();
      }
      setHcPerms(perms);
      if (!perms.hasAny) {
        setSyncError('Grant at least one permission in Health Connect to sync boAt Watch data.');
        return;
      }
      const metrics = await readHealthMetrics(selectedDate);
      onSaveWatchMetrics(metrics);
    } catch (err) {
      setSyncError(err instanceof Error ? err.message : 'Failed to sync Health Connect.');
    } finally {
      setSyncing(false);
    }
  };

  const handleConnectPermissions = async () => {
    setSyncError(null);
    try {
      const perms = await requestHealthPermissions();
      setHcPerms(perms);
      if (perms.hasAny) {
        setSyncing(true);
        const metrics = await readHealthMetrics(selectedDate);
        onSaveWatchMetrics(metrics);
      }
    } catch (err) {
      setSyncError(err instanceof Error ? err.message : 'Could not open Health Connect permissions.');
    } finally {
      setSyncing(false);
    }
  };

  const handleSaveManual = (e: React.FormEvent) => {
    e.preventDefault();
    const hrVal = manualHr.trim() ? Number(manualHr) : undefined;
    const spo2Val = manualSpo2.trim() ? Number(manualSpo2) : undefined;
    const stepsVal = manualSteps.trim() ? Math.max(0, Math.round(Number(manualSteps))) : 0;
    const calVal = manualCalories.trim() ? Math.max(0, Math.round(Number(manualCalories))) : 0;
    const minVal = manualActiveMin.trim() ? Math.max(0, Math.round(Number(manualActiveMin))) : 0;

    onSaveWatchMetrics({
      date: selectedDate,
      steps: stepsVal,
      distanceMeters: currentProgress.watchMetrics?.distanceMeters || Math.round(stepsVal * 0.76),
      caloriesKcal: calVal || Math.round(stepsVal * 0.04),
      caloriesType: 'active',
      heartRateLatestBpm: Number.isFinite(hrVal) ? hrVal : undefined,
      heartRateAvgBpm: currentProgress.watchMetrics?.heartRateAvgBpm ?? (Number.isFinite(hrVal) ? hrVal : undefined),
      heartRateMinBpm: currentProgress.watchMetrics?.heartRateMinBpm,
      heartRateMaxBpm: currentProgress.watchMetrics?.heartRateMaxBpm,
      spo2LatestPct: Number.isFinite(spo2Val) ? spo2Val : undefined,
      exerciseMinutes: minVal,
      lastSyncedAt: new Date().toISOString(),
      sourcePackages: ['boAt Watch (manual)'],
      source: 'manual',
    });
    setShowManualForm(false);
  };

  const sessions = currentProgress.walkSessions ?? [];
  const metrics = currentProgress.watchMetrics;

  return (
    <div className="space-y-5 animate-fade-up">
      {/* Header */}
      <div>
        <h2 className="text-xl font-bold tracking-tight text-[#F4F5F6]">
          Walk &amp; boAt Watch
        </h2>
        <p className="text-xs text-[#9CA6A2]">
          Track live post-meal walks (10–15 min for HbA1c 5.6%) and sync heart rate, steps &amp; SpO2 via Health Connect.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Live Phone Walk Tracker */}
        <section className="rounded-2xl border border-[#23272B] bg-[#111315] p-4 sm:p-5 lg:col-span-6">
          <div className="flex items-center justify-between gap-2">
            <h3 className="flex items-center gap-2 text-sm font-bold text-[#F4F5F6]">
              <Footprints className="h-4 w-4 text-[#34D399]" />
              Live Phone Walk Tracker
            </h3>
            <span
              className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                gpsStatus === 'locked'
                  ? 'bg-[#0E241C] text-[#6EE7B7]'
                  : gpsStatus === 'denied'
                    ? 'bg-[#2A1215] text-[#FCA5A5]'
                    : gpsStatus === 'searching'
                      ? 'bg-[#271C08] text-[#FCD34D]'
                      : 'bg-[#1A1D20] text-[#9CA6A2]'
              }`}
            >
              <MapPin className="h-3 w-3" />
              {gpsStatus === 'locked'
                ? 'GPS Locked'
                : gpsStatus === 'searching'
                  ? 'Finding GPS...'
                  : gpsStatus === 'denied'
                    ? 'GPS Denied (Timer/Steps)'
                    : gpsStatus === 'unsupported'
                      ? 'Timer/Steps'
                      : 'Ready'}
            </span>
          </div>

          {/* Meal slot pills */}
          <div className="mt-3 flex flex-wrap gap-1.5">
            {WALK_SLOTS.map((slot) => (
              <button
                key={slot.id}
                type="button"
                disabled={status !== 'idle'}
                onClick={() => setMealSlot(slot.id)}
                className={`rounded-full px-2.5 py-1 text-[11px] font-semibold transition disabled:opacity-60 ${
                  mealSlot === slot.id
                    ? 'bg-[#147C5B] text-white'
                    : 'bg-[#1A1D20] text-[#9CA6A2] hover:bg-[#252A2E] hover:text-[#F4F5F6]'
                }`}
              >
                {slot.label}
              </button>
            ))}
          </div>

          {/* Timer Ring */}
          <div className="my-5 flex flex-col items-center">
            <div className="relative h-32 w-32">
              <svg className="h-32 w-32 -rotate-90" viewBox="0 0 100 100" aria-hidden="true">
                <circle
                  cx="50"
                  cy="50"
                  r={ringRadius}
                  fill="none"
                  stroke="#1F2428"
                  strokeWidth="7"
                />
                <circle
                  cx="50"
                  cy="50"
                  r={ringRadius}
                  fill="none"
                  stroke="#10B981"
                  strokeWidth="7"
                  strokeLinecap="round"
                  strokeDasharray={ringCirc}
                  strokeDashoffset={ringOffset}
                  className="transition-all duration-300"
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center tabular-nums">
                <span className="text-2xl font-extrabold tracking-tight text-[#F4F5F6]">
                  {formatTimer(elapsedSec)}
                </span>
                <span className="mt-0.5 text-[10px] font-medium text-[#9CA6A2]">
                  {elapsedSec >= TARGET_WALK_SEC ? 'Goal hit! ✓' : 'Target 10:00'}
                </span>
              </div>
            </div>
          </div>

          {/* Live Metrics Grid */}
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            <div className="rounded-xl bg-[#16191C] p-2.5 text-center">
              <div className="text-[10px] font-medium text-[#9CA6A2]">Distance</div>
              <div className="mt-0.5 text-sm font-extrabold text-[#F4F5F6] tabular-nums">
                {formatDistance(distanceMeters)}
              </div>
            </div>
            <div className="rounded-xl bg-[#16191C] p-2.5 text-center">
              <div className="text-[10px] font-medium text-[#9CA6A2]">Steps</div>
              <div className="mt-0.5 text-sm font-extrabold text-[#F4F5F6] tabular-nums">
                {liveSteps.toLocaleString()}
              </div>
            </div>
            <div className="rounded-xl bg-[#16191C] p-2.5 text-center">
              <div className="text-[10px] font-medium text-[#9CA6A2]">Pace</div>
              <div className="mt-0.5 text-sm font-extrabold text-[#F4F5F6] tabular-nums">
                {formatPace(distanceMeters, elapsedSec)}
              </div>
            </div>
            <div className="rounded-xl bg-[#16191C] p-2.5 text-center">
              <div className="text-[10px] font-medium text-[#9CA6A2]">Est. kcal</div>
              <div className="mt-0.5 text-sm font-extrabold text-[#F4F5F6] tabular-nums">
                {liveCalories}
              </div>
            </div>
          </div>

          {walkNotice && (
            <div className="mt-3 rounded-xl border border-[#1F5441] bg-[#0E241C] px-3 py-2 text-xs font-medium text-[#6EE7B7]">
              {walkNotice}
            </div>
          )}

          {/* Controls */}
          <div className="mt-4 flex gap-2.5">
            {status === 'idle' && (
              <button
                type="button"
                onClick={handleStart}
                className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-[#147C5B] py-3 text-sm font-bold text-white transition hover:bg-[#18916B]"
              >
                <Play className="h-4 w-4 fill-current" />
                Start Walk
              </button>
            )}
            {status === 'running' && (
              <>
                <button
                  type="button"
                  onClick={handlePause}
                  className="flex flex-1 items-center justify-center gap-2 rounded-xl border border-[#2E343A] bg-[#1A1D20] py-3 text-sm font-bold text-[#F4F5F6] transition hover:bg-[#252A2E]"
                >
                  <Pause className="h-4 w-4" />
                  Pause
                </button>
                <button
                  type="button"
                  onClick={handleFinish}
                  className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-[#147C5B] py-3 text-sm font-bold text-white transition hover:bg-[#18916B]"
                >
                  <Square className="h-3.5 w-3.5 fill-current" />
                  Finish &amp; Save
                </button>
              </>
            )}
            {status === 'paused' && (
              <>
                <button
                  type="button"
                  onClick={handleStart}
                  className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-[#147C5B] py-3 text-sm font-bold text-white transition hover:bg-[#18916B]"
                >
                  <Play className="h-4 w-4 fill-current" />
                  Resume
                </button>
                <button
                  type="button"
                  onClick={handleFinish}
                  className="flex flex-1 items-center justify-center gap-2 rounded-xl border border-[#1F5441] bg-[#0E241C] py-3 text-sm font-bold text-[#6EE7B7] transition hover:bg-[#143328]"
                >
                  <Square className="h-3.5 w-3.5 fill-current" />
                  Save Walk
                </button>
              </>
            )}
          </div>
        </section>

        {/* boAt Watch & Health Connect Card */}
        <section className="space-y-4 rounded-2xl border border-[#23272B] bg-[#111315] p-4 sm:p-5 lg:col-span-6">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <h3 className="flex items-center gap-2 text-sm font-bold text-[#F4F5F6]">
                <Watch className="h-4 w-4 text-[#34D399]" />
                boAt Watch Readings
              </h3>
              <p className="mt-0.5 text-[11px] text-[#9CA6A2]">
                {nativeAndroid
                  ? 'Synced via Android Health Connect (boAt Crest)'
                  : 'Web mode — log watch readings manually or open on Android app'}
              </p>
            </div>
            <span
              className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                hcPerms?.hasAny
                  ? 'bg-[#0E241C] text-[#6EE7B7]'
                  : metrics
                    ? 'bg-[#1A1D20] text-[#D6DDD9]'
                    : 'bg-[#271C08] text-[#FCD34D]'
              }`}
            >
              {hcPerms?.hasAny
                ? `Connected (${hcPerms.grantedCount}/${hcPerms.requiredCount})`
                : nativeAndroid
                  ? hcAvailability === 'available'
                    ? 'Not Connected'
                    : 'Unavailable'
                  : 'Manual'}
            </span>
          </div>

          {/* Watch Vitals Grid */}
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
            <div className="rounded-xl border border-[#23272B] bg-[#16191C] p-3">
              <div className="flex items-center gap-1.5 text-[11px] font-medium text-[#9CA6A2]">
                <Footprints className="h-3.5 w-3.5 text-[#34D399]" />
                Steps
              </div>
              <div className="mt-1 text-lg font-extrabold text-[#F4F5F6] tabular-nums">
                {metrics?.steps ? metrics.steps.toLocaleString() : '—'}
              </div>
            </div>

            <div className="rounded-xl border border-[#23272B] bg-[#16191C] p-3">
              <div className="flex items-center gap-1.5 text-[11px] font-medium text-[#9CA6A2]">
                <HeartPulse className="h-3.5 w-3.5 text-[#F87171]" />
                Heart Rate
              </div>
              <div className="mt-1 text-lg font-extrabold text-[#F4F5F6] tabular-nums">
                {metrics?.heartRateLatestBpm ? (
                  <>
                    {metrics.heartRateLatestBpm} <span className="text-[11px] font-medium text-[#9CA6A2]">BPM</span>
                  </>
                ) : (
                  '—'
                )}
              </div>
              {metrics?.heartRateMinBpm && metrics?.heartRateMaxBpm && (
                <div className="mt-0.5 text-[10px] text-[#6E7874] tabular-nums">
                  {metrics.heartRateMinBpm}–{metrics.heartRateMaxBpm} avg {metrics.heartRateAvgBpm ?? '—'}
                </div>
              )}
            </div>

            <div className="rounded-xl border border-[#23272B] bg-[#16191C] p-3">
              <div className="flex items-center gap-1.5 text-[11px] font-medium text-[#9CA6A2]">
                <Droplets className="h-3.5 w-3.5 text-[#60A5FA]" />
                SpO2
              </div>
              <div className="mt-1 text-lg font-extrabold text-[#F4F5F6] tabular-nums">
                {metrics?.spo2LatestPct ? `${metrics.spo2LatestPct.toFixed(0)}%` : '—'}
              </div>
            </div>

            <div className="rounded-xl border border-[#23272B] bg-[#16191C] p-3">
              <div className="flex items-center gap-1.5 text-[11px] font-medium text-[#9CA6A2]">
                <Activity className="h-3.5 w-3.5 text-[#34D399]" />
                Distance
              </div>
              <div className="mt-1 text-lg font-extrabold text-[#F4F5F6] tabular-nums">
                {metrics?.distanceMeters ? formatDistance(metrics.distanceMeters) : '—'}
              </div>
            </div>

            <div className="rounded-xl border border-[#23272B] bg-[#16191C] p-3">
              <div className="flex items-center gap-1.5 text-[11px] font-medium text-[#9CA6A2]">
                <Flame className="h-3.5 w-3.5 text-[#FBBF24]" />
                {metrics?.caloriesType === 'total' ? 'Total kcal' : 'Active kcal'}
              </div>
              <div className="mt-1 text-lg font-extrabold text-[#F4F5F6] tabular-nums">
                {metrics?.caloriesKcal ? `${Math.round(metrics.caloriesKcal)}` : '—'}
              </div>
            </div>

            <div className="rounded-xl border border-[#23272B] bg-[#16191C] p-3">
              <div className="flex items-center gap-1.5 text-[11px] font-medium text-[#9CA6A2]">
                <Timer className="h-3.5 w-3.5 text-[#34D399]" />
                Active Min
              </div>
              <div className="mt-1 text-lg font-extrabold text-[#F4F5F6] tabular-nums">
                {metrics?.exerciseMinutes ? `${metrics.exerciseMinutes}m` : '—'}
              </div>
            </div>
          </div>

          {metrics && (
            <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] text-[#6E7874]">
              <span>
                Source:{' '}
                {metrics.sourcePackages.length > 0
                  ? metrics.sourcePackages.map(formatSourcePackage).join(', ')
                  : 'Health Connect'}
              </span>
              <span>
                Updated{' '}
                {new Date(metrics.lastSyncedAt).toLocaleTimeString('en-IN', {
                  hour: '2-digit',
                  minute: '2-digit',
                })}
              </span>
            </div>
          )}

          {syncError && (
            <div className="rounded-xl border border-[#6E2329] bg-[#251013] px-3 py-2 text-xs font-medium text-[#FCA5A5]">
              {syncError}
            </div>
          )}

          {/* Action Buttons */}
          <div className="flex flex-wrap gap-2">
            {nativeAndroid && hcAvailability === 'available' && (
              <>
                {hcPerms?.hasAny ? (
                  <button
                    type="button"
                    disabled={syncing}
                    onClick={handleSyncHealthConnect}
                    className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#147C5B] px-3 py-2.5 text-xs font-bold text-white transition hover:bg-[#18916B] disabled:opacity-50"
                  >
                    <RefreshCw className={`h-3.5 w-3.5 ${syncing ? 'animate-spin' : ''}`} />
                    {syncing ? 'Syncing...' : 'Sync Watch Data'}
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={syncing}
                    onClick={handleConnectPermissions}
                    className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#147C5B] px-3 py-2.5 text-xs font-bold text-white transition hover:bg-[#18916B] disabled:opacity-50"
                  >
                    <Watch className="h-3.5 w-3.5" />
                    Connect Health Connect
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => openBoatCrestApp()}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#23272B] bg-[#1A1D20] px-3 py-2.5 text-xs font-semibold text-[#F4F5F6] hover:bg-[#252A2E]"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                  boAt Crest
                </button>
                <button
                  type="button"
                  title="Open Health Connect settings"
                  onClick={() => openHealthConnectSettings()}
                  className="inline-flex items-center justify-center rounded-xl border border-[#23272B] bg-[#1A1D20] px-2.5 py-2.5 text-[#9CA6A2] hover:bg-[#252A2E] hover:text-[#F4F5F6]"
                >
                  <Settings2 className="h-3.5 w-3.5" />
                </button>
              </>
            )}

            <button
              type="button"
              onClick={() => setShowManualForm((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#23272B] bg-[#1A1D20] px-3 py-2.5 text-xs font-semibold text-[#F4F5F6] hover:bg-[#252A2E]"
            >
              <PencilLine className="h-3.5 w-3.5 text-[#34D399]" />
              {showManualForm ? 'Hide Entry' : 'Log Manually'}
            </button>
          </div>

          {/* Collapsible Manual Watch Entry Form */}
          {showManualForm && (
            <form
              onSubmit={handleSaveManual}
              className="space-y-3 rounded-xl border border-[#23272B] bg-[#16191C] p-3.5"
            >
              <div className="text-[11px] font-bold text-[#F4F5F6]">
                Quick boAt Watch Entry
              </div>
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                <label className="block">
                  <span className="text-[10px] font-medium text-[#9CA6A2]">Heart Rate (BPM)</span>
                  <input
                    type="number"
                    min="35"
                    max="220"
                    value={manualHr}
                    onChange={(e) => setManualHr(e.target.value)}
                    placeholder="78"
                    className="mt-1 w-full rounded-lg border border-[#2A3036] bg-[#111315] px-2.5 py-1.5 text-xs text-[#F4F5F6] focus:border-[#10B981] focus:outline-none"
                  />
                </label>
                <label className="block">
                  <span className="text-[10px] font-medium text-[#9CA6A2]">SpO2 (%)</span>
                  <input
                    type="number"
                    min="70"
                    max="100"
                    value={manualSpo2}
                    onChange={(e) => setManualSpo2(e.target.value)}
                    placeholder="98"
                    className="mt-1 w-full rounded-lg border border-[#2A3036] bg-[#111315] px-2.5 py-1.5 text-xs text-[#F4F5F6] focus:border-[#10B981] focus:outline-none"
                  />
                </label>
                <label className="block">
                  <span className="text-[10px] font-medium text-[#9CA6A2]">Steps</span>
                  <input
                    type="number"
                    min="0"
                    max="100000"
                    value={manualSteps}
                    onChange={(e) => setManualSteps(e.target.value)}
                    placeholder="6500"
                    className="mt-1 w-full rounded-lg border border-[#2A3036] bg-[#111315] px-2.5 py-1.5 text-xs text-[#F4F5F6] focus:border-[#10B981] focus:outline-none"
                  />
                </label>
                <label className="block">
                  <span className="text-[10px] font-medium text-[#9CA6A2]">Calories (kcal)</span>
                  <input
                    type="number"
                    min="0"
                    max="10000"
                    value={manualCalories}
                    onChange={(e) => setManualCalories(e.target.value)}
                    placeholder="280"
                    className="mt-1 w-full rounded-lg border border-[#2A3036] bg-[#111315] px-2.5 py-1.5 text-xs text-[#F4F5F6] focus:border-[#10B981] focus:outline-none"
                  />
                </label>
                <label className="block">
                  <span className="text-[10px] font-medium text-[#9CA6A2]">Active Min</span>
                  <input
                    type="number"
                    min="0"
                    max="600"
                    value={manualActiveMin}
                    onChange={(e) => setManualActiveMin(e.target.value)}
                    placeholder="25"
                    className="mt-1 w-full rounded-lg border border-[#2A3036] bg-[#111315] px-2.5 py-1.5 text-xs text-[#F4F5F6] focus:border-[#10B981] focus:outline-none"
                  />
                </label>
              </div>
              <button
                type="submit"
                className="w-full rounded-lg bg-[#147C5B] py-2 text-xs font-bold text-white hover:bg-[#18916B]"
              >
                Save Watch Readings
              </button>
            </form>
          )}

          {/* Setup Guide */}
          <div className="border-t border-[#23272B] pt-3">
            <button
              type="button"
              onClick={() => setShowSetupGuide((v) => !v)}
              className="flex w-full items-center justify-between text-left text-xs font-semibold text-[#9CA6A2] hover:text-[#F4F5F6]"
            >
              <span>How to connect boAt Watch → Health Connect</span>
              {showSetupGuide ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
            </button>
            {showSetupGuide && (
              <ol className="mt-2 space-y-1.5 pl-4 text-[11px] leading-relaxed text-[#9CA6A2] list-decimal">
                <li>Open <strong className="text-[#F4F5F6]">boAt Crest</strong> and let your watch finish syncing.</li>
                <li>In boAt Crest, go to <strong className="text-[#F4F5F6]">Profile / Settings → Google Fit / Health Connect</strong> and turn on sync.</li>
                <li>Come back to FIT-IT and tap <strong className="text-[#6EE7B7]">Connect Health Connect → Allow</strong>.</li>
                <li>If your boAt model only exports steps (not HR/SpO2), tap <strong className="text-[#F4F5F6]">Log Manually</strong> anytime to record heart rate &amp; SpO2.</li>
              </ol>
            )}
          </div>
        </section>
      </div>

      {/* Saved Walk Sessions for Selected Date */}
      {sessions.length > 0 && (
        <section className="rounded-2xl border border-[#23272B] bg-[#111315] p-4 sm:p-5">
          <h3 className="mb-3 text-xs font-bold uppercase tracking-wide text-[#9CA6A2]">
            Logged Walks ({sessions.length})
          </h3>
          <div className="space-y-2">
            {sessions.map((s) => (
              <div
                key={s.id}
                className="flex items-center justify-between gap-3 rounded-xl border border-[#23272B] bg-[#16191C] px-3.5 py-2.5"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-bold capitalize text-[#F4F5F6]">
                      {s.mealSlot === 'any' ? 'Walk Session' : `After ${s.mealSlot}`}
                    </span>
                    <span className="rounded-md bg-[#0E241C] px-1.5 py-0.5 text-[10px] font-semibold text-[#6EE7B7] tabular-nums">
                      {formatTimer(s.durationSec)}
                    </span>
                    <span className="text-[10px] uppercase text-[#6E7874]">{s.mode}</span>
                  </div>
                  <div className="mt-1 flex flex-wrap gap-x-3 gap-y-0.5 text-[11px] text-[#9CA6A2] tabular-nums">
                    <span>{formatDistance(s.distanceMeters)}</span>
                    <span>{s.steps.toLocaleString()} steps</span>
                    <span>{s.caloriesKcal} kcal</span>
                    {s.avgHrBpm && <span className="text-[#FCA5A5]">{s.avgHrBpm} BPM</span>}
                  </div>
                </div>
                <button
                  type="button"
                  aria-label="Delete walk session"
                  onClick={() => onDeleteWalkSession(s.id)}
                  className="rounded-lg p-1.5 text-[#6E7874] transition hover:bg-[#2A1215] hover:text-[#FCA5A5]"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
};
