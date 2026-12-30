import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  Camera,
  CheckCircle2,
  ImagePlus,
  KeyRound,
  Lightbulb,
  Loader2,
  Sparkles,
  Trash2,
  Upload,
  X,
  XCircle,
} from 'lucide-react';
import { QUICK_FOOD_QUESTIONS } from '../data/healthData';
import { checkFoodWithGemini, formatGeminiError } from '../services/gemini';
import type { FoodCheckEntry, FoodCheckResult, FoodVerdict, MealKey } from '../types';
import { prepareFoodImage, type PreparedImage } from '../utils/image';

interface FoodCheckerTabProps {
  apiKey: string;
  history: FoodCheckEntry[];
  defaultMealSlot: MealKey | 'any';
  onAddEntry: (entry: FoodCheckEntry) => void;
  onDeleteEntry: (id: string) => void;
  onOpenSettings: () => void;
}

const VERDICT_STYLE: Record<
  FoodVerdict,
  {
    bg: string;
    border: string;
    badge: string;
    icon: React.FC<{ className?: string }>;
    prefix: string;
  }
> = {
  safe: {
    bg: 'bg-[#0C1F18]',
    border: 'border-[#1F5441]',
    badge: 'bg-[#147C5B] text-white',
    icon: CheckCircle2,
    prefix: '✅',
  },
  caution: {
    bg: 'bg-[#211806]',
    border: 'border-[#6B4A10]',
    badge: 'bg-[#B45309] text-white',
    icon: AlertTriangle,
    prefix: '⚠️',
  },
  avoid: {
    bg: 'bg-[#251013]',
    border: 'border-[#6E2329]',
    badge: 'bg-[#B91C1C] text-white',
    icon: XCircle,
    prefix: '❌',
  },
};

const MEAL_SLOTS: Array<{ id: MealKey | 'any'; label: string }> = [
  { id: 'any', label: 'Any time' },
  { id: 'breakfast', label: 'Breakfast' },
  { id: 'lunch', label: 'Lunch' },
  { id: 'evening', label: 'Evening' },
  { id: 'dinner', label: 'Dinner' },
];

