import {
  AlertCircle,
  BarChart3,
  Check,
  History,
  Home,
  Mic,
  MicOff,
  Navigation,
  Send,
  Settings,
  ShieldAlert,
  Volume2,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { HistoryScreen } from './components/HistoryScreen';
import { SafetyOverlay } from './components/SafetyOverlay';
import { SettingsScreen } from './components/SettingsScreen';
import { TodayScreen } from './components/TodayScreen';
import {
  formatConfirmationPrompt,
  generateComplaintDraft,
  getDiscardedMessage,
  getRetryMessage,
  getSavedMessage,
  getSimulatedGps,
  SAMPLE_CHIPS,
} from './lib/i18n';
import { parseUtterance } from './lib/parser';
import {
  abortActiveRecognition,
  isAndroidDevice,
  isSpeechOutputActive,
  isSpeechRecognitionSupported,
  mapSpeechErrorMessage,
  sampleNoiseLevel,
  speakText,
  startNoiseMeter,
  startSpeechRecognition,
  stopSpeaking,
} from './lib/speech';
import {
  computeTodayStats,
  createSeedEntries,
  loadEntries,
  loadSettings,
  saveEntries,
  saveSettings,
} from './lib/storage';
import type { LanguageCode, ParsedIntent, RiderEntry, RiderSettings } from './types';

type Tab = 'home' | 'today' | 'history' | 'settings';

interface NextOrderPrompt {
  platform: string;
  pickup: string;
  drop: string;
  payout: number;
}

const DEMO_NEXT_ORDER: NextOrderPrompt = {
  platform: 'Swiggy',
  pickup: 'Paradise Biryani, Madhapur',
  drop: 'Cyber Towers Gate 2 (2.4 km)',
  payout: 65,
};

export function App() {
  const [tab, setTab] = useState<Tab>('home');
  const [entries, setEntries] = useState<RiderEntry[]>(() => loadEntries());
  const [settings, setSettings] = useState<RiderSettings>(() => loadSettings());

  const [listening, setListening] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [replyText, setReplyText] = useState('Tap the mic or a sample chip to start.');
  const [needsRetry, setNeedsRetry] = useState(false);
  const [noVoiceWarning, setNoVoiceWarning] = useState(false);

  const [pendingIntent, setPendingIntent] = useState<ParsedIntent | null>(null);
  const [nextOrderPending, setNextOrderPending] = useState<NextOrderPrompt | null>(null);
  const [safetyOpen, setSafetyOpen] = useState(false);

  const [noiseLevel, setNoiseLevel] = useState(0);
  const [highNoise, setHighNoise] = useState(false);
  const [micBanner, setMicBanner] = useState<string | null>(() =>
    isSpeechRecognitionSupported()
      ? null
      : 'Voice mic is not supported in this browser. Use the sample chips or type below.',
  );

  const [typedInput, setTypedInput] = useState('');

  const stopRecRef = useRef<(() => void) | null>(null);
  const stopNoiseRef = useRef<(() => void) | null>(null);
  const listenTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const listenDelayRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const safetyOpenRef = useRef(safetyOpen);
  const beginRecognitionRef = useRef<(allowDesktopRetry?: boolean) => void>(() => {});

  useEffect(() => {
    safetyOpenRef.current = safetyOpen;
  }, [safetyOpen]);

  useEffect(() => {
    saveEntries(entries);
  }, [entries]);

  useEffect(() => {
    saveSettings(settings);
  }, [settings]);

  const stats = useMemo(
    () => computeTodayStats(entries, settings.shiftHoursToday),
    [entries, settings.shiftHoursToday],
  );

  const clearListenTimers = useCallback(() => {
    if (listenTimeoutRef.current) {
      clearTimeout(listenTimeoutRef.current);
      listenTimeoutRef.current = null;
    }
    if (listenDelayRef.current) {
      clearTimeout(listenDelayRef.current);
      listenDelayRef.current = null;
    }
  }, []);

  const stopListening = useCallback(() => {
    clearListenTimers();
    abortActiveRecognition();
    stopRecRef.current = null;
    stopNoiseRef.current?.();
    stopNoiseRef.current = null;
    setListening(false);
    if (!isAndroidDevice()) {
      setNoiseLevel(0);
      setHighNoise(false);
    }
  }, [clearListenTimers]);

  const say = useCallback(
    async (text: string, listenAfter = false) => {
      setReplyText(text);
      const res = await speakText(text, settings.language, settings.voiceReplies);
      setNoVoiceWarning(res.reason === 'no-voice');
      if (listenAfter && isSpeechRecognitionSupported()) {
        if (listenDelayRef.current) clearTimeout(listenDelayRef.current);
        listenDelayRef.current = setTimeout(() => {
          beginRecognitionRef.current(true);
        }, 300);
      }
    },
    [settings.language, settings.voiceReplies],
  );

  useEffect(() => {
    if (!safetyOpen) {
      clearListenTimers();
      return;
    }
    if (!isSpeechRecognitionSupported()) return;
    let cancelled = false;
    void speakText('Emergency SOS. Say cancel to stop.', settings.language, settings.voiceReplies).then(
      () => {
        if (cancelled || !safetyOpenRef.current) return;
        listenDelayRef.current = setTimeout(() => {
          if (safetyOpenRef.current) {
            beginRecognitionRef.current(true);
          }
        }, 300);
      },
    );
    return () => {
      cancelled = true;
    };
  }, [clearListenTimers, safetyOpen, settings.language, settings.voiceReplies]);

  const commitPendingIntent = useCallback(
    (intent: ParsedIntent) => {
      const nowIso = new Date().toISOString();
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      let newEntry: RiderEntry | null = null;

      if (intent.intent === 'log_expense') {
        newEntry = {
          id,
          kind: 'expense',
          category: intent.category,
          amount: intent.amount,
          timestamp: nowIso,
          transcript: intent.raw,
        };
      } else if (intent.intent === 'log_earning') {
        newEntry = {
          id,
          kind: 'earning',
          platform: intent.platform,
          amount: intent.amount,
          timestamp: nowIso,
          transcript: intent.raw,
        };
      } else if (intent.intent === 'log_tip') {
        newEntry = {
          id,
          kind: 'tip',
          platform: intent.platform,
          amount: intent.amount,
          timestamp: nowIso,
          transcript: intent.raw,
        };
      } else if (intent.intent === 'report_delay') {
        const gps = getSimulatedGps();
        newEntry = {
          id,
          kind: 'dispute',
          disputeType: 'delay',
          platform: intent.platform,
          minutes: intent.minutes,
          timestamp: nowIso,
          gps,
          transcript: intent.raw,
          complaintDraft: generateComplaintDraft({
            disputeType: 'delay',
            platform: intent.platform,
            minutes: intent.minutes,
            timestamp: nowIso,
            gps,
          }),
        };
      } else if (intent.intent === 'report_wrong_address') {
        const gps = getSimulatedGps();
        newEntry = {
          id,
          kind: 'dispute',
          disputeType: 'wrong_address',
          platform: intent.platform,
          timestamp: nowIso,
          gps,
          transcript: intent.raw,
          complaintDraft: generateComplaintDraft({
            disputeType: 'wrong_address',
            platform: intent.platform,
            timestamp: nowIso,
            gps,
          }),
        };
      }

      if (newEntry) {
        setEntries((prev) => [newEntry!, ...prev]);
      }
      setPendingIntent(null);
      setNeedsRetry(false);
      void say(getSavedMessage(settings.language));
    },
    [say, settings.language],
  );

  const handleConfirmYes = useCallback(() => {
    if (nextOrderPending) {
      setNextOrderPending(null);
      void say(`Accepted ${nextOrderPending.platform} order for ₹${nextOrderPending.payout}.`);
      return;
    }
    if (pendingIntent) {
      commitPendingIntent(pendingIntent);
    }
  }, [commitPendingIntent, nextOrderPending, pendingIntent, say]);

  const handleConfirmNo = useCallback(() => {
    if (nextOrderPending) {
      setNextOrderPending(null);
      void say('Order skipped.');
      return;
    }
    if (pendingIntent) {
      setPendingIntent(null);
      setNeedsRetry(false);
      void say(getDiscardedMessage(settings.language));
    }
  }, [nextOrderPending, pendingIntent, say, settings.language]);

  /**
   * Unified pipeline used by real Web Speech API, sample chips, and text fallback.
   */
  const processTranscript = useCallback(
    (rawText: string, confidence = 1) => {
      const cleaned = rawText.trim();
      setTranscript(cleaned);
      setNeedsRetry(false);

      const parsed = parseUtterance(cleaned, confidence);

      if (parsed.intent === 'emergency') {
        if (safetyOpen) return;
        setPendingIntent(null);
        setNextOrderPending(null);
        setSafetyOpen(true);
        return;
      }

      if (parsed.intent === 'cancel') {
        if (safetyOpen) {
          setSafetyOpen(false);
          void say('SOS cancelled.');
          return;
        }
        if (pendingIntent || nextOrderPending) {
          setPendingIntent(null);
          setNextOrderPending(null);
          void say(getDiscardedMessage(settings.language));
          return;
        }
        return;
      }

      // If waiting for yes/no on next-order demo or pending entry
      if (nextOrderPending) {
        if (parsed.intent === 'confirm_yes') {
          handleConfirmYes();
          return;
        }
        if (parsed.intent === 'confirm_no') {
          handleConfirmNo();
          return;
        }
        void say('Please answer yes or no.');
        return;
      }

      if (pendingIntent) {
        if (parsed.intent === 'confirm_yes') {
          handleConfirmYes();
          return;
        }
        if (parsed.intent === 'confirm_no') {
          handleConfirmNo();
          return;
        }
      }

      if (parsed.intent === 'query_net_today') {
        setPendingIntent(null);
        const msg =
          settings.language === 'hi-IN'
            ? `आज की शुद्ध कमाई ${stats.netEarnings} रुपये है, ${stats.perHour} रुपये प्रति घंटा।`
            : settings.language === 'te-IN'
              ? `ఈ రోజు నికర సంపాదన ${stats.netEarnings} రూపాయలు, గంటకు ${stats.perHour} రూపాయలు.`
              : `Net today is ${stats.netEarnings} rupees, at ${stats.perHour} rupees per hour.`;
        void say(msg);
        return;
      }

      if (parsed.intent === 'query_best_app') {
        setPendingIntent(null);
        if (stats.platformBreakdown.length === 0) {
          void say('No platform earnings logged today yet.');
          return;
        }
        const top = stats.platformBreakdown[0];
        const second = stats.platformBreakdown[1];
        const msg = second
          ? `${top.platform} paid best today with ₹${top.total}, ahead of ${second.platform} at ₹${second.total}.`
          : `${top.platform} paid best today with ₹${top.total}.`;
        void say(msg);
        return;
      }

      if (
        parsed.intent === 'log_expense' ||
        parsed.intent === 'log_earning' ||
        parsed.intent === 'log_tip' ||
        parsed.intent === 'report_delay' ||
        parsed.intent === 'report_wrong_address'
      ) {
        setPendingIntent(parsed);
        const prompt = formatConfirmationPrompt(parsed, settings.language);
        void say(prompt, true);
        return;
      }

      // Unknown / low confidence / missing amount
      setPendingIntent(null);
      setNeedsRetry(true);
      void say(getRetryMessage(settings.language));
    },
    [
      handleConfirmNo,
      handleConfirmYes,
      nextOrderPending,
      pendingIntent,
      safetyOpen,
      say,
      settings.language,
      stats.netEarnings,
      stats.perHour,
      stats.platformBreakdown,
    ],
  );

  const beginRecognitionOnly = useCallback(
    (allowDesktopRetry = true) => {
      if (!isSpeechRecognitionSupported()) {
        setMicBanner(
          'Voice mic is not supported in this browser. Use the sample chips or type below.',
        );
        setListening(false);
        return;
      }

      stopSpeaking();
      clearListenTimers();
      setListening(true);

      // 10-second listening timeout so UI never gets stuck
      listenTimeoutRef.current = setTimeout(() => {
        stopListening();
        setNeedsRetry(true);
        setReplyText("Didn't hear anything. Tap and speak again.");
      }, 10_000);

      const stopRec = startSpeechRecognition(settings.language, {
        onInterim: (text) => setTranscript(text),
        onFinal: (text, confidence) => {
          stopListening();
          processTranscript(text, confidence);
        },
        onError: (errCode) => {
          // On desktop, if audio-capture fails while live noise meter is open, release stream and retry once
          if (
            allowDesktopRetry &&
            !isAndroidDevice() &&
            (errCode === 'audio-capture' || errCode === 'service-not-allowed') &&
            stopNoiseRef.current
          ) {
            stopNoiseRef.current();
            stopNoiseRef.current = null;
            clearListenTimers();
            beginRecognitionRef.current(false);
            return;
          }

          stopListening();
          if (errCode === 'aborted') {
            return;
          }

          if (errCode === 'not-allowed') {
            setMicBanner(
              'Microphone permission blocked. Allow the microphone in Chrome site settings, or use the sample chips.',
            );
          } else if (errCode === 'unsupported') {
            setMicBanner(
              'Voice mic is not supported in this browser. Use the sample chips or type below.',
            );
          }

          const friendly = mapSpeechErrorMessage(errCode);
          if (friendly) {
            setNeedsRetry(true);
            setReplyText(friendly);
            if (!isSpeechOutputActive()) {
              void speakText(friendly, settings.language, settings.voiceReplies);
            }
          }
        },
        onEnd: () => {
          clearListenTimers();
          stopNoiseRef.current?.();
          stopNoiseRef.current = null;
          setListening(false);

          // Auto-restart ONLY for SOS countdown "cancel" listening, with 500ms delay
          if (safetyOpenRef.current && isSpeechRecognitionSupported()) {
            listenDelayRef.current = setTimeout(() => {
              if (safetyOpenRef.current) {
                beginRecognitionRef.current(false);
              }
            }, 500);
          }
        },
      });

      stopRecRef.current = stopRec;
    },
    [clearListenTimers, processTranscript, settings.language, settings.voiceReplies, stopListening],
  );

  useEffect(() => {
    beginRecognitionRef.current = beginRecognitionOnly;
  }, [beginRecognitionOnly]);

  const handleMicToggle = () => {
    if (listening) {
      stopListening();
      return;
    }

    if (!isSpeechRecognitionSupported()) {
      setMicBanner(
        'Voice mic is not supported in this browser. Use the sample chips or type below.',
      );
      return;
    }

    // Cancel any active speech output first, then listen
    stopSpeaking();
    clearListenTimers();
    setTranscript('');
    setNeedsRetry(false);
    setListening(true);

    if (isAndroidDevice()) {
      // On Android, take a short ~1.5s noise sample, release the stream completely, then start recognition
      void sampleNoiseLevel(
        1500,
        (level, isHigh) => {
          setNoiseLevel(level);
          setHighNoise(isHigh);
        },
        () => {
          setMicBanner(
            'Mic permission is blocked. Allow the microphone in Chrome site settings, or use the sample chips.',
          );
        },
      ).then(() => {
        beginRecognitionOnly(false);
      });
      return;
    }

    startNoiseMeter(
      (level, isHigh) => {
        setNoiseLevel(level);
        setHighNoise(isHigh);
      },
      () => {
        setMicBanner(
          'Mic permission is blocked. Allow the microphone in Chrome site settings, or use the sample chips.',
        );
      },
    ).then((stopFn) => {
      stopNoiseRef.current = stopFn;
    });

    beginRecognitionOnly(true);
  };

  const handleStartNextOrderDemo = () => {
    setPendingIntent(null);
    setNeedsRetry(false);
    setNextOrderPending(DEMO_NEXT_ORDER);
    const msg = `New ${DEMO_NEXT_ORDER.platform} order. Pickup at ${DEMO_NEXT_ORDER.pickup}. Drop at ${DEMO_NEXT_ORDER.drop}. Payout ₹${DEMO_NEXT_ORDER.payout}. Say yes or no.`;
    setTranscript('Next Order Demo');
    void say(msg, true);
  };

  const handleTypedSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!typedInput.trim()) return;
    processTranscript(typedInput, 1);
    setTypedInput('');
  };

  const handleLoadDemo = () => {
    const seed = createSeedEntries();
    setEntries(seed);
    setPendingIntent(null);
    setNeedsRetry(false);
    void say('Demo data loaded.');
  };

  const handleResetAll = () => {
    setEntries([]);
    setPendingIntent(null);
    setNextOrderPending(null);
    setNeedsRetry(false);
    setTranscript('');
    void say('All data cleared.');
  };

  const setLanguage = (language: LanguageCode) => {
    setSettings((prev) => ({ ...prev, language }));
  };

  return (
    <div className="min-h-dvh bg-[#090b10] text-slate-50 flex flex-col items-center">
      {safetyOpen && <SafetyOverlay onClose={() => setSafetyOpen(false)} />}

      <header className="w-full max-w-[430px] px-4 pt-3 pb-2 flex items-center justify-between gap-2 border-b border-slate-800/80">
        <div className="flex items-center gap-2 min-w-0">
          <div className="h-9 w-9 rounded-xl bg-amber-500 text-slate-950 flex items-center justify-center font-black text-xl shrink-0">
            आ
          </div>
          <div className="min-w-0">
            <h1 className="text-xl font-extrabold leading-tight truncate">Awaaz Rider</h1>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          {(['en-IN', 'hi-IN', 'te-IN'] as LanguageCode[]).map((lang) => {
            const label = lang === 'en-IN' ? 'EN' : lang === 'hi-IN' ? 'हिं' : 'తె';
            const active = settings.language === lang;
            return (
              <button
                key={lang}
                type="button"
                onClick={() => setLanguage(lang)}
                className={`min-h-[44px] min-w-[44px] rounded-lg px-2.5 text-base font-bold transition ${
                  active
                    ? 'bg-amber-500 text-slate-950'
                    : 'bg-slate-900 text-slate-300 border border-slate-800'
                }`}
              >
                {label}
              </button>
            );
          })}
          <button
            type="button"
            onClick={() => setSafetyOpen(true)}
            aria-label="Emergency SOS"
            className="min-h-[44px] min-w-[44px] rounded-lg bg-rose-600/20 border border-rose-500/40 text-rose-300 flex items-center justify-center"
          >
            <ShieldAlert className="h-5 w-5" />
          </button>
        </div>
      </header>

      <main className="w-full max-w-[430px] flex-1 px-4 py-4 pb-28 space-y-4">
        {tab === 'home' && (
          <div className="space-y-4">
            {micBanner && (
              <div
                role="status"
                className="rounded-2xl border border-amber-500/40 bg-amber-500/10 p-4 flex items-start gap-3 text-base text-amber-200"
              >
                <MicOff className="h-6 w-6 shrink-0 mt-0.5 text-amber-400" />
                <p>{micBanner}</p>
              </div>
            )}

            {/* Mic + Noise Meter */}
            <div className="rounded-3xl border border-slate-800 bg-slate-900/90 p-5 flex flex-col items-center text-center space-y-4">
              <div className="w-full flex items-center justify-between text-sm text-slate-400">
                <span>Ambient Noise</span>
                <span className={highNoise ? 'font-bold text-rose-400' : 'text-slate-400'}>
                  {highNoise ? 'Noise high, speak closer' : `${noiseLevel}%`}
                </span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-slate-800">
                <div
                  className={`h-full transition-all duration-150 ${
                    highNoise ? 'bg-rose-500' : 'bg-emerald-400'
                  }`}
                  style={{ width: `${Math.max(4, noiseLevel)}%` }}
                />
              </div>

              <button
                type="button"
                onClick={handleMicToggle}
                aria-label={listening ? 'Stop listening' : 'Tap to speak'}
                className={`w-28 h-28 min-w-[96px] min-h-[96px] rounded-full flex items-center justify-center shadow-xl transition active:scale-95 ${
                  listening
                    ? 'bg-rose-500 text-white ring-8 ring-rose-500/30 animate-pulse'
                    : 'bg-amber-500 text-slate-950 ring-8 ring-amber-500/20'
                }`}
              >
                <Mic className="h-12 w-12" />
              </button>

              <p className="text-xl font-bold text-slate-100">
                {listening
                  ? 'Listening…'
                  : pendingIntent || nextOrderPending
                    ? 'Say Yes / Haan / Avunu'
                    : 'Tap Mic & Speak'}
              </p>
            </div>

            {/* Live Transcript */}
            {transcript && (
              <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4">
                <p className="text-sm uppercase tracking-wider text-slate-400">Heard</p>
                <p className="mt-1 text-xl font-semibold text-slate-100 break-words">
                  “{transcript}”
                </p>
              </div>
            )}

            {/* Reply / Confirmation Card */}
            <div className="rounded-2xl border border-slate-700 bg-slate-900 p-5 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-2 text-sm font-semibold uppercase tracking-wider text-amber-300">
                  <Volume2 className="h-4 w-4" />
                  Awaaz Reply
                </span>
                {noVoiceWarning && (
                  <span className="text-xs rounded-md bg-slate-800 px-2 py-1 text-slate-300">
                    Text-only (no voice for this language)
                  </span>
                )}
              </div>

              <p data-testid="reply-text" className="text-2xl font-bold leading-snug text-slate-50">
                {replyText}
              </p>

              {(pendingIntent || nextOrderPending) && (
                <div className="grid grid-cols-2 gap-3 pt-1">
                  <button
                    type="button"
                    onClick={handleConfirmYes}
                    className="min-h-[56px] inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-500 px-4 text-xl font-extrabold text-slate-950 active:scale-[0.99]"
                  >
                    <Check className="h-6 w-6" />
                    YES / HAAN
                  </button>
                  <button
                    type="button"
                    onClick={handleConfirmNo}
                    className="min-h-[56px] inline-flex items-center justify-center gap-2 rounded-xl bg-rose-600 px-4 text-xl font-extrabold text-white active:scale-[0.99]"
                  >
                    <X className="h-6 w-6" />
                    NO / NAHI
                  </button>
                </div>
              )}

              {needsRetry && !pendingIntent && (
                <button
                  type="button"
                  onClick={handleMicToggle}
                  className="min-h-[56px] w-full inline-flex items-center justify-center gap-2 rounded-xl bg-amber-500 px-4 text-xl font-bold text-slate-950"
                >
                  <AlertCircle className="h-6 w-6" />
                  Try Again
                </button>
              )}
            </div>

            {/* Sample Chips */}
            <div className="space-y-2">
              <p className="text-base font-semibold text-slate-300">Try a sample</p>
              <div className="flex flex-wrap gap-2">
                {SAMPLE_CHIPS[settings.language].map((chip) => (
                  <button
                    key={chip.utterance}
                    type="button"
                    onClick={() => processTranscript(chip.utterance, 1)}
                    className="min-h-[56px] rounded-xl border border-slate-700 bg-slate-900 px-4 py-2 text-lg font-semibold text-slate-100 hover:border-amber-400 active:scale-[0.98]"
                  >
                    {chip.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Text Fallback */}
            <form onSubmit={handleTypedSubmit} className="flex gap-2">
              <input
                type="text"
                value={typedInput}
                onChange={(e) => setTypedInput(e.target.value)}
                placeholder="No mic? Type here (e.g. petrol 150)"
                aria-label="No mic? Type here"
                className="min-h-[56px] flex-1 min-w-0 rounded-xl border border-slate-700 bg-slate-950 px-4 text-lg text-slate-100 placeholder:text-slate-500 focus:border-amber-400 focus:outline-none"
              />
              <button
                type="submit"
                aria-label="Send command"
                className="min-h-[56px] min-w-[56px] rounded-xl bg-amber-500 px-4 text-slate-950 flex items-center justify-center font-bold"
              >
                <Send className="h-6 w-6" />
              </button>
            </form>

            {/* Secondary Feature: Next Order Demo */}
            <button
              type="button"
              onClick={handleStartNextOrderDemo}
              className="min-h-[56px] w-full inline-flex items-center justify-center gap-2 rounded-2xl border border-slate-700 bg-slate-900/80 px-4 text-xl font-bold text-slate-200 hover:border-amber-400"
            >
              <Navigation className="h-5 w-5 text-amber-400" />
              Next-Order Voice Demo
            </button>
          </div>
        )}

        {tab === 'today' && (
          <TodayScreen
            stats={stats}
            shiftHours={settings.shiftHoursToday}
            hasEntries={entries.length > 0}
            onLoadDemo={handleLoadDemo}
          />
        )}

        {tab === 'history' && (
          <HistoryScreen entries={entries} onLoadDemo={handleLoadDemo} />
        )}

        {tab === 'settings' && (
          <SettingsScreen
            settings={settings}
            onUpdateSettings={setSettings}
            onLoadDemo={handleLoadDemo}
            onResetAll={handleResetAll}
          />
        )}
      </main>

      <nav
        aria-label="Primary"
        className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-[430px] border-t border-slate-800 bg-[#090b10]/95 backdrop-blur px-2 py-2 grid grid-cols-4 gap-1"
      >
        {(
          [
            { id: 'home', label: 'Home', Icon: Home },
            { id: 'today', label: 'Today', Icon: BarChart3 },
            { id: 'history', label: 'History', Icon: History },
            { id: 'settings', label: 'Settings', Icon: Settings },
          ] as const
        ).map(({ id, label, Icon }) => {
          const active = tab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`min-h-[56px] flex flex-col items-center justify-center rounded-xl text-sm font-bold transition ${
                active ? 'bg-amber-500/15 text-amber-300' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Icon className="h-6 w-6" />
              <span className="mt-0.5">{label}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}

export default App;
