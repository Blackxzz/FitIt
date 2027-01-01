import { GoogleGenAI, Type } from '@google/genai';
import {
  BASE_SYSTEM_INSTRUCTION,
  USER_PROFILE,
  WEEKLY_DIET_PLAN,
} from '../data/healthData';
import type {
  ChatMessage,
  DailyProgress,
  FoodCatalogItem,
  FoodCategory,
  FoodCheckResult,
  FoodVerdict,
  MealKey,
} from '../types';
import { getDailyNutritionTotals, getMealLoggedItems, getMealPlanForDate } from '../utils/storage';

const GEMINI_FALLBACK_MODELS = [
  'gemini-3.5-flash-lite',
  'gemini-3.5-flash',
  'gemini-3.1-flash-lite',
];

async function generateWithFallback(
  ai: GoogleGenAI,
  request: Omit<Parameters<GoogleGenAI['models']['generateContent']>[0], 'model'>,
) {
  let lastError: unknown;
  for (const model of GEMINI_FALLBACK_MODELS) {
    try {
      return await ai.models.generateContent({ ...request, model });
    } catch (err) {
      lastError = err;
      const msg = (err instanceof Error ? err.message : String(err)).toLowerCase();
      const retryable =
        msg.includes('503') ||
        msg.includes('unavailable') ||
        msg.includes('high demand') ||
        msg.includes('404') ||
        msg.includes('not_found') ||
        msg.includes('not found');
      if (!retryable) throw err;
    }
  }
  throw lastError;
}

function buildPlanContextText(): string {
  return WEEKLY_DIET_PLAN.map(
    (d) =>
      `- ${d.day}: Breakfast: ${d.meals.breakfast} | Lunch: ${d.meals.lunch} | Evening: ${d.meals.evening} | Dinner: ${d.meals.dinner}`,
  ).join('\n');
}

function buildDietChatSystemInstruction(todayProgress?: DailyProgress): string {
  const todayPlan = todayProgress ? getMealPlanForDate(todayProgress.date) : null;
  const watch = todayProgress?.watchMetrics;
  const watchBlock = watch
    ? `\n- Watch/Health Connect vitals: ${watch.steps.toLocaleString()} steps, ${(watch.distanceMeters / 1000).toFixed(2)} km, ${Math.round(watch.caloriesKcal)} kcal${watch.heartRateLatestBpm ? `, Heart Rate ${watch.heartRateLatestBpm} BPM (avg ${watch.heartRateAvgBpm ?? 'N/A'})` : ''}${watch.spo2LatestPct ? `, SpO2 ${Math.round(watch.spo2LatestPct)}%` : ''}${watch.exerciseMinutes ? `, ${watch.exerciseMinutes} active min` : ''}`
    : '';
  const walkSessionsBlock =
    todayProgress?.walkSessions && todayProgress.walkSessions.length > 0
      ? `\n- Logged walk sessions today: ${todayProgress.walkSessions.length} (${Math.round(todayProgress.walkSessions.reduce((s, w) => s + w.durationSec, 0) / 60)} min total)`
      : '';

  const totals = todayProgress ? getDailyNutritionTotals(todayProgress) : null;
  const formatMealSummary = (key: MealKey) => {
    if (!todayProgress) return 'None';
    const logged = getMealLoggedItems(todayProgress, key);
    if (logged.length > 0) {
      return logged
        .map((i) => `${i.name} (${i.servingLabel}${i.quantity !== 1 ? ` × ${i.quantity}` : ''}, ${Math.round(i.calories)} kcal)`)
        .join(', ');
    }
    return todayProgress.meals[key] ? 'Marked done (no specific food logged)' : 'Not logged yet';
  };

  const progressBlock = todayProgress
    ? `\n\nToday's Logged Progress (${todayProgress.date}, ${todayPlan?.day ?? ''}):
- Breakfast eaten: ${formatMealSummary('breakfast')}
- Lunch eaten: ${formatMealSummary('lunch')}
- Evening snack eaten: ${formatMealSummary('evening')}
- Dinner eaten: ${formatMealSummary('dinner')}${
        totals && totals.itemCount > 0
          ? `\n- Logged Totals so far: ${totals.calories} kcal | Protein ${totals.proteinG}g | Carbs ${totals.carbsG}g | Fat ${totals.fatG}g | Fiber ${totals.fiberG}g (${totals.safeCount} safe, ${totals.cautionCount} caution, ${totals.avoidCount} avoid)`
          : ''
      }
- Water drank: ${(todayProgress.waterMl / 1000).toFixed(2)}L / ${(USER_PROFILE.dailyWaterTargetMl / 1000).toFixed(1)}L
- Sunlight: ${todayProgress.sunlightDone ? `Done (${todayProgress.sunlightMinutes || 15} min)` : 'Not yet'}
- Post-meal walk: ${todayProgress.walkDone ? `Done (${todayProgress.walkMinutes || 10} min)` : 'Not yet'}${watchBlock}${walkSessionsBlock}`
    : '';

  return `${BASE_SYSTEM_INSTRUCTION}

Key diet rules from Noel's labs:
- HbA1c 5.6% (Avg Glucose 114.0): Avoid white rice, palappam, white dosa, added sugar, bakery items, and sweetened muesli.
- Vitamin D 28.4 ng/mL: Aim for >30 ng/mL via eggs (with yolk), mushrooms, fatty fish, and 15–20 min midday sunlight.
- Uric Acid 6.4 mg/dL: Avoid red meat/organ meats, limit sardines/mackerel to 1–2x/week, drink 3L water daily.

Noel's 7-Day Kerala-Friendly Diet Plan:
${buildPlanContextText()}${progressBlock}

Response guidelines:
- Answer strictly in the same language the user writes in (Malayalam script, Manglish, or English).
- Give concise, practical, actionable Kerala-friendly suggestions. Use short bullet points when listing swaps or portions.`;
}

