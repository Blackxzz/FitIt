# FitIt — My 30-Day Diet & Health Companion

A mobile-friendly personal diet tracker and Gemini-powered food assistant built for **Noel Thomas** (23Y, Male) using React, Vite, Tailwind CSS, TypeScript, and the official `@google/genai` SDK (`gemini-3.5-flash-lite`).

## Features

- **Today's Diet Plan & 30-Day Tracker**
  - Repeating 7-day Kerala-friendly meal plan (Breakfast, Lunch, Evening Snack, Dinner) with completion checkboxes.
  - Interactive **30-Day Tracker** strip and full 30-day grid showing daily completion dots and streak.
  - Daily **Water Tracker (3L target)**, **Midday Sunlight Tracker (15–20 min)**, and **Post-meal Walk Tracker (10–15 min)**.
  - Full 7-day menu preview modal and `localStorage` persistence.
- **Gemini Food-Photo Checker ("Can I Eat This?")**
  - Upload or take a photo of any meal/snack and ask a question in **Malayalam**, **Manglish**, or **English**.
  - Returns a structured verdict (**✅ Safe** / **⚠️ Eat in small portion** / **❌ Better to avoid**), biomarker-specific reasoning (HbA1c 5.6%, Vitamin D 28.4 ng/mL, Uric Acid 6.4 mg/dL), and a practical Kerala-friendly balancing tip.
  - Saves recent checks locally with compact thumbnails.
- **Personal Diet Q&A Chat**
  - Multi-turn chat pre-loaded with Noel's lab results, 7-day meal plan, and today's logged progress.
- **Lab Report Summary Card**
  - Displays all 5 blood test values (19-Dec-2026) with visual reference-range bars, status badges, and daily food guidelines alongside live 30-day adherence averages.
- **Settings & Backup**
  - Paste your `GEMINI_API_KEY` inside the app (saved in `localStorage`), test connectivity, adjust your Day 1 start date, export JSON progress backups, or reset progress.

## Quick Start

```bash
npm install
npm run dev
```

### Configuring `GEMINI_API_KEY`

You can configure your Gemini API key in either of two ways:

1. **In-app Settings Modal (recommended for quick use):** Click **Add API Key / Settings** in the top-right header and paste your key. It stays in your browser's `localStorage`.
2. **Environment file (local dev):** Copy `.env.example` to `.env.local` and set:
   ```env
   GEMINI_API_KEY=your_key_here
   ```
   `.env.local` is gitignored so your key is never committed.

## Build for Production

```bash
npm run build
npm run preview
```

## Install as an App

### Option 1: Installable PWA (Android, iOS & Desktop)
Open the built/deployed site in Chrome, Edge, or Safari and tap **Install App** / **Add to Home Screen**. Includes offline caching via service worker (`vite-plugin-pwa`), custom FitIt icons, and standalone full-screen mode.

### Option 2: Native Android APK (Capacitor)
The Android wrapper lives in `android/` (`com.fitit.dietcompanion`).

```bash
# 1. Rebuild web bundle and sync into Android project
npm run android:sync

# 2. Compile debug APK (requires JDK 21 & Android SDK 37)
cd android
.\gradlew.bat assembleDebug
```

The installable APK is output to:
`android/app/build/outputs/apk/debug/app-debug.apk`

Transfer it to your Android phone and tap to install (enable "Install unknown apps" if prompted).

> **Note:** This app tracks personal nutrition habits and is not a substitute for professional medical advice.
