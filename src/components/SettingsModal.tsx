import React, { useEffect, useRef, useState } from 'react';
import {
  CheckCircle2,
  Download,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  RotateCcw,
  X,
} from 'lucide-react';
import { formatGeminiError, testGeminiConnection } from '../services/gemini';
import type { AppSettings, DailyProgress, FoodCatalogItem, FoodCheckEntry } from '../types';
import { exportBackupJson } from '../utils/storage';

interface SettingsModalProps {
  open: boolean;
  settings: AppSettings;
  effectiveApiKey: string;
  keySource: 'localStorage' | 'env' | 'none';
  progressMap: Record<string, DailyProgress>;
  foodChecks: FoodCheckEntry[];
  customFoods: FoodCatalogItem[];
  onClose: () => void;
  onSaveSettings: (next: AppSettings) => void;
  onResetAllData: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  open,
  settings,
  effectiveApiKey,
  keySource,
  progressMap,
  foodChecks,
  customFoods,
  onClose,
  onSaveSettings,
  onResetAllData,
}) => {
  const [apiKeyInput, setApiKeyInput] = useState(settings.apiKey);
  const [startDateInput, setStartDateInput] = useState(settings.startDate);
  const [showKey, setShowKey] = useState(false);
  const [testing, setTesting] = useState(false);
  const [testMessage, setTestMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const closeTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (closeTimerRef.current !== null) {
        window.clearTimeout(closeTimerRef.current);
      }
    };
  }, []);

  if (!open) return null;

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveSettings({
      apiKey: apiKeyInput.trim(),
      startDate: startDateInput || settings.startDate,
    });
    setTestMessage({ ok: true, text: 'Settings saved locally.' });
    closeTimerRef.current = window.setTimeout(() => onClose(), 400);
  };

  const handleTest = async () => {
    const keyToTest = apiKeyInput.trim() || effectiveApiKey.trim();
    if (!keyToTest) {
      setTestMessage({ ok: false, text: 'Paste a Gemini API key first to test.' });
      return;
    }
    setTesting(true);
    setTestMessage(null);
    try {
      await testGeminiConnection(keyToTest);
      setTestMessage({ ok: true, text: 'Connected to gemini-3.5-flash-lite successfully!' });
    } catch (err) {
      setTestMessage({ ok: false, text: formatGeminiError(err) });
    } finally {
      setTesting(false);
    }
  };

  const handleExport = () => {
    const json = exportBackupJson(settings, progressMap, foodChecks, customFoods);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `fitit-noel-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/75 p-0 backdrop-blur-[3px] sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-t-3xl border border-[#23272B] bg-[#111315] p-5 shadow-2xl sm:rounded-3xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <div>
            <h2 id="settings-title" className="text-base font-bold text-[#F4F5F6]">
              Settings &amp; API Key
            </h2>
            <p className="text-xs text-[#9CA6A2]">
              Saved privately in this browser&apos;s localStorage
            </p>
          </div>
          <button
            type="button"
            aria-label="Close settings"
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-full bg-[#1A1D20] text-[#9CA6A2] hover:bg-[#252A2E] hover:text-[#F4F5F6]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSave} className="mt-4 space-y-4">
          {/* Gemini API Key */}
          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label
                htmlFor="gemini-key-input"
                className="flex items-center gap-1.5 text-xs font-bold text-[#F4F5F6]"
              >
                <KeyRound className="h-3.5 w-3.5 text-[#34D399]" />
                Gemini API Key
              </label>
              <span
                className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                  keySource === 'none'
                    ? 'bg-[#271C08] text-[#FCD34D]'
                    : 'bg-[#0E241C] text-[#6EE7B7]'
                }`}
              >
                {keySource === 'localStorage'
                  ? 'Active (Saved locally)'
                  : keySource === 'env'
                    ? 'Active (from .env)'
                    : 'Not configured'}
              </span>
            </div>

            <div className="relative flex items-center">
              <input
                id="gemini-key-input"
                type={showKey ? 'text' : 'password'}
                value={apiKeyInput}
                onChange={(e) => setApiKeyInput(e.target.value)}
                placeholder="AIza... or AQ..."
                className="w-full rounded-xl border border-[#2A3036] bg-[#16191C] py-2.5 pl-3 pr-10 font-mono text-xs text-[#F4F5F6] placeholder:text-[#6E7874] focus:border-[#10B981] focus:bg-[#0F1214] focus:outline-none focus:ring-2 focus:ring-[#10B981]/20"
              />
              <button
                type="button"
                aria-label={showKey ? 'Hide API key' : 'Show API key'}
                onClick={() => setShowKey((s) => !s)}
                className="absolute right-2.5 text-[#6E7874] hover:text-[#F4F5F6]"
              >
                {showKey ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>

            <div className="mt-2 flex items-center justify-between gap-2">
              <button
                type="button"
                disabled={testing}
                onClick={handleTest}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#1A1D20] px-2.5 py-1.5 text-[11px] font-semibold text-[#F4F5F6] transition hover:bg-[#252A2E] disabled:opacity-50"
              >
                {testing ? <Loader2 className="h-3 w-3 animate-spin" /> : <CheckCircle2 className="h-3 w-3 text-[#34D399]" />}
                Test Key
              </button>
              {apiKeyInput && (
                <button
                  type="button"
                  onClick={() => {
                    setApiKeyInput('');
                    setTestMessage(null);
                  }}
                  className="text-[11px] font-semibold text-[#F87171] hover:underline"
                >
                  Clear field
                </button>
              )}
            </div>

            <p className="mt-1.5 text-[11px] leading-relaxed text-[#6E7874]">
              For local dev you can also set <code className="rounded bg-[#1A1D20] px-1 text-[#C8D0CC]">GEMINI_API_KEY</code> in <code className="rounded bg-[#1A1D20] px-1 text-[#C8D0CC]">.env.local</code>. Avoid committing keys to GitHub.
            </p>
          </div>

          {testMessage && (
            <div
              className={`rounded-xl px-3 py-2 text-xs font-medium ${
                testMessage.ok
                  ? 'border border-[#1F5441] bg-[#0E241C] text-[#6EE7B7]'
                  : 'border border-[#6E2329] bg-[#251013] text-[#FCA5A5]'
              }`}
            >
              {testMessage.text}
            </div>
          )}

          {/* 30-Day Start Date */}
          <div>
            <label
              htmlFor="start-date-input"
              className="mb-1.5 block text-xs font-bold text-[#F4F5F6]"
            >
              30-Day Cycle Start Date (Day 1)
            </label>
            <input
              id="start-date-input"
              type="date"
              value={startDateInput}
              onChange={(e) => setStartDateInput(e.target.value)}
              className="w-full rounded-xl border border-[#2A3036] bg-[#16191C] px-3 py-2.5 text-xs font-medium text-[#F4F5F6] focus:border-[#10B981] focus:bg-[#0F1214] focus:outline-none"
            />
          </div>

          <button
            type="submit"
            className="w-full rounded-xl bg-[#147C5B] py-2.5 text-sm font-bold text-white transition hover:bg-[#18916B]"
          >
            Save Settings
          </button>
        </form>

        {/* Data Management */}
        <div className="mt-4 flex items-center justify-between gap-2 border-t border-[#23272B] pt-4">
          <button
            type="button"
            onClick={handleExport}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#23272B] bg-[#1A1D20] px-3 py-2 text-xs font-semibold text-[#F4F5F6] transition hover:bg-[#252A2E]"
          >
            <Download className="h-3.5 w-3.5" />
            Export Backup
          </button>

          {confirmReset ? (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  onResetAllData();
                  setConfirmReset(false);
                  onClose();
                }}
                className="rounded-xl bg-[#B91C1C] px-3 py-2 text-xs font-bold text-white"
              >
                Confirm Reset
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="text-xs font-semibold text-[#9CA6A2]"
              >
                Cancel
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold text-[#F87171] transition hover:bg-[#2A1215]"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset Progress
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
