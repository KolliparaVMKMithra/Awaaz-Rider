import type { LanguageCode } from '../types';

export interface SpeechRecognitionAlternativeLike {
  transcript: string;
  confidence: number;
}

export interface SpeechRecognitionResultLike {
  isFinal: boolean;
  0: SpeechRecognitionAlternativeLike;
}

export interface SpeechRecognitionEventLike {
  results: ArrayLike<SpeechRecognitionResultLike>;
}

export interface SpeechRecognitionErrorEventLike {
  error: string;
}

export interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  continuous: boolean;
  onresult: ((ev: SpeechRecognitionEventLike) => void) | null;
  onerror: ((ev: SpeechRecognitionErrorEventLike) => void) | null;
  onnomatch: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

export type SpeechRecognitionCtor = new () => SpeechRecognitionLike;

function getSpeechRecognitionCtor(): SpeechRecognitionCtor | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

export function isSpeechRecognitionSupported(): boolean {
  return getSpeechRecognitionCtor() !== null;
}

export function isAndroidDevice(): boolean {
  return typeof navigator !== 'undefined' && /Android/i.test(navigator.userAgent);
}

export const SPEECH_ERROR_MESSAGES: Record<string, string> = {
  'audio-capture':
    'Mic is busy. Close other apps using the mic (calls, screen recorders, voice assistants) and tap again.',
  'service-not-allowed':
    'Mic is busy. Close other apps using the mic (calls, screen recorders, voice assistants) and tap again.',
  'not-allowed':
    'Mic permission is blocked. Allow the microphone in Chrome site settings, or use the sample chips.',
  'no-speech': "Didn't hear anything. Tap and speak again.",
  network: 'Speech recognition needs internet.',
};

export function mapSpeechErrorMessage(errorCode: string): string | null {
  if (errorCode === 'aborted') return null;
  return SPEECH_ERROR_MESSAGES[errorCode] ?? "Didn't hear anything. Tap and speak again.";
}

export interface RecognizerCallbacks {
  onInterim: (text: string) => void;
  onFinal: (text: string, confidence: number) => void;
  onError: (errorCode: string) => void;
  onEnd: () => void;
}

let activeRecognition: SpeechRecognitionLike | null = null;
let speechOutputActive = false;

export function isSpeechOutputActive(): boolean {
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    return speechOutputActive || Boolean(window.speechSynthesis.speaking);
  }
  return speechOutputActive;
}

export function abortActiveRecognition(): void {
  if (!activeRecognition) return;
  const prev = activeRecognition;
  activeRecognition = null;
  prev.onresult = null;
  prev.onerror = null;
  prev.onnomatch = null;
  prev.onend = null;
  try {
    prev.abort();
  } catch {
    // Ignore already stopped
  }
}

export function startSpeechRecognition(
  lang: LanguageCode,
  callbacks: RecognizerCallbacks,
): (() => void) | null {
  const Ctor = getSpeechRecognitionCtor();
  if (!Ctor) {
    callbacks.onError('unsupported');
    return null;
  }

  // Never overlap speech output and recognition
  stopSpeaking();

  // Single recognition instance: abort any existing instance before starting
  abortActiveRecognition();

  const recognition = new Ctor();
  activeRecognition = recognition;
  recognition.lang = lang;
  recognition.interimResults = true;
  recognition.maxAlternatives = 1;
  recognition.continuous = false;

  let finalized = false;
  let ended = false;

  const cleanup = () => {
    if (activeRecognition === recognition) {
      activeRecognition = null;
    }
  };

  recognition.onresult = (event) => {
    let interim = '';
    for (let i = 0; i < event.results.length; i++) {
      const result = event.results[i];
      const alt = result[0];
      if (!alt) continue;
      if (result.isFinal) {
        finalized = true;
        // Some browsers report 0 when confidence is omitted; treat 0 as 1 fallback, otherwise use actual
        const conf = alt.confidence > 0 ? alt.confidence : 1;
        callbacks.onFinal(alt.transcript, conf);
      } else {
        interim += alt.transcript;
      }
    }
    if (interim && !finalized) {
      callbacks.onInterim(interim);
    }
  };

  recognition.onnomatch = () => {
    cleanup();
    callbacks.onError('no-speech');
  };

  recognition.onerror = (event) => {
    cleanup();
    callbacks.onError(event.error || 'unknown');
  };

  recognition.onend = () => {
    if (ended) return;
    ended = true;
    cleanup();
    callbacks.onEnd();
  };

  try {
    recognition.start();
    return () => {
      cleanup();
      try {
        recognition.stop();
      } catch {
        // Ignore already stopped
      }
    };
  } catch {
    cleanup();
    callbacks.onError('audio-capture');
    return null;
  }
}

export interface SpeakResult {
  spoke: boolean;
  reason?: 'disabled' | 'unsupported' | 'no-voice';
}