export const FoodCheckerTab: React.FC<FoodCheckerTabProps> = ({
  apiKey,
  history,
  defaultMealSlot,
  onAddEntry,
  onDeleteEntry,
  onOpenSettings,
}) => {
  const [image, setImage] = useState<PreparedImage | null>(null);
  const [question, setQuestion] = useState('');
  const [mealSlot, setMealSlot] = useState<MealKey | 'any'>(defaultMealSlot);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [latestResult, setLatestResult] = useState<FoodCheckResult | null>(null);
  const [dragActive, setDragActive] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setMealSlot(defaultMealSlot);
  }, [defaultMealSlot]);

  const handleFile = async (file: File | undefined) => {
    if (!file) return;
    setError(null);
    setLatestResult(null);
    try {
      const prepared = await prepareFoodImage(file);
      setImage(prepared);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load image.');
    }
  };

  const handleAnalyze = async () => {
    if (!apiKey) {
      onOpenSettings();
      return;
    }
    if (!image) {
      setError('Please take or upload a photo of your food first.');
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const q = question.trim() || 'ഇത് ഇപ്പോൾ കഴിക്കാമോ?';
      const result = await checkFoodWithGemini({
        apiKey,
        imageBase64: image.base64,
        mimeType: image.mimeType,
        question: q,
        mealSlot,
      });
      setLatestResult(result);
      onAddEntry({
        id: `${Date.now()}`,
        timestamp: new Date().toISOString(),
        mealSlot,
        question: q,
        imageDataUrl: image.thumbnailDataUrl,
        result,
      });
    } catch (err) {
      setError(formatGeminiError(err));
    } finally {
      setLoading(false);
    }
  };

  const clearSelection = () => {
    setImage(null);
    setLatestResult(null);
    setError(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
    if (cameraInputRef.current) cameraInputRef.current.value = '';
  };

  return (
    <div className="space-y-5 animate-fade-up">
      {/* Header Banner */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-[#F4F5F6]">
            Can I Eat This?
          </h2>
          <p className="text-xs text-[#9CA6A2]">
            Snap a meal photo — Gemini checks it against your HbA1c, Vitamin D &amp; Uric Acid in Malayalam, Manglish, or English.
          </p>
        </div>
        {!apiKey && (
          <button
            type="button"
            onClick={onOpenSettings}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#147C5B] px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-[#18916B]"
          >
            <KeyRound className="h-3.5 w-3.5" />
            Add Gemini API Key
          </button>
        )}
      </div>

      {!apiKey && (
        <div className="flex items-start gap-3 rounded-2xl border border-[#6B4A10] bg-[#211806] p-3.5 text-xs text-[#FCD34D]">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#FBBF24]" />
          <div className="flex-1">
            <span className="font-semibold">Gemini API key required.</span> Paste your key in Settings (stored locally in your browser) or set <code className="rounded bg-[#36270B] px-1 py-0.5 font-mono text-[11px] text-[#FDE68A]">GEMINI_API_KEY</code> in <code className="rounded bg-[#36270B] px-1 py-0.5 font-mono text-[11px] text-[#FDE68A]">.env.local</code>.
          </div>
          <button
            type="button"
            onClick={onOpenSettings}
            className="shrink-0 font-bold underline"
          >
            Open
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Upload & Question Panel */}
        <section className="space-y-4 rounded-2xl border border-[#23272B] bg-[#111315] p-4 sm:p-5 lg:col-span-6">
          {/* Hidden File Inputs */}
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => handleFile(e.target.files?.[0])}
          />
          <input
            ref={cameraInputRef}
            type="file"
            accept="image/*"
            capture="environment"
            className="hidden"
            onChange={(e) => handleFile(e.target.files?.[0])}
          />

          {/* Photo Dropzone / Preview */}
          {image ? (
            <div className="relative overflow-hidden rounded-2xl border border-[#23272B] bg-[#09090B]">
              <img
                src={image.dataUrl}
                alt="Selected food meal"
                className="max-h-72 w-full object-cover"
              />
              <button
                type="button"
                onClick={clearSelection}
                aria-label="Remove photo"
                className="absolute right-2.5 top-2.5 flex h-8 w-8 items-center justify-center rounded-full bg-black/75 text-white backdrop-blur transition hover:bg-black"
              >
                <X className="h-4 w-4" />
              </button>
              <div className="flex gap-2 border-t border-[#23272B] bg-[#111315] p-2.5">
                <button
                  type="button"
                  onClick={() => cameraInputRef.current?.click()}
                  className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#1A1D20] py-2 text-xs font-semibold text-[#F4F5F6] transition hover:bg-[#252A2E]"
                >
                  <Camera className="h-3.5 w-3.5" />
                  Retake
                </button>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#1A1D20] py-2 text-xs font-semibold text-[#F4F5F6] transition hover:bg-[#252A2E]"
                >
                  <ImagePlus className="h-3.5 w-3.5" />
                  Replace
                </button>
              </div>
            </div>
          ) : (
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setDragActive(true);
              }}
              onDragLeave={() => setDragActive(false)}
              onDrop={(e) => {
                e.preventDefault();
                setDragActive(false);
                handleFile(e.dataTransfer.files?.[0]);
              }}
              className={`flex flex-col items-center justify-center rounded-2xl border-2 border-dashed px-4 py-8 text-center transition ${
                dragActive
                  ? 'border-[#10B981] bg-[#0E241C]'
                  : 'border-[#2D3339] bg-[#16191C]'
              }`}
            >
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#0E241C] text-[#34D399]">
                <Upload className="h-6 w-6" />
              </div>
              <p className="mt-3 text-sm font-semibold text-[#F4F5F6]">
                Take or upload a meal photo
              </p>
              <p className="mt-1 text-xs text-[#9CA6A2]">
                Works with Kerala plates, snacks, packaged labels, or home dishes
              </p>
              <div className="mt-4 flex flex-wrap justify-center gap-2">
                <button
                  type="button"
                  onClick={() => cameraInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#147C5B] px-4 py-2.5 text-xs font-bold text-white transition hover:bg-[#18916B]"
                >
                  <Camera className="h-4 w-4" />
                  Take Photo
                </button>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#2E343A] bg-[#1A1D20] px-4 py-2.5 text-xs font-bold text-[#F4F5F6] transition hover:bg-[#252A2E]"
                >
                  <ImagePlus className="h-4 w-4" />
                  Choose Photo
                </button>
              </div>
            </div>
          )}

          {/* Meal Timing Selector */}
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-[#9CA6A2]">
              When are you eating this?
            </label>
            <div className="flex flex-wrap gap-1.5">
              {MEAL_SLOTS.map((slot) => (
                <button
                  key={slot.id}
                  type="button"
                  onClick={() => setMealSlot(slot.id)}
                  className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
                    mealSlot === slot.id
                      ? 'bg-[#147C5B] text-white'
                      : 'bg-[#1A1D20] text-[#9CA6A2] hover:bg-[#252A2E] hover:text-[#F4F5F6]'
                  }`}
                >
                  {slot.label}
                </button>
              ))}
            </div>
          </div>

          {/* Question Input */}
          <div>
            <label htmlFor="food-question" className="mb-1.5 block text-xs font-semibold text-[#9CA6A2]">
              Ask in Malayalam, Manglish, or English
            </label>
            <textarea
              id="food-question"
              rows={2}
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder='e.g., "ഇത് ഇപ്പോൾ കഴിക്കാമോ?" or "Can I eat this for dinner?"'
              className="w-full resize-none rounded-xl border border-[#2A3036] bg-[#16191C] px-3 py-2.5 text-sm text-[#F4F5F6] placeholder:text-[#6E7874] focus:border-[#10B981] focus:bg-[#0F1214] focus:outline-none focus:ring-2 focus:ring-[#10B981]/20"
            />
            <div className="mt-2 flex flex-wrap gap-1.5">
              {QUICK_FOOD_QUESTIONS.map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => setQuestion(q)}
                  className="rounded-full border border-[#23272B] bg-[#1A1D20] px-2.5 py-1 text-[11px] font-medium text-[#C8D0CC] transition hover:border-[#1F5441] hover:bg-[#0E241C] hover:text-[#6EE7B7]"
                >
                  {q}
                </button>
              ))}
            </div>
          </div>

          {error && (
            <div className="rounded-xl border border-[#6E2329] bg-[#251013] px-3 py-2.5 text-xs font-medium text-[#FCA5A5]">
              {error}
            </div>
          )}

          <button
            type="button"
            disabled={loading || !image}
            onClick={handleAnalyze}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#147C5B] px-4 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-[#18916B] disabled:cursor-not-allowed disabled:opacity-45"
          >
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Analyzing with Gemini 3.5 Flash-Lite...
              </>
            ) : (
              <>
                <Sparkles className="h-4 w-4" />
                Check with Gemini
              </>
            )}
          </button>
        </section>

        {/* Verdict & Recent History Panel */}
        <section className="space-y-4 lg:col-span-6">
          {latestResult ? (
            (() => {
              const style = VERDICT_STYLE[latestResult.verdict];
              const VerdictIcon = style.icon;
              return (
                <article
                  className={`rounded-2xl border p-5 shadow-sm animate-fade-up ${style.bg} ${style.border}`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold ${style.badge}`}
                    >
                      <VerdictIcon className="h-3.5 w-3.5" />
                      {latestResult.verdictLabel}
                    </span>
                    <span className="text-[11px] font-medium text-[#9CA6A2]">
                      gemini-3.5-flash-lite · {latestResult.language}
                    </span>
                  </div>

                  <h3 className="mt-3 text-lg font-bold text-[#F4F5F6]">
                    {style.prefix} {latestResult.foodName}
                  </h3>

                  <div className="mt-3 rounded-xl border border-white/5 bg-black/30 p-3.5">
                    <div className="text-[11px] font-bold uppercase tracking-wide text-[#9CA6A2]">
                      Why (Based on Your Labs)
                    </div>
                    <p className="mt-1 text-sm leading-relaxed text-[#E5EAE7]">
                      {latestResult.why}
                    </p>
                    {latestResult.biomarkersReferenced.length > 0 && (
                      <div className="mt-2.5 flex flex-wrap gap-1.5">
                        {latestResult.biomarkersReferenced.map((tag) => (
                          <span
                            key={tag}
                            className="rounded-md bg-[#1F2428] px-2 py-0.5 text-[11px] font-semibold text-[#D6DDD9]"
                          >
                            {tag}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="mt-3 flex items-start gap-2.5 rounded-xl border border-white/5 bg-black/30 p-3.5">
                    <Lightbulb className="mt-0.5 h-4 w-4 shrink-0 text-[#FBBF24]" />
                    <div>
                      <div className="text-[11px] font-bold uppercase tracking-wide text-[#9CA6A2]">
                        Quick Tip
                      </div>
                      <p className="mt-0.5 text-sm leading-relaxed text-[#E5EAE7]">
                        {latestResult.quickTip}
                      </p>
                    </div>
                  </div>
                </article>
              );
            })()
          ) : (
            <div className="flex flex-col items-center justify-center rounded-2xl border border-[#23272B] bg-[#111315] px-6 py-10 text-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#1A1D20] text-[#34D399]">
                <Sparkles className="h-6 w-6" />
              </div>
              <h3 className="mt-3 text-sm font-bold text-[#F4F5F6]">
                Your Verdict Will Appear Here
              </h3>
              <p className="mt-1 max-w-xs text-xs leading-relaxed text-[#9CA6A2]">
                Get a clear <span className="font-semibold text-[#F4F5F6]">Safe / Small Portion / Avoid</span> verdict tailored to your HbA1c (5.6%), Vitamin D (28.4), and Uric Acid (6.4).
              </p>
            </div>
          )}

          {/* Recent Checks */}
          {history.length > 0 && (
            <div className="rounded-2xl border border-[#23272B] bg-[#111315] p-4">
              <div className="mb-3 flex items-center justify-between">
                <h3 className="text-xs font-bold uppercase tracking-wide text-[#9CA6A2]">
                  Recent Food Checks ({history.length})
                </h3>
              </div>
              <div className="space-y-2.5">
                {history.map((entry) => {
                  const st = VERDICT_STYLE[entry.result.verdict];
                  return (
                    <div
                      key={entry.id}
                      className="flex items-start gap-3 rounded-xl border border-[#23272B] bg-[#16191C] p-2.5"
                    >
                      <button
                        type="button"
                        onClick={() => setLatestResult(entry.result)}
                        className="flex min-w-0 flex-1 items-start gap-3 text-left"
                      >
                        <img
                          src={entry.imageDataUrl}
                          alt={entry.result.foodName}
                          className="h-12 w-12 shrink-0 rounded-lg object-cover"
                        />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5">
                            <span className="truncate text-xs font-bold text-[#F4F5F6]">
                              {st.prefix} {entry.result.foodName}
                            </span>
                          </div>
                          <p className="mt-0.5 truncate text-[11px] text-[#9CA6A2]">
                            {entry.question}
                          </p>
                          <p className="mt-0.5 text-[10px] font-medium text-[#6E7874]">
                            {entry.result.verdictLabel} ·{' '}
                            {new Date(entry.timestamp).toLocaleTimeString('en-IN', {
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </p>
                        </div>
                      </button>
                      <button
                        type="button"
                        aria-label="Delete check"
                        onClick={() => onDeleteEntry(entry.id)}
                        className="rounded-lg p-1.5 text-[#6E7874] transition hover:bg-[#2A1215] hover:text-[#FCA5A5]"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
