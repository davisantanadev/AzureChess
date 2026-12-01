import type { AudioSfxPort, ChessSoundEvent } from '@/core/ports/audio-port';

interface ToneSpec {
  type: OscillatorType;
  startFreq: number;
  endFreq?: number;
  delay?: number;
  duration: number;
  peakGain: number;
  filterFreq?: number;
  filterQ?: number;
}

const MIN_GAIN = 0.0001;

function createDefaultAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') {
    return null;
  }

  const AudioCtx =
    window.AudioContext ??
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;

  if (!AudioCtx) {
    return null;
  }

  try {
    return new AudioCtx();
  } catch {
    return null;
  }
}

function scheduleTone(ctx: AudioContext, baseTime: number, spec: ToneSpec): void {
  const startTime = baseTime + (spec.delay ?? 0);
  const stopTime = startTime + spec.duration;

  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = spec.type;
  osc.frequency.setValueAtTime(spec.startFreq, startTime);
  if (spec.endFreq !== undefined && spec.endFreq > 0) {
    osc.frequency.exponentialRampToValueAtTime(spec.endFreq, stopTime);
  }

  gain.gain.setValueAtTime(MIN_GAIN, startTime);
  gain.gain.linearRampToValueAtTime(
    spec.peakGain,
    startTime + Math.min(0.008, spec.duration * 0.25)
  );
  gain.gain.exponentialRampToValueAtTime(MIN_GAIN, stopTime);

  if (spec.filterFreq !== undefined) {
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(spec.filterFreq, startTime);
    if (spec.filterQ !== undefined) {
      filter.Q.setValueAtTime(spec.filterQ, startTime);
    }
    osc.connect(filter);
    filter.connect(gain);
  } else {
    osc.connect(gain);
  }

  gain.connect(ctx.destination);
  osc.start(startTime);
  osc.stop(stopTime);
}

const SOUND_RECIPES: Record<ChessSoundEvent, readonly ToneSpec[]> = {
  move: [
    {
      type: 'triangle',
      startFreq: 260,
      endFreq: 135,
      duration: 0.065,
      peakGain: 0.22,
      filterFreq: 900,
      filterQ: 1.2,
    },
  ],
  capture: [
    {
      type: 'triangle',
      startFreq: 340,
      endFreq: 110,
      duration: 0.085,
      peakGain: 0.28,
      filterFreq: 1350,
      filterQ: 1.4,
    },
    {
      type: 'square',
      startFreq: 520,
      endFreq: 210,
      duration: 0.025,
      peakGain: 0.09,
      filterFreq: 1600,
    },
  ],
  check: [
    {
      type: 'triangle',
      startFreq: 587.33,
      duration: 0.09,
      peakGain: 0.18,
    },
    {
      type: 'sine',
      startFreq: 880,
      delay: 0.045,
      duration: 0.16,
      peakGain: 0.2,
    },
  ],
  castle: [
    {
      type: 'triangle',
      startFreq: 240,
      endFreq: 130,
      duration: 0.06,
      peakGain: 0.2,
      filterFreq: 950,
    },
    {
      type: 'triangle',
      startFreq: 300,
      endFreq: 165,
      delay: 0.085,
      duration: 0.07,
      peakGain: 0.22,
      filterFreq: 1050,
    },
  ],
  promote: [
    {
      type: 'triangle',
      startFreq: 440,
      duration: 0.08,
      peakGain: 0.16,
    },
    {
      type: 'triangle',
      startFreq: 554.37,
      delay: 0.055,
      duration: 0.09,
      peakGain: 0.18,
    },
    {
      type: 'sine',
      startFreq: 880,
      delay: 0.11,
      duration: 0.18,
      peakGain: 0.22,
    },
  ],
  illegal: [
    {
      type: 'sawtooth',
      startFreq: 165,
      endFreq: 110,
      duration: 0.11,
      peakGain: 0.14,
      filterFreq: 420,
      filterQ: 1.5,
    },
  ],
  'lesson-correct': [
    {
      type: 'triangle',
      startFreq: 523.25,
      duration: 0.12,
      peakGain: 0.18,
    },
    {
      type: 'triangle',
      startFreq: 659.25,
      delay: 0.065,
      duration: 0.14,
      peakGain: 0.19,
    },
    {
      type: 'sine',
      startFreq: 783.99,
      delay: 0.13,
      duration: 0.22,
      peakGain: 0.22,
    },
  ],
  'lesson-wrong': [
    {
      type: 'triangle',
      startFreq: 329.63,
      endFreq: 293.66,
      duration: 0.11,
      peakGain: 0.16,
      filterFreq: 760,
    },
    {
      type: 'triangle',
      startFreq: 246.94,
      endFreq: 196,
      delay: 0.095,
      duration: 0.18,
      peakGain: 0.16,
      filterFreq: 680,
    },
  ],
  'lesson-complete': [
    {
      type: 'triangle',
      startFreq: 523.25,
      duration: 0.13,
      peakGain: 0.18,
    },
    {
      type: 'triangle',
      startFreq: 659.25,
      delay: 0.075,
      duration: 0.14,
      peakGain: 0.19,
    },
    {
      type: 'triangle',
      startFreq: 783.99,
      delay: 0.15,
      duration: 0.16,
      peakGain: 0.2,
    },
    {
      type: 'sine',
      startFreq: 1046.5,
      delay: 0.225,
      duration: 0.34,
      peakGain: 0.24,
    },
  ],
};

/**
 * Cria um adapter de efeitos sonoros de baixa latência baseado na Web Audio API,
 * com inicialização lazy, proteção contra bloqueio de autoplay e fallback seguro para SSR.
 */
export function createWebAudioSfxAdapter(
  audioContextFactory: () => AudioContext | null = createDefaultAudioContext
): AudioSfxPort {
  let enabled = true;
  let context: AudioContext | null = null;

  function ensureContext(): AudioContext | null {
    if (!context) {
      context = audioContextFactory();
    }

    if (!context) {
      return null;
    }

    if (context.state === 'suspended') {
      void context.resume().catch(() => undefined);
    }

    return context;
  }

  return {
    play(event: ChessSoundEvent): void {
      if (!enabled) {
        return;
      }

      try {
        const ctx = ensureContext();
        if (!ctx) {
          return;
        }

        const now = ctx.currentTime;
        const recipe = SOUND_RECIPES[event];
        for (const tone of recipe) {
          scheduleTone(ctx, now, tone);
        }
      } catch {
        // Falhas isoladas de síntese nunca devem bloquear o fluxo do tabuleiro ou da lição.
      }
    },

    setEnabled(nextEnabled: boolean): void {
      enabled = nextEnabled;
    },

    isEnabled(): boolean {
      return enabled;
    },
  };
}
