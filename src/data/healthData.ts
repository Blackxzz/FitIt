import type { DayOfWeek, LabMarker, MealKey, MealPlanDay } from '../types';

export const USER_PROFILE = {
  name: 'Noel Thomas',
  shortName: 'Noel',
  age: 23,
  sex: 'Male',
  testDate: '19-Dec-2026',
  dailyWaterTargetMl: 3000,
  sunlightTargetMin: 15,
  sunlightTargetRange: '15–20 min',
  walkTargetMin: 10,
  walkTargetRange: '10–15 min',
};

export const LAB_MARKERS: LabMarker[] = [
  {
    id: 'hba1c',
    name: 'HbA1c',
    shortName: 'HbA1c',
    value: 5.6,
    unit: '%',
    displayValue: '5.6%',
    subValue: 'Avg Glucose: 114.0 mg/dL',
    status: 'borderline',
    statusLabel: 'Upper Borderline',
    referenceLabel: 'Normal < 5.7% · Prediabetes 5.7–6.4%',
    rangeMin: 4.0,
    rangeMax: 7.0,
    optimalMin: 4.0,
    optimalMax: 5.65,
    borderlineZone: { min: 5.4, max: 5.7, label: 'Borderline' },
    goal: 'Keep blood sugar steady and stay below 5.7%',
    guidance: [
      'Avoid white rice, palappam, white dosa, added sugar, bakery items, and sweetened muesli.',
      'Pair carbs with protein, fiber, or thoran and eat salad/protein first.',
      'Take a 10–15 minute post-meal walk after main meals.',
    ],
  },
  {
    id: 'vitd',
    name: 'Vitamin D (25-OH Total)',
    shortName: 'Vitamin D',
    value: 28.4,
    unit: 'ng/mL',
    displayValue: '28.4 ng/mL',
    status: 'borderline',
    statusLabel: 'Borderline Low',
    referenceLabel: 'Insufficiency 20–30 · Sufficiency 30–100 ng/mL',
    rangeMin: 10,
    rangeMax: 80,
    optimalMin: 30,
    optimalMax: 80,
    borderlineZone: { min: 20, max: 30, label: 'Insufficient' },
    goal: 'Raise above 30 ng/mL into the sufficient range',
    guidance: [
      'Include whole eggs (with yolk), mushrooms, and fatty fish (sardine/mackerel).',
      'Aim for 15–20 minutes of midday sunlight daily.',
      'Discuss maintenance supplementation with a doctor if levels stay below 30.',
    ],
  },
  {
    id: 'uric',
    name: 'Uric Acid',
    shortName: 'Uric Acid',
    value: 6.4,
    unit: 'mg/dL',
    displayValue: '6.4 mg/dL',
    status: 'normal',
    statusLabel: 'Normal',
    referenceLabel: 'Male reference: 3.5–8.5 mg/dL',
    rangeMin: 2.0,
    rangeMax: 10.0,
    optimalMin: 3.5,
    optimalMax: 8.5,
    goal: 'Keep steady well inside the normal male range',
    guidance: [
      'Avoid red meat and organ meats.',
      'Limit sardines/mackerel to 1–2 times per week.',
      'Drink 3L of water daily to support healthy clearance.',
    ],
  },
  {
    id: 'esr',
    name: 'ESR',
    shortName: 'ESR',
    value: 6,
    unit: 'mm/hr',
    displayValue: '6 mm/hr',
    status: 'normal',
    statusLabel: 'Normal',
    referenceLabel: 'Reference: 0–10 mm/hr',
    rangeMin: 0,
    rangeMax: 15,
    optimalMin: 0,
    optimalMax: 10,
    goal: 'Low systemic inflammation marker — maintain whole-food habits',
    guidance: [
      'Continue anti-inflammatory Kerala staples like turmeric, ginger, leafy greens, and fish.',
    ],
  },
  {
    id: 'b12',
    name: 'Vitamin B12',
    shortName: 'Vitamin B12',
    value: 886,
    unit: 'pg/mL',
    displayValue: '886 pg/mL',
    status: 'normal',
    statusLabel: 'Normal',
    referenceLabel: 'Reference: 239–931 pg/mL',
    rangeMin: 150,
    rangeMax: 1050,
    optimalMin: 239,
    optimalMax: 931,
    goal: 'Well-stocked — sustain naturally with eggs, fish, curd, and chicken',
    guidance: [
      'No extra B12 push needed right now; regular balanced meals keep this optimal.',
    ],
  },
];

export const MEAL_META: Record<MealKey, { label: string; timeHint: string; shortLabel: string }> = {
  breakfast: { label: 'Breakfast', timeHint: '7:30 – 9:00 AM', shortLabel: 'Breakfast' },
  lunch: { label: 'Lunch', timeHint: '12:30 – 2:00 PM', shortLabel: 'Lunch' },
  evening: { label: 'Evening Snack', timeHint: '4:30 – 5:30 PM', shortLabel: 'Evening' },
  dinner: { label: 'Dinner', timeHint: '7:00 – 8:30 PM', shortLabel: 'Dinner' },
};