function normalizeVerdict(raw: string): FoodVerdict {
  const lower = raw.toLowerCase();
  if (lower.includes('avoid') || lower.includes('no') || lower.includes('red') || lower.includes('skip')) {
    return 'avoid';
  }
  if (lower.includes('caution') || lower.includes('small') || lower.includes('limit') || lower.includes('moderate') || lower.includes('amber')) {
    return 'caution';
  }
  return 'safe';
}

function defaultVerdictLabel(verdict: FoodVerdict): string {
  if (verdict === 'avoid') return 'Better to avoid';
  if (verdict === 'caution') return 'Eat in small portion';
  return 'Safe to eat';
}

export function formatGeminiError(err: unknown): string {
  const msg = err instanceof Error ? err.message : String(err);
  const lower = msg.toLowerCase();
  if (lower.includes('api_key_invalid') || lower.includes('api key not valid') || lower.includes('401')) {
    return 'Your Gemini API key appears invalid. Please double-check it in Settings.';
  }
  if (lower.includes('503') || lower.includes('unavailable') || lower.includes('high demand')) {
    return 'Gemini is temporarily busy. Please try again in a few seconds.';
  }
  if (lower.includes('quota') || lower.includes('429') || lower.includes('rate limit')) {
    return 'Gemini API rate limit or quota reached. Wait a moment and try again.';
  }
  if (lower.includes('network') || lower.includes('fetch')) {
    return 'Network error while reaching Gemini. Check your internet connection and retry.';
  }
  if (lower.includes('safety') || lower.includes('blocked')) {
    return 'The request was blocked by safety filters. Try a clearer food photo or rephrase your question.';
  }
  return msg || 'Something went wrong while calling Gemini.';
}

export async function testGeminiConnection(apiKey: string): Promise<void> {
  const ai = new GoogleGenAI({ apiKey });
  await generateWithFallback(ai, {
    contents: 'Reply with OK.',
  });
}