export function speakText(text: string, lang: LanguageCode, enabled: boolean): Promise<SpeakResult> {
  if (!enabled) return Promise.resolve({ spoke: false, reason: 'disabled' });
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    return Promise.resolve({ spoke: false, reason: 'unsupported' });
  }

  const synth = window.speechSynthesis;
  const voices = synth.getVoices();
  const langPrefix = lang.split('-')[0].toLowerCase();
  const matchingVoice =
    voices.find((v) => v.lang.toLowerCase() === lang.toLowerCase()) ??
    voices.find((v) => v.lang.toLowerCase().startsWith(langPrefix));

  // If voices are loaded and none match the requested language, fall back to large text only
  if (voices.length > 0 && !matchingVoice) {
    return Promise.resolve({ spoke: false, reason: 'no-voice' });
  }

  return new Promise((resolve) => {
    let settled = false;
    const finish = (res: SpeakResult) => {
      if (settled) return;
      settled = true;
      speechOutputActive = false;
      resolve(res);
    };

    try {
      synth.cancel();
      speechOutputActive = true;
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = lang;
      if (matchingVoice) {
        utterance.voice = matchingVoice;
      }
      utterance.rate = 0.98;
      utterance.onend = () => finish({ spoke: true });
      utterance.onerror = () => finish({ spoke: false, reason: 'unsupported' });
      synth.speak(utterance);
      // Safety timeout in case browser speechSynthesis hangs without firing onend
      setTimeout(() => finish({ spoke: true }), 4000);
    } catch {
      finish({ spoke: false, reason: 'unsupported' });
    }
  });
}

export function stopSpeaking(): void {
  speechOutputActive = false;
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    try {
      window.speechSynthesis.cancel();
    } catch {
      // Ignore
    }
  }
}

/**
 * Takes a short (~1.5s) noise sample, then stops all tracks and closes AudioContext
 * so Android Chrome can open SpeechRecognition without a mic conflict.
 */
export async function sampleNoiseLevel(
  durationMs: number,
  onLevel: (level: number, isHighNoise: boolean) => void,
  onPermissionDenied?: () => void,
): Promise<void> {
  if (
    typeof navigator === 'undefined' ||
    !navigator.mediaDevices ||
    !navigator.mediaDevices.getUserMedia
  ) {
    return;
  }

  let stream: MediaStream | null = null;
  let audioCtx: AudioContext | null = null;
  let rafId = 0;

  try {
    stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    audioCtx = new AudioCtx();
    const source = audioCtx.createMediaStreamSource(stream);
    const analyser = audioCtx.createAnalyser();
    analyser.fftSize = 256;
    source.connect(analyser);

    const data = new Uint8Array(analyser.frequencyBinCount);
    let stopped = false;

    const tick = () => {
      if (stopped) return;
      analyser.getByteTimeDomainData(data);
      let sumSquares = 0;
      for (let i = 0; i < data.length; i++) {
        const normalized = (data[i] - 128) / 128;
        sumSquares += normalized * normalized;
      }
      const rms = Math.sqrt(sumSquares / data.length);
      const level = Math.min(100, Math.round(rms * 280));
      onLevel(level, level > 68);
      rafId = requestAnimationFrame(tick);
    };
    tick();

    await new Promise((r) => setTimeout(r, durationMs));
    stopped = true;
  } catch (err) {
    if (
      err instanceof DOMException &&
      (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError')
    ) {
      onPermissionDenied?.();
    }
  } finally {
    if (rafId) cancelAnimationFrame(rafId);
    if (stream) stream.getTracks().forEach((t) => t.stop());
    if (audioCtx) {
      await audioCtx.close().catch(() => {});
    }
  }
}

export async function startNoiseMeter(
  onLevel: (level: number, isHighNoise: boolean) => void,
  onPermissionDenied?: () => void,
): Promise<() => void> {
  if (
    typeof navigator === 'undefined' ||
    !navigator.mediaDevices ||
    !navigator.mediaDevices.getUserMedia
  ) {
    return () => {};
  }

  let stream: MediaStream | null = null;
  let audioCtx: AudioContext | null = null;
  let rafId = 0;
  let stopped = false;

  try {
    stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    if (stopped) {
      stream.getTracks().forEach((t) => t.stop());
      return () => {};
    }

    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    audioCtx = new AudioCtx();
    const source = audioCtx.createMediaStreamSource(stream);
    const analyser = audioCtx.createAnalyser();
    analyser.fftSize = 256;
    source.connect(analyser);

    const data = new Uint8Array(analyser.frequencyBinCount);
    const tick = () => {
      if (stopped) return;
      analyser.getByteTimeDomainData(data);
      let sumSquares = 0;
      for (let i = 0; i < data.length; i++) {
        const normalized = (data[i] - 128) / 128;
        sumSquares += normalized * normalized;
      }
      const rms = Math.sqrt(sumSquares / data.length);
      const level = Math.min(100, Math.round(rms * 280));
      onLevel(level, level > 68);
      rafId = requestAnimationFrame(tick);
    };
    tick();
  } catch (err) {
    if (
      err instanceof DOMException &&
      (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError')
    ) {
      onPermissionDenied?.();
    }
  }

  return () => {
    stopped = true;
    if (rafId) cancelAnimationFrame(rafId);
    if (stream) stream.getTracks().forEach((t) => t.stop());
    if (audioCtx) {
      audioCtx.close().catch(() => {});
    }
  };
}
