import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Loader2,
  Minus,
  Plus,
  Search,
  Sparkles,
  Trash2,
  X,
  XCircle,
} from 'lucide-react';
import { FOOD_CATALOG, FOOD_CATEGORIES, searchFoods } from '../data/foodCatalog';
import { MEAL_META } from '../data/healthData';
import { estimateFoodWithGemini, formatGeminiError } from '../services/gemini';
import type {
  FoodCatalogItem,
  FoodCategory,
  FoodVerdict,
  LoggedFoodItem,
  MealKey,
} from '../types';

interface FoodLogModalProps {
  open: boolean;
  mealKey: MealKey;
  suggestedMealText: string;
  customFoods: FoodCatalogItem[];
  apiKey: string;
  onClose: () => void;
  onAddFood: (mealKey: MealKey, item: LoggedFoodItem) => void;
  onSaveCustomFood: (item: FoodCatalogItem) => void;
  onDeleteCustomFood: (id: string) => void;
  onOpenSettings: () => void;
}

const VERDICT_META: Record<
  FoodVerdict,
  { dot: string; badge: string; label: string; icon: React.FC<{ className?: string }> }
> = {
  safe: {
    dot: 'bg-[#10B981]',
    badge: 'bg-[#0E241C] text-[#6EE7B7]',
    label: 'Safe',
    icon: CheckCircle2,
  },
  caution: {
    dot: 'bg-[#FBBF24]',
    badge: 'bg-[#271C08] text-[#FCD34D]',
    label: 'Small portion',
    icon: AlertTriangle,
  },
  avoid: {
    dot: 'bg-[#F87171]',
    badge: 'bg-[#2A1215] text-[#FCA5A5]',
    label: 'Limit / Avoid',
    icon: XCircle,
  },
};

const QUICK_MULT = [0.5, 1, 1.5, 2];