export async function checkFoodWithGemini(params: {
  apiKey: string;
  imageBase64: string;
  mimeType: string;
  question: string;
  mealSlot: MealKey | 'snack' | 'any';
}): Promise<FoodCheckResult> {
  const { apiKey, imageBase64, mimeType, question, mealSlot } = params;
  const ai = new GoogleGenAI({ apiKey });

  const trimmedQuestion = question.trim() || 'Can I eat this right now?';
  const slotText =
    mealSlot === 'any'
      ? 'any time of day'
      : mealSlot === 'evening' || mealSlot === 'snack'
        ? 'evening snack'
        : mealSlot;

  const systemInstruction = `${BASE_SYSTEM_INSTRUCTION}

You are evaluating a meal/food photo for Noel Thomas ("Can I Eat This?").
IMPORTANT:
- Match the language of the user's question (if they write in Malayalam script, write foodName, verdictLabel, why, and quickTip in clear natural Malayalam; if Manglish, reply in Manglish; if English, reply in English).
- Set "verdict" strictly to one of: "safe", "caution", or "avoid".
  - "safe" = ✅ Safe
  - "caution" = ⚠️ Eat in small portion
  - "avoid" = ❌ Better to avoid
- In "why", explicitly reference the most relevant lab value(s): HbA1c 5.6% (borderline—avoid sugar spikes / refined carbs), Vitamin D 28.4 ng/mL (borderline low), and/or Uric Acid 6.4 mg/dL (keep hydrated, avoid red/organ meats, limit sardines/mackerel).
- In "quickTip", give one practical Kerala-friendly tip on how to balance it (e.g., eat salad/protein first, reduce rice portion, take a 10–15 min post-meal walk, drink extra water).
- If the image is not food, set verdict to "caution", note it isn't recognizable food, and ask for a clearer meal photo.`;

  const response = await generateWithFallback(ai, {
    contents: [
      {
        role: 'user',
        parts: [
          {
            inlineData: {
              mimeType,
              data: imageBase64,
            },
          },
          {
            text: `Meal timing: ${slotText}\nUser question: ${trimmedQuestion}\nAnalyze the food shown in this photo strictly for Noel Thomas's health profile and respond in JSON matching the requested schema.`,
          },
        ],
      },
    ],
    config: {
      systemInstruction,
      temperature: 0.35,
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          verdict: {
            type: Type.STRING,
            description: 'Must be exactly one of: safe, caution, avoid',
          },
          verdictLabel: {
            type: Type.STRING,
            description: 'Short label in the user language matching Safe / Eat in small portion / Better to avoid',
          },
          foodName: {
            type: Type.STRING,
            description: 'Concise identified food/dish name in the user language',
          },
          why: {
            type: Type.STRING,
            description: '2-3 concise sentences specifically referencing HbA1c (5.6%), Vitamin D (28.4 ng/mL), or Uric Acid (6.4 mg/dL).',
          },
          biomarkersReferenced: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
            description: 'Short tags like HbA1c 5.6%, Vitamin D 28.4, Uric Acid 6.4',
          },
          quickTip: {
            type: Type.STRING,
            description: 'One practical balancing tip in the user language',
          },
          language: {
            type: Type.STRING,
            description: 'Malayalam, Manglish, or English',
          },
        },
        required: ['verdict', 'verdictLabel', 'foodName', 'why', 'quickTip'],
      },
    },
  });

  const text = (response.text || '').trim();
  if (!text) {
    throw new Error('Gemini returned an empty response. Please try again.');
  }

  try {
    const cleaned = text.replace(/^```json\s*/i, '').replace(/```$/i, '').trim();
    const parsed = JSON.parse(cleaned) as Partial<FoodCheckResult>;
    const verdict = normalizeVerdict(String(parsed.verdict || 'caution'));
    return {
      verdict,
      verdictLabel: parsed.verdictLabel?.trim() || defaultVerdictLabel(verdict),
      foodName: parsed.foodName?.trim() || 'Scanned meal',
      why: parsed.why?.trim() || 'Evaluated against your HbA1c (5.6%), Vitamin D (28.4), and Uric Acid (6.4).',
      biomarkersReferenced: Array.isArray(parsed.biomarkersReferenced)
        ? parsed.biomarkersReferenced.slice(0, 4).map(String)
        : [],
      quickTip: parsed.quickTip?.trim() || 'Pair with salad or protein first and take a short 10–15 min walk after eating.',
      language: parsed.language?.trim() || 'English',
    };
  } catch {
    const verdict = normalizeVerdict(text);
    return {
      verdict,
      verdictLabel: defaultVerdictLabel(verdict),
      foodName: 'Meal Analysis',
      why: text,
      biomarkersReferenced: [],
      quickTip: 'Pair carbs with fiber or protein and drink plenty of water.',
      language: 'Auto',
    };
  }
}

