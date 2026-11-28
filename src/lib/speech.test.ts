import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  abortActiveRecognition,
  mapSpeechErrorMessage,
  startSpeechRecognition,
  type SpeechRecognitionLike,
} from './speech';

class MockSpeechRecognition implements SpeechRecognitionLike {
  static instances: MockSpeechRecognition[] = [];

  lang = 'en-IN';
  interimResults = true;
  maxAlternatives = 1;
  continuous = false;
  onresult: SpeechRecognitionLike['onresult'] = null;
  onerror: SpeechRecognitionLike['onerror'] = null;
  onnomatch: SpeechRecognitionLike['onnomatch'] = null;
  onend: SpeechRecognitionLike['onend'] = null;

  started = false;
  stopped = false;
  aborted = false;

  constructor() {
    MockSpeechRecognition.instances.push(this);
  }

  start() {
    this.started = true;
  }

  stop() {
    this.stopped = true;
  }

  abort() {
    this.aborted = true;
  }
}

describe('speech recognition lifecycle', () => {
  beforeEach(() => {
    MockSpeechRecognition.instances = [];
    vi.stubGlobal('window', {
      SpeechRecognition: MockSpeechRecognition,
    });
  });

  afterEach(() => {
    abortActiveRecognition();
    vi.unstubAllGlobals();
  });

  it('aborts a previous recognition instance when starting a new one', () => {
    const callbacks = {
      onInterim: vi.fn(),
      onFinal: vi.fn(),
      onError: vi.fn(),
      onEnd: vi.fn(),
    };

    startSpeechRecognition('en-IN', callbacks);
    const first = MockSpeechRecognition.instances[0];
    expect(first.started).toBe(true);
    expect(first.aborted).toBe(false);

    startSpeechRecognition('hi-IN', callbacks);
    const second = MockSpeechRecognition.instances[1];
    expect(first.aborted).toBe(true);
    expect(second.started).toBe(true);
    expect(second.lang).toBe('hi-IN');
  });

  it('resets state on error and onend so UI never gets stuck', () => {
    let listening = true;
    let errorCode = '';

    startSpeechRecognition('en-IN', {
      onInterim: vi.fn(),
      onFinal: vi.fn(),
      onError: (code) => {
        errorCode = code;
        listening = false;
      },
      onEnd: () => {
        listening = false;
      },
    });

    const instance = MockSpeechRecognition.instances[0];
    instance.onerror?.({ error: 'audio-capture' });

    expect(errorCode).toBe('audio-capture');
    expect(listening).toBe(false);
    expect(mapSpeechErrorMessage('audio-capture')).toContain('Mic is busy');
    expect(mapSpeechErrorMessage('aborted')).toBeNull();

    // Starting again works cleanly without aborting an already-errored instance
    listening = true;
    startSpeechRecognition('en-IN', {
      onInterim: vi.fn(),
      onFinal: vi.fn(),
      onError: vi.fn(),
      onEnd: () => {
        listening = false;
      },
    });
    expect(instance.aborted).toBe(false);

    const next = MockSpeechRecognition.instances[1];
    next.onend?.();
    expect(listening).toBe(false);
  });

  it('maps onnomatch to no-speech error', () => {
    let errorCode = '';
    startSpeechRecognition('en-IN', {
      onInterim: vi.fn(),
      onFinal: vi.fn(),
      onError: (code) => {
        errorCode = code;
      },
      onEnd: vi.fn(),
    });

    MockSpeechRecognition.instances[0].onnomatch?.();
    expect(errorCode).toBe('no-speech');
  });
});