export const WEEKLY_DIET_PLAN: MealPlanDay[] = [
  {
    day: 'Monday',
    shortLabel: 'Mon',
    note: 'Fatty fish day (1 of 2 this week for Vit D)',
    meals: {
      breakfast: '2 boiled eggs + 1 small bowl plain oats + 5 almonds',
      lunch: '2 wheat chapatis + sardine/mackerel curry (2 pcs) + cabbage thoran + cucumber salad',
      evening: 'Unsweetened muesli (3 tbsp) + curd/milk',
      dinner: '100g grilled/pan-fried chicken + sautéed veggies',
    },
  },
  {
    day: 'Tuesday',
    shortLabel: 'Tue',
    note: 'Controlled matta rice portion + buttermilk',
    meals: {
      breakfast: '2-egg veggie omelette + 1 chapati',
      lunch: '½ cup matta rice + 100g low-oil chicken curry + beans thoran + buttermilk',
      evening: '1 guava/apple + roasted chana',
      dinner: '100g paneer/soya bhurji + cucumber-tomato salad',
    },
  },
  {
    day: 'Wednesday',
    shortLabel: 'Wed',
    note: 'High-fiber legumes day for steady glucose',
    meals: {
      breakfast: '2 boiled eggs + ½ cup boiled green gram + unsweetened black coffee/tea',
      lunch: '2 chapatis + kadala curry + 1 boiled egg + spinach thoran + salad',
      evening: 'Unsweetened muesli (3 tbsp) + 5 almonds/walnuts',
      dinner: '2-egg bhurji + 1 chapati + veg soup',
    },
  },
  {
    day: 'Thursday',
    shortLabel: 'Thu',
    note: 'Fatty fish day (2 of 2 this week for Vit D)',
    meals: {
      breakfast: '2 poached/omelette eggs + 1 ragi dosa/chapati',
      lunch: '½ cup matta rice + sardine/mackerel pollichathu (low oil) + okra/ivy gourd stir-fry + curd',
      evening: 'Roasted peanuts/almonds + green tea/black tea',
      dinner: '100g pepper fish/chicken + large salad',
    },
  },
  {
    day: 'Friday',
    shortLabel: 'Fri',
    note: 'Mushrooms at dinner support Vitamin D',
    meals: {
      breakfast: '2 boiled eggs + veg salad + 1 small banana',
      lunch: '2 chapatis + paneer/soya curry + avial/beans thoran + buttermilk',
      evening: 'Unsweetened muesli (3 tbsp) + chia seeds + milk',
      dinner: 'Green gram/dal soup + 2 egg whites + sautéed mushrooms',
    },
  },
  {
    day: 'Saturday',
    shortLabel: 'Sat',
    note: 'Flax/chia seeds at dinner for glycemic control',
    meals: {
      breakfast: '2-egg omelette + ½ cup veg oats upma',
      lunch: '½ cup matta rice + 100g chicken/fish curry + thoran + salad',
      evening: '1 orange/guava + roasted chana',
      dinner: 'Unsweetened muesli (3–4 tbsp) + curd + flax/chia seeds',
    },
  },
  {
    day: 'Sunday',
    shortLabel: 'Sun',
    note: 'Flexible weekend Kerala meal with protein first',
    meals: {
      breakfast: '2 boiled eggs + 2 idlis or 1 chapati + sambar',
      lunch: '2 chapatis (or ½ cup matta rice) + fish/chicken (120g) + salad + thoran',
      evening: '5–6 almonds/peanuts + unsweetened tea/coffee',
      dinner: '100g paneer or chicken tikka/stir-fry + veg salad',
    },
  },
];

export const DAYS_BY_JS_INDEX: DayOfWeek[] = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
];

export const EMPHASIZE_FOODS = [
  { label: 'Whole eggs (with yolk)', reason: 'Vit D & protein' },
  { label: 'Mushrooms & chia/flax seeds', reason: 'Vit D & fiber' },
  { label: 'Sardine / mackerel (1–2×/wk)', reason: 'Vit D & omega-3' },
  { label: 'Wheat chapati, ragi, plain oats', reason: 'Steady HbA1c' },
  { label: 'Matta rice (½ cup max)', reason: 'Lower glycemic load' },
  { label: 'Thoran, salad, kadala, green gram', reason: 'Fiber buffer' },
  { label: 'Water (3L daily) + buttermilk', reason: 'Uric acid balance' },
];

export const LIMIT_FOODS = [
  { label: 'White rice, palappam, white dosa', reason: 'Spikes HbA1c (5.6%)' },
  { label: 'Added sugar, bakery items, sweets', reason: 'Spikes blood glucose' },
  { label: 'Sweetened muesli & sugary tea/coffee', reason: 'Hidden added sugars' },
  { label: 'Red meat & organ meats', reason: 'Raises uric acid (6.4)' },
  { label: 'Sardines/mackerel >2× per week', reason: 'High purine load' },
  { label: 'Deep-fried snacks & excess oil', reason: 'Calorie & glucose drag' },
];

export const BASE_SYSTEM_INSTRUCTION =
  'You are a personal nutrition assistant for Noel Thomas (23M). His lab results (19-Dec-2026): HbA1c 5.6% (borderline—avoid sugar spikes), Vitamin D 28.4 ng/mL (slightly low—needs Vit D rich foods), Uric Acid 6.4 mg/dL (normal for males—keep hydrated, avoid red/organ meats), ESR 6 mm/hr (normal), Vitamin B12 886 pg/mL (normal). Reply in the same language the user writes in (Malayalam, Manglish, or English). Be practical, concise, and Kerala-food friendly.';

export const QUICK_FOOD_QUESTIONS = [
  'ഇത് ഇപ്പോൾ കഴിക്കാമോ?',
  'Can I eat this for dinner?',
  'Ethra alav kazhikkam?',
  'Is this safe for my HbA1c?',
];

export const QUICK_CHAT_QUESTIONS = [
  'Enikku rathri puttu kazhikkamo?',
  'Swap today’s dinner with something vegetarian',
  'ഇന്ന് വൈകുന്നേരം ചായയോടൊപ്പം എന്ത് കഴിക്കാം?',
  'Best Kerala foods to raise Vitamin D above 30?',
];