export async function estimateFoodWithGemini(params: {
  apiKey: string;
  query: string;
  mealSlot: MealKey;
}): Promise<FoodCatalogItem> {
  const { apiKey, query, mealSlot } = params;
  const ai = new GoogleGenAI({ apiKey });

  const response = await generateWithFallback(ai, {
    contents: `Estimate realistic nutrition per typical Kerala/Indian serving for: "${query.trim()}" (eaten for ${mealSlot}). Evaluate specifically for Noel Thomas (HbA1c 5.6% borderline, Vitamin D 28.4 borderline low, Uric Acid 6.4 normal male).`,
    config: {
      systemInstruction: `${BASE_SYSTEM_INSTRUCTION}
Return ONLY structured JSON for a food tracker entry.
- Set "healthTag" strictly to "safe", "caution", or "avoid".
- Set "category" strictly to one of: "kerala", "protein", "grains", "veg", "fruits", "snacks", "dairy", "drinks".
- Give practical realistic estimates for calories, proteinG, carbsG, fatG, fiberG.
- Keep "labNote" to one short practical sentence referencing HbA1c, Vitamin D, or Uric Acid if relevant.`,
      temperature: 0.2,
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          name: { type: Type.STRING },
          malayalam: { type: Type.STRING },
          category: { type: Type.STRING },
          defaultServing: { type: Type.STRING },
          calories: { type: Type.NUMBER },
          proteinG: { type: Type.NUMBER },
          carbsG: { type: Type.NUMBER },
          fatG: { type: Type.NUMBER },
          fiberG: { type: Type.NUMBER },
          healthTag: { type: Type.STRING },
          labNote: { type: Type.STRING },
        },
        required: [
          'name',
          'defaultServing',
          'calories',
          'proteinG',
          'carbsG',
          'fatG',
          'healthTag',
          'labNote',
        ],
      },
    },
  });

  const raw = (response.text || '').trim().replace(/^```json\s*/i, '').replace(/```$/i, '').trim();
  const parsed = JSON.parse(raw) as Partial<FoodCatalogItem>;
  const validCategories: FoodCategory[] = [
    'kerala',
    'protein',
    'grains',
    'veg',
    'fruits',
    'snacks',
    'dairy',
    'drinks',
  ];
  const cat = validCategories.includes(parsed.category as FoodCategory)
    ? (parsed.category as FoodCategory)
    : 'kerala';

  return {
    id: `custom-${Date.now()}`,
    name: parsed.name?.trim() || query.trim(),
    malayalam: parsed.malayalam?.trim() || undefined,
    keywords: [query.trim().toLowerCase(), ...(parsed.name?.toLowerCase().split(/\s+/) ?? [])],
    category: cat,
    defaultServing: parsed.defaultServing?.trim() || '1 serving',
    calories: Math.max(0, Math.round(Number(parsed.calories) || 0)),
    proteinG: Math.max(0, Math.round((Number(parsed.proteinG) || 0) * 10) / 10),
    carbsG: Math.max(0, Math.round((Number(parsed.carbsG) || 0) * 10) / 10),
    fatG: Math.max(0, Math.round((Number(parsed.fatG) || 0) * 10) / 10),
    fiberG: Math.max(0, Math.round((Number(parsed.fiberG) || 0) * 10) / 10),
    healthTag: normalizeVerdict(String(parsed.healthTag || 'caution')),
    labNote: parsed.labNote?.trim() || 'Estimated by Gemini for Noel’s health profile.',
    isCustom: true,
  };
}

export async function askDietChatWithGemini(params: {
  apiKey: string;
  history: ChatMessage[];
  userMessage: string;
  todayProgress?: DailyProgress;
}): Promise<string> {
  const { apiKey, history, userMessage, todayProgress } = params;
  const ai = new GoogleGenAI({ apiKey });

  const contents = [
    ...history
      .filter((m) => !m.error && m.text.trim().length > 0)
      .slice(-14)
      .map((m) => ({
        role: m.role === 'assistant' ? 'model' : 'user',
        parts: [{ text: m.text }],
      })),
    {
      role: 'user',
      parts: [{ text: userMessage }],
    },
  ];

  const response = await generateWithFallback(ai, {
    contents,
    config: {
      systemInstruction: buildDietChatSystemInstruction(todayProgress),
      temperature: 0.5,
    },
  });

  const text = (response.text || '').trim();
  if (!text) {
    throw new Error('Gemini returned an empty response. Please try again.');
  }
  return text;
}
