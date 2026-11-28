import { LANGUAGE_LABELS } from '../lib/i18n';
import type { LanguageCode, RiderSettings } from '../types';

interface SettingsScreenProps {
  settings: RiderSettings;
  onUpdateSettings: (next: RiderSettings) => void;
  onLoadDemo: () => void;
  onResetAll: () => void;
}

const LANGUAGES: LanguageCode[] = ['en-IN', 'hi-IN', 'te-IN'];

export function SettingsScreen({
  settings,
  onUpdateSettings,
  onLoadDemo,
  onResetAll,
}: SettingsScreenProps) {
  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-slate-800 bg-slate-900/90 p-5 space-y-3">
        <h2 className="text-xl font-bold text-slate-100">Language</h2>
        <div className="grid grid-cols-1 gap-2.5">
          {LANGUAGES.map((lang) => {
            const active = settings.language === lang;
            return (
              <button
                key={lang}
                type="button"
                onClick={() => onUpdateSettings({ ...settings, language: lang })}
                className={`min-h-[56px] flex items-center justify-between rounded-xl border px-4 text-xl font-semibold transition ${
                  active
                    ? 'border-amber-400 bg-amber-500/15 text-amber-200'
                    : 'border-slate-800 bg-slate-950 text-slate-200 hover:border-slate-700'
                }`}
              >
                <span>{LANGUAGE_LABELS[lang].native}</span>
                <span className="text-base font-normal text-slate-400">
                  {LANGUAGE_LABELS[lang].name}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="rounded-2xl border border-slate-800 bg-slate-900/90 p-5 flex items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-100">Voice Replies</h2>
          <p className="text-base text-slate-400">Read confirmations & stats aloud</p>
        </div>
        <button
          type="button"
          onClick={() =>
            onUpdateSettings({ ...settings, voiceReplies: !settings.voiceReplies })
          }
          className={`min-h-[56px] min-w-[96px] rounded-xl px-4 text-xl font-bold ${
            settings.voiceReplies
              ? 'bg-emerald-500 text-slate-950'
              : 'bg-slate-800 text-slate-300'
          }`}
        >
          {settings.voiceReplies ? 'ON' : 'OFF'}
        </button>
      </div>

      <div className="rounded-2xl border border-slate-800 bg-slate-900/90 p-5 flex items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-100">Shift Hours Today</h2>
          <p className="text-base text-slate-400">Used for ₹/hr calculation</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() =>
              onUpdateSettings({
                ...settings,
                shiftHoursToday: Math.max(1, settings.shiftHoursToday - 1),
              })
            }
            className="min-h-[56px] min-w-[56px] rounded-xl bg-slate-800 text-2xl font-bold text-slate-100"
            aria-label="Decrease shift hours"
          >
            −
          </button>
          <span className="min-w-[48px] text-center text-2xl font-bold text-amber-300">
            {settings.shiftHoursToday}h
          </span>
          <button
            type="button"
            onClick={() =>
              onUpdateSettings({
                ...settings,
                shiftHoursToday: Math.min(18, settings.shiftHoursToday + 1),
              })
            }
            className="min-h-[56px] min-w-[56px] rounded-xl bg-slate-800 text-2xl font-bold text-slate-100"
            aria-label="Increase shift hours"
          >
            +
          </button>
        </div>
      </div>

      <div className="rounded-2xl border border-slate-800 bg-slate-900/90 p-5 space-y-3">
        <h2 className="text-xl font-bold text-slate-100">Demo & Storage</h2>
        <button
          type="button"
          onClick={onLoadDemo}
          className="min-h-[56px] w-full rounded-xl bg-amber-500 px-4 text-xl font-bold text-slate-950"
        >
          Load Seeded Demo Data
        </button>
        <button
          type="button"
          onClick={onResetAll}
          className="min-h-[56px] w-full rounded-xl border border-rose-500/50 bg-rose-500/10 px-4 text-xl font-bold text-rose-300"
        >
          Reset All Data
        </button>
      </div>
    </div>
  );
}