export const FoodLogModal: React.FC<FoodLogModalProps> = ({
  open,
  mealKey,
  suggestedMealText,
  customFoods,
  apiKey,
  onClose,
  onAddFood,
  onSaveCustomFood,
  onDeleteCustomFood,
  onOpenSettings,
}) => {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<FoodCategory | 'all' | 'custom'>('all');
  const [selected, setSelected] = useState<FoodCatalogItem | null>(null);
  const [quantity, setQuantity] = useState(1);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [showManual, setShowManual] = useState(false);
  const [manualName, setManualName] = useState('');
  const [manualServing, setManualServing] = useState('1 serving');
  const [manualKcal, setManualKcal] = useState('');
  const [manualProtein, setManualProtein] = useState('');

  const combinedCatalog = useMemo(
    () => [...customFoods, ...FOOD_CATALOG],
    [customFoods],
  );

  const filtered = useMemo(
    () => searchFoods(combinedCatalog, query, category),
    [combinedCatalog, query, category],
  );

  if (!open) return null;

  const meta = MEAL_META[mealKey];

  const handleSelectFood = (item: FoodCatalogItem) => {
    setSelected(item);
    setQuantity(1);
    setAiError(null);
    setShowManual(false);
  };

  const handleConfirmAdd = (sourceOverride?: LoggedFoodItem['source']) => {
    if (!selected) return;
    const entry: LoggedFoodItem = {
      id: `fl-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      catalogId: selected.id,
      name: selected.name,
      servingLabel: selected.defaultServing,
      quantity,
      calories: Math.round(selected.calories * quantity),
      proteinG: Math.round(selected.proteinG * quantity * 10) / 10,
      carbsG: Math.round(selected.carbsG * quantity * 10) / 10,
      fatG: Math.round(selected.fatG * quantity * 10) / 10,
      fiberG: Math.round(selected.fiberG * quantity * 10) / 10,
      healthTag: selected.healthTag,
      labNote: selected.labNote,
      loggedAt: new Date().toISOString(),
      source: sourceOverride ?? (selected.isCustom ? 'gemini' : 'catalog'),
    };
    onAddFood(mealKey, entry);
    setSelected(null);
    setQuery('');
    onClose();
  };

  const handleAiLookup = async () => {
    const trimmed = query.trim();
    if (!trimmed) return;
    if (!apiKey) {
      onOpenSettings();
      return;
    }
    setAiLoading(true);
    setAiError(null);
    try {
      const estimated = await estimateFoodWithGemini({
        apiKey,
        query: trimmed,
        mealSlot: mealKey,
      });
      onSaveCustomFood(estimated);
      setSelected(estimated);
      setQuantity(1);
    } catch (err) {
      setAiError(formatGeminiError(err));
    } finally {
      setAiLoading(false);
    }
  };

  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const name = manualName.trim() || query.trim();
    if (!name) return;
    const cal = Math.max(0, Math.round(Number(manualKcal) || 0));
    const pro = Math.max(0, Math.round((Number(manualProtein) || 0) * 10) / 10);
    const customItem: FoodCatalogItem = {
      id: `manual-${Date.now()}`,
      name,
      keywords: name.toLowerCase().split(/\s+/),
      category: 'kerala',
      defaultServing: manualServing.trim() || '1 serving',
      calories: cal,
      proteinG: pro,
      carbsG: 0,
      fatG: 0,
      fiberG: 0,
      healthTag: 'caution',
      labNote: 'Custom manual entry — keep portion mindful for HbA1c',
      isCustom: true,
    };
    onSaveCustomFood(customItem);
    onAddFood(mealKey, {
      id: `fl-${Date.now()}`,
      catalogId: customItem.id,
      name: customItem.name,
      servingLabel: customItem.defaultServing,
      quantity: 1,
      calories: customItem.calories,
      proteinG: customItem.proteinG,
      carbsG: 0,
      fatG: 0,
      fiberG: 0,
      healthTag: customItem.healthTag,
      labNote: customItem.labNote,
      loggedAt: new Date().toISOString(),
      source: 'manual',
    });
    setManualName('');
    setManualKcal('');
    setManualProtein('');
    setShowManual(false);
    setQuery('');
    onClose();
  };

  const handleLogSuggested = () => {
    onAddFood(mealKey, {
      id: `fl-${Date.now()}`,
      name: suggestedMealText,
      servingLabel: 'Suggested plan meal',
      quantity: 1,
      calories: 0,
      proteinG: 0,
      carbsG: 0,
      fatG: 0,
      fiberG: 0,
      healthTag: 'safe',
      labNote: 'From your 7-day Kerala-friendly diet plan',
      loggedAt: new Date().toISOString(),
      source: 'plan',
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/80 p-0 backdrop-blur-[3px] sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="food-log-title"
      onClick={onClose}
    >
      <div
        className="flex max-h-[90dvh] w-full max-w-lg flex-col rounded-t-3xl border border-[#23272B] bg-[#111315] shadow-2xl sm:rounded-3xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#23272B] px-5 py-3.5">
          <div>
            <h2 id="food-log-title" className="text-base font-bold text-[#F4F5F6]">
              Add to {meta.label}
            </h2>
            <p className="text-[11px] text-[#9CA6A2]">
              Search English, Manglish (mutta, choru, puttu) or മലയാളം
            </p>
          </div>
          <button
            type="button"
            aria-label="Close food search"
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-full bg-[#1A1D20] text-[#9CA6A2] hover:bg-[#252A2E] hover:text-[#F4F5F6]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Search Input + Categories */}
        <div className="space-y-2.5 border-b border-[#23272B] px-4 py-3">
          <div className="relative flex items-center">
            <Search className="pointer-events-none absolute left-3 h-4 w-4 text-[#6E7874]" />
            <input
              type="text"
              autoFocus
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setSelected(null);
                setAiError(null);
              }}
              placeholder="Search egg, chapati, mathi, choru, porotta..."
              className="w-full rounded-xl border border-[#2A3036] bg-[#16191C] py-2.5 pl-9 pr-9 text-sm text-[#F4F5F6] placeholder:text-[#6E7874] focus:border-[#10B981] focus:bg-[#0F1214] focus:outline-none focus:ring-2 focus:ring-[#10B981]/20"
            />
            {query && (
              <button
                type="button"
                aria-label="Clear search"
                onClick={() => {
                  setQuery('');
                  setSelected(null);
                  setAiError(null);
                }}
                className="absolute right-2.5 rounded-full p-1 text-[#6E7874] hover:text-[#F4F5F6]"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          <div className="no-scrollbar flex gap-1.5 overflow-x-auto pb-0.5">
            {FOOD_CATEGORIES.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => {
                  setCategory(cat.id);
                  setSelected(null);
                }}
                className={`shrink-0 rounded-full px-3 py-1 text-[11px] font-semibold transition ${
                  category === cat.id
                    ? 'bg-[#147C5B] text-white'
                    : 'bg-[#1A1D20] text-[#9CA6A2] hover:bg-[#252A2E] hover:text-[#F4F5F6]'
                }`}
              >
                {cat.label}
                {cat.id === 'custom' && customFoods.length > 0 ? ` (${customFoods.length})` : ''}
              </button>
            ))}
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 space-y-2.5 overflow-y-auto px-4 py-3">
          {/* Selected Food Quantity Confirm Card */}
          {selected && (
            <div className="rounded-2xl border border-[#1F5441] bg-[#0D1E18] p-3.5 animate-fade-up">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <h3 className="text-sm font-bold text-[#F4F5F6]">{selected.name}</h3>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${VERDICT_META[selected.healthTag].badge}`}
                    >
                      {VERDICT_META[selected.healthTag].label}
                    </span>
                  </div>
                  <p className="mt-0.5 text-[11px] text-[#9CA6A2]">
                    Base serving: {selected.defaultServing}
                    {selected.malayalam ? ` · ${selected.malayalam}` : ''}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setSelected(null)}
                  className="text-[#6E7874] hover:text-[#F4F5F6]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <p className="mt-2 text-[11px] leading-relaxed text-[#6EE7B7]">
                {selected.labNote}
              </p>

              {/* Quantity stepper */}
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  {QUICK_MULT.map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setQuantity(m)}
                      className={`rounded-lg px-2.5 py-1 text-xs font-bold tabular-nums transition ${
                        quantity === m
                          ? 'bg-[#147C5B] text-white'
                          : 'bg-[#1A1D20] text-[#9CA6A2] hover:text-[#F4F5F6]'
                      }`}
                    >
                      {m}×
                    </button>
                  ))}
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    aria-label="Decrease quantity"
                    onClick={() => setQuantity((q) => Math.max(0.5, Math.round((q - 0.5) * 10) / 10))}
                    className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#1A1D20] text-[#F4F5F6] hover:bg-[#252A2E]"
                  >
                    <Minus className="h-3.5 w-3.5" />
                  </button>
                  <span className="min-w-[2.2rem] text-center text-xs font-bold text-[#F4F5F6] tabular-nums">
                    {quantity}×
                  </span>
                  <button
                    type="button"
                    aria-label="Increase quantity"
                    onClick={() => setQuantity((q) => Math.min(10, Math.round((q + 0.5) * 10) / 10))}
                    className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#1A1D20] text-[#F4F5F6] hover:bg-[#252A2E]"
                  >
                    <Plus className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              {/* Live scaled macros */}
              <div className="mt-3 grid grid-cols-4 gap-1.5 rounded-xl bg-black/35 p-2 text-center tabular-nums">
                <div>
                  <div className="text-[10px] text-[#9CA6A2]">kcal</div>
                  <div className="text-xs font-extrabold text-[#F4F5F6]">
                    {Math.round(selected.calories * quantity)}
                  </div>
                </div>
                <div>
                  <div className="text-[10px] text-[#9CA6A2]">Protein</div>
                  <div className="text-xs font-extrabold text-[#6EE7B7]">
                    {(selected.proteinG * quantity).toFixed(1)}g
                  </div>
                </div>
                <div>
                  <div className="text-[10px] text-[#9CA6A2]">Carbs</div>
                  <div className="text-xs font-extrabold text-[#FCD34D]">
                    {(selected.carbsG * quantity).toFixed(1)}g
                  </div>
                </div>
                <div>
                  <div className="text-[10px] text-[#9CA6A2]">Fat</div>
                  <div className="text-xs font-extrabold text-[#C8D0CC]">
                    {(selected.fatG * quantity).toFixed(1)}g
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => handleConfirmAdd()}
                className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#147C5B] py-2.5 text-sm font-bold text-white transition hover:bg-[#18916B]"
              >
                <Plus className="h-4 w-4" />
                Save to {meta.label}
              </button>
            </div>
          )}

          {/* AI Lookup Banner when user types a query */}
          {query.trim().length >= 2 && !selected && (
            <div className="rounded-2xl border border-[#23272B] bg-[#16191C] p-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="min-w-0 flex-1">
                  <div className="text-xs font-bold text-[#F4F5F6]">
                    Can&apos;t find &ldquo;{query.trim()}&rdquo;?
                  </div>
                  <div className="text-[11px] text-[#9CA6A2]">
                    Let Gemini estimate calories, protein &amp; lab safety and save it.
                  </div>
                </div>
                <button
                  type="button"
                  disabled={aiLoading}
                  onClick={handleAiLookup}
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-[#147C5B] px-3 py-2 text-xs font-bold text-white transition hover:bg-[#18916B] disabled:opacity-50"
                >
                  {aiLoading ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Sparkles className="h-3.5 w-3.5" />
                  )}
                  {aiLoading ? 'Estimating...' : 'Estimate with AI'}
                </button>
              </div>
              {aiError && (
                <p className="mt-2 rounded-lg bg-[#251013] px-2.5 py-1.5 text-[11px] text-[#FCA5A5]">
                  {aiError}
                </p>
              )}
            </div>
          )}

          {/* Quick Suggested Meal & Manual Entry toggles */}
          {!query.trim() && !selected && (
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={handleLogSuggested}
                className="flex min-w-0 flex-1 items-center justify-between gap-2 rounded-xl border border-[#1F5441]/70 bg-[#0D1E18] px-3 py-2 text-left transition hover:bg-[#122920]"
              >
                <div className="min-w-0">
                  <div className="text-[10px] font-bold uppercase tracking-wide text-[#6EE7B7]">
                    Use Today&apos;s Suggested {meta.shortLabel}
                  </div>
                  <div className="truncate text-[11px] text-[#C8D0CC]">{suggestedMealText}</div>
                </div>
                <Plus className="h-4 w-4 shrink-0 text-[#34D399]" />
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowManual((v) => !v);
                  setManualName(query);
                }}
                className="shrink-0 rounded-xl border border-[#23272B] bg-[#1A1D20] px-3 py-2 text-xs font-semibold text-[#F4F5F6] hover:bg-[#252A2E]"
              >
                {showManual ? 'Hide' : '+ Custom'}
              </button>
            </div>
          )}

          {/* Manual Entry Form */}
          {showManual && (
            <form
              onSubmit={handleManualSubmit}
              className="space-y-2.5 rounded-2xl border border-[#23272B] bg-[#16191C] p-3.5"
            >
              <div className="text-xs font-bold text-[#F4F5F6]">Quick Manual Food Entry</div>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <input
                  type="text"
                  required
                  value={manualName}
                  onChange={(e) => setManualName(e.target.value)}
                  placeholder="Food name (e.g., Beef Roast)"
                  className="rounded-lg border border-[#2A3036] bg-[#111315] px-2.5 py-2 text-xs text-[#F4F5F6] placeholder:text-[#6E7874] focus:border-[#10B981] focus:outline-none"
                />
                <input
                  type="text"
                  value={manualServing}
                  onChange={(e) => setManualServing(e.target.value)}
                  placeholder="Serving (e.g., 1 bowl)"
                  className="rounded-lg border border-[#2A3036] bg-[#111315] px-2.5 py-2 text-xs text-[#F4F5F6] placeholder:text-[#6E7874] focus:border-[#10B981] focus:outline-none"
                />
                <input
                  type="number"
                  min="0"
                  value={manualKcal}
                  onChange={(e) => setManualKcal(e.target.value)}
                  placeholder="Calories (optional)"
                  className="rounded-lg border border-[#2A3036] bg-[#111315] px-2.5 py-2 text-xs text-[#F4F5F6] placeholder:text-[#6E7874] focus:border-[#10B981] focus:outline-none"
                />
                <input
                  type="number"
                  min="0"
                  step="0.1"
                  value={manualProtein}
                  onChange={(e) => setManualProtein(e.target.value)}
                  placeholder="Protein g (optional)"
                  className="rounded-lg border border-[#2A3036] bg-[#111315] px-2.5 py-2 text-xs text-[#F4F5F6] placeholder:text-[#6E7874] focus:border-[#10B981] focus:outline-none"
                />
              </div>
              <button
                type="submit"
                className="w-full rounded-xl bg-[#147C5B] py-2 text-xs font-bold text-white hover:bg-[#18916B]"
              >
                Save &amp; Log Food
              </button>
            </form>
          )}

          {/* Food Results List */}
          <div className="space-y-1.5">
            {filtered.length === 0 ? (
              <div className="py-6 text-center text-xs text-[#6E7874]">
                No built-in match found. Use <strong className="text-[#6EE7B7]">Estimate with AI</strong> above or{' '}
                <button
                  type="button"
                  onClick={() => {
                    setManualName(query);
                    setShowManual(true);
                  }}
                  className="font-semibold text-[#34D399] underline"
                >
                  add manually
                </button>
                .
              </div>
            ) : (
              filtered.map((item) => {
                const vm = VERDICT_META[item.healthTag];
                const isSelected = selected?.id === item.id;
                return (
                  <div
                    key={item.id}
                    className={`flex items-center gap-2 rounded-xl border px-3 py-2.5 transition ${
                      isSelected
                        ? 'border-[#1F5441] bg-[#0D1E18]'
                        : 'border-[#23272B] bg-[#16191C] hover:border-[#32383D]'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => handleSelectFood(item)}
                      className="flex min-w-0 flex-1 items-center justify-between gap-2 text-left"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className={`h-2 w-2 shrink-0 rounded-full ${vm.dot}`} />
                          <span className="truncate text-xs font-bold text-[#F4F5F6]">
                            {item.name}
                          </span>
                          {item.isCustom && (
                            <span className="rounded bg-[#1F2428] px-1 py-0.5 text-[9px] font-semibold text-[#6EE7B7]">
                              Saved
                            </span>
                          )}
                        </div>
                        <div className="mt-0.5 truncate pl-3.5 text-[10px] text-[#9CA6A2]">
                          {item.defaultServing}
                          {item.malayalam ? ` · ${item.malayalam}` : ''}
                        </div>
                      </div>
                      <div className="shrink-0 text-right tabular-nums">
                        <div className="text-xs font-bold text-[#F4F5F6]">
                          {item.calories} kcal
                        </div>
                        <div className="text-[10px] text-[#6EE7B7]">
                          {item.proteinG}g P
                        </div>
                      </div>
                    </button>
                    {item.isCustom && (
                      <button
                        type="button"
                        aria-label="Delete saved food"
                        onClick={() => onDeleteCustomFood(item.id)}
                        className="rounded-lg p-1.5 text-[#6E7874] hover:bg-[#2A1215] hover:text-[#FCA5A5]"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
