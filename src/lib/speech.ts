import type { LanguageCode } from '../types';

interface SpeechRecognitionAlternativeLike {
  transcript: string;
  confidence: number;
}

interface SpeechRecognitionResultLike {
  isFinal: boolean;
  0: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionEventLike {
  results: ArrayLike<SpeechRecognitionResultLike>;
}

interface SpeechRecognitionErrorEventLike {
  error: string;
}

interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  continuous: boolean;
  onresult: ((ev: SpeechRecognitionEventLike) => void) | null;
  onerror: ((ev: SpeechRecognitionErrorEventLike) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

type SpeechRecognitionCtor = new () => SpeechRecognitionLike;

function getSpeechRecognitionCtor(): SpeechRecognitionCtor | null {
  const w = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

export function isSpeechRecognitionSupported(): boolean {
  return typeof window !== 'undefined' && getSpeechRecognitionCtor() !== null;
}

export interface RecognizerCallbacks {
  onInterim: (text: string) => void;
  onFinal: (text: string, confidence: number) => void;
  onError: (errorCode: string) => void;
  onEnd: () => void;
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

  const recognition = new Ctor();
  recognition.lang = lang;
  recognition.interimResults = true;
  recognition.maxAlternatives = 1;
  recognition.continuous = false;

  let finalized = false;

  recognition.onresult = (event) => {
    let interim = '';
    for (let i = 0; i < event.results.length; i++) {
      const result = event.results[i];
      const alt = result[0];
      if (!alt) continue;
      if (result.isFinal) {
        finalized = true;
        // Some browsers report 0 when confidence is omitted; treat 0 as 0.85 fallback, otherwise use actual
        const conf = alt.confidence > 0 ? alt.confidence : 0.85;
        callbacks.onFinal(alt.transcript, conf);
      } else {
        interim += alt.transcript;
      }
    }
    if (interim && !finalized) {
      callbacks.onInterim(interim);
    }
  };

  recognition.onerror = (event) => {
    callbacks.onError(event.error || 'unknown');
  };

  recognition.onend = () => {
    callbacks.onEnd();
  };

  try {
    recognition.start();
    return () => {
      try {
        recognition.stop();
      } catch {
        // Ignore already stopped
      }
    };
  } catch {
    callbacks.onError('start-failed');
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
    try {
      synth.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = lang;
      if (matchingVoice) {
        utterance.voice = matchingVoice;
      }
      utterance.rate = 0.98;
      utterance.onend = () => resolve({ spoke: true });
      utterance.onerror = () => resolve({ spoke: false, reason: 'unsupported' });
      synth.speak(utterance);
      // Safety timeout in case browser speechSynthesis hangs without firing onend
      setTimeout(() => resolve({ spoke: true }), 4000);
    } catch {
      resolve({ spoke: false, reason: 'unsupported' });
    }
  });
}

export function stopSpeaking(): void {
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    try {
      window.speechSynthesis.cancel();
    } catch {
      // Ignore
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
    if (err instanceof DOMException && (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError')) {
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
