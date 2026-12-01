import { afterEach, describe, expect, it, vi } from 'vitest';
import type { ChessSoundEvent } from '@/core/ports/audio-port';
import { createWebAudioSfxAdapter } from '@/adapters/audio-sfx/web-audio-sfx-adapter';

interface RecordedOscillator {
  type: OscillatorType;
  frequencies: number[];
  frequencyRamps: Array<{ value: number; endTime: number; kind: 'exp' | 'linear' }>;
  startedAt: number | null;
  stoppedAt: number | null;
  connectedTo: unknown[];
}

interface RecordedGain {
  initialValues: Array<{ value: number; startTime: number }>;
  ramps: Array<{ value: number; endTime: number; kind: 'exp' | 'linear' }>;
  connectedTo: unknown[];
}

interface RecordedFilter {
  type: BiquadFilterType;
  frequencies: Array<{ value: number; startTime: number }>;
  qValues: Array<{ value: number; startTime: number }>;
  connectedTo: unknown[];
}

function createMockAudioContext(options?: {
  state?: AudioContextState;
  resumeImpl?: () => Promise<void>;
  throwOnCreateOscillator?: boolean;
}) {
  const oscillators: RecordedOscillator[] = [];
  const gains: RecordedGain[] = [];
  const filters: RecordedFilter[] = [];

  const resume = vi.fn(options?.resumeImpl ?? (() => Promise.resolve()));
  const destination = { kind: 'AudioDestinationNode' } as unknown as AudioDestinationNode;

  const ctx = {
    state: options?.state ?? 'running',
    currentTime: 1.0,
    destination,
    resume,
    createOscillator: vi.fn(() => {
      if (options?.throwOnCreateOscillator) {
        throw new Error('AudioContext closed');
      }

      const rec: RecordedOscillator = {
        type: 'sine',
        frequencies: [],
        frequencyRamps: [],
        startedAt: null,
        stoppedAt: null,
        connectedTo: [],
      };
      oscillators.push(rec);

      return {
        get type() {
          return rec.type;
        },
        set type(value: OscillatorType) {
          rec.type = value;
        },
        frequency: {
          setValueAtTime: vi.fn((value: number) => {
            rec.frequencies.push(value);
          }),
          exponentialRampToValueAtTime: vi.fn((value: number, endTime: number) => {
            rec.frequencyRamps.push({ value, endTime, kind: 'exp' });
          }),
          linearRampToValueAtTime: vi.fn((value: number, endTime: number) => {
            rec.frequencyRamps.push({ value, endTime, kind: 'linear' });
          }),
        },
        connect: vi.fn((target: unknown) => {
          rec.connectedTo.push(target);
          return target;
        }),
        start: vi.fn((when = 0) => {
          rec.startedAt = when;
        }),
        stop: vi.fn((when = 0) => {
          rec.stoppedAt = when;
        }),
      };
    }),
    createGain: vi.fn(() => {
      const rec: RecordedGain = {
        initialValues: [],
        ramps: [],
        connectedTo: [],
      };
      gains.push(rec);

      return {
        gain: {
          setValueAtTime: vi.fn((value: number, startTime: number) => {
            rec.initialValues.push({ value, startTime });
          }),
          exponentialRampToValueAtTime: vi.fn((value: number, endTime: number) => {
            rec.ramps.push({ value, endTime, kind: 'exp' });
          }),
          linearRampToValueAtTime: vi.fn((value: number, endTime: number) => {
            rec.ramps.push({ value, endTime, kind: 'linear' });
          }),
        },
        connect: vi.fn((target: unknown) => {
          rec.connectedTo.push(target);
          return target;
        }),
      };
    }),
    createBiquadFilter: vi.fn(() => {
      const rec: RecordedFilter = {
        type: 'lowpass',
        frequencies: [],
        qValues: [],
        connectedTo: [],
      };
      filters.push(rec);

      return {
        get type() {
          return rec.type;
        },
        set type(value: BiquadFilterType) {
          rec.type = value;
        },
        frequency: {
          setValueAtTime: vi.fn((value: number, startTime: number) => {
            rec.frequencies.push({ value, startTime });
          }),
        },
        Q: {
          setValueAtTime: vi.fn((value: number, startTime: number) => {
            rec.qValues.push({ value, startTime });
          }),
        },
        connect: vi.fn((target: unknown) => {
          rec.connectedTo.push(target);
          return target;
        }),
      };
    }),
  };

  return {
    ctx: ctx as unknown as AudioContext,
    oscillators,
    gains,
    filters,
    resume,
  };
}

function getSignature(
  oscillators: RecordedOscillator[],
  filters: RecordedFilter[],
  gains: RecordedGain[]
) {
  return JSON.stringify({
    oscillators: oscillators.map((osc) => ({
      type: osc.type,
      frequencies: osc.frequencies,
      frequencyRamps: osc.frequencyRamps.map((ramp) => ({
        value: ramp.value,
        kind: ramp.kind,
        offset: Number((ramp.endTime - (osc.startedAt ?? 1.0)).toFixed(3)),
      })),
      startOffset: Number(((osc.startedAt ?? 0) - 1.0).toFixed(3)),
      duration: Number(((osc.stoppedAt ?? 0) - (osc.startedAt ?? 0) || 0).toFixed(3)),
    })),
    filters: filters.map((filter) => ({
      type: filter.type,
      frequencies: filter.frequencies.map((item) => item.value),
    })),
    gainCount: gains.length,
  });
}

describe('createWebAudioSfxAdapter', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('toca timbres distintos para todos os 9 eventos sonoros e reutiliza um único AudioContext', () => {
    const events: ChessSoundEvent[] = [
      'move',
      'capture',
      'check',
      'castle',
      'promote',
      'illegal',
      'lesson-correct',
      'lesson-wrong',
      'lesson-complete',
    ];

    const signatures = new Map<ChessSoundEvent, string>();

    for (const event of events) {
      const mock = createMockAudioContext({ state: 'running' });
      const adapter = createWebAudioSfxAdapter(() => mock.ctx);

      adapter.play(event);

      expect(mock.oscillators.length).toBeGreaterThanOrEqual(1);
      expect(mock.gains.length).toBeGreaterThanOrEqual(1);
      for (const osc of mock.oscillators) {
        expect(osc.startedAt).not.toBeNull();
        expect(osc.stoppedAt).not.toBeNull();
        expect(osc.stoppedAt!).toBeGreaterThan(osc.startedAt!);
      }

      signatures.set(event, getSignature(mock.oscillators, mock.filters, mock.gains));
    }

    // Todos os 9 eventos devem produzir assinaturas acústicas únicas
    expect(new Set(signatures.values()).size).toBe(events.length);

    // Verifica criação lazy e reutilização de uma única instância de AudioContext
    const sharedMock = createMockAudioContext({ state: 'running' });
    const factory = vi.fn(() => sharedMock.ctx);
    const sharedAdapter = createWebAudioSfxAdapter(factory);

    expect(factory).not.toHaveBeenCalled();
    sharedAdapter.play('move');
    sharedAdapter.play('capture');
    sharedAdapter.play('check');
    expect(factory).toHaveBeenCalledTimes(1);
  });

  it('sintetiza tríade maior ascendente em lesson-correct, alerta descendente em lesson-wrong e fanfarra em lesson-complete', () => {
    const correctMock = createMockAudioContext();
    createWebAudioSfxAdapter(() => correctMock.ctx).play('lesson-correct');

    expect(correctMock.oscillators.length).toBe(3);
    const correctFreqs = correctMock.oscillators.map((osc) => osc.frequencies[0]!);
    expect(correctFreqs[0]).toBeLessThan(correctFreqs[1]!);
    expect(correctFreqs[1]).toBeLessThan(correctFreqs[2]!);
    // Tríade maior: razão 4:5:6 (ou aproximadamente C5-E5-G5)
    expect(correctMock.oscillators[0]!.startedAt!).toBeLessThan(
      correctMock.oscillators[1]!.startedAt!
    );
    expect(correctMock.oscillators[1]!.startedAt!).toBeLessThan(
      correctMock.oscillators[2]!.startedAt!
    );

    const wrongMock = createMockAudioContext();
    createWebAudioSfxAdapter(() => wrongMock.ctx).play('lesson-wrong');
    expect(wrongMock.oscillators.length).toBeGreaterThanOrEqual(1);
    const wrongFreqs = wrongMock.oscillators.map((osc) => osc.frequencies[0]!);
    const wrongHasDescendingNotes =
      wrongFreqs.length >= 2
        ? wrongFreqs[0]! > wrongFreqs[wrongFreqs.length - 1]!
        : (wrongMock.oscillators[0]!.frequencyRamps[0]?.value ?? Infinity) < wrongFreqs[0]!;
    expect(wrongHasDescendingNotes).toBe(true);

    const completeMock = createMockAudioContext();
    createWebAudioSfxAdapter(() => completeMock.ctx).play('lesson-complete');
    expect(completeMock.oscillators.length).toBeGreaterThanOrEqual(4);
    const completeFreqs = completeMock.oscillators.map((osc) => osc.frequencies[0]!);
    expect(completeFreqs[completeFreqs.length - 1]!).toBeGreaterThan(completeFreqs[0]!);
  });

  it('chama ctx.resume() automaticamente quando suspenso e absorve rejeição de autoplay sem lançar erro', async () => {
    const rejectedError = new Error('NotAllowedError: play failed without user gesture');
    const unhandledRejections: unknown[] = [];
    const onUnhandled = (reason: unknown) => {
      unhandledRejections.push(reason);
    };
    process.on('unhandledRejection', onUnhandled);

    try {
      const mock = createMockAudioContext({
        state: 'suspended',
        resumeImpl: () => Promise.reject(rejectedError),
      });

      const adapter = createWebAudioSfxAdapter(() => mock.ctx);

      expect(() => adapter.play('move')).not.toThrow();
      expect(mock.resume).toHaveBeenCalledTimes(1);

      // Aguarda microtasks para garantir que nenhuma unhandledRejection ocorra
      await new Promise((resolve) => setTimeout(resolve, 0));
      expect(unhandledRejections).toHaveLength(0);
    } finally {
      process.off('unhandledRejection', onUnhandled);
    }
  });

  it('respeita setEnabled(false) / isEnabled() e não dispara osciladores nem cria contexto quando desabilitado', () => {
    const mock = createMockAudioContext();
    const factory = vi.fn(() => mock.ctx);
    const adapter = createWebAudioSfxAdapter(factory);

    expect(adapter.isEnabled()).toBe(true);

    adapter.setEnabled(false);
    expect(adapter.isEnabled()).toBe(false);

    adapter.play('move');
    adapter.play('lesson-complete');

    expect(factory).not.toHaveBeenCalled();
    expect(mock.ctx.createOscillator).not.toHaveBeenCalled();
    expect(mock.ctx.createGain).not.toHaveBeenCalled();

    adapter.setEnabled(true);
    expect(adapter.isEnabled()).toBe(true);
    adapter.play('move');
    expect(factory).toHaveBeenCalledTimes(1);
    expect(mock.oscillators.length).toBeGreaterThanOrEqual(1);
  });

  it('atua como no-op seguro quando audioContextFactory retorna null, em SSR ou se a síntese falhar', () => {
    const nullAdapter = createWebAudioSfxAdapter(() => null);
    expect(() => nullAdapter.play('move')).not.toThrow();
    expect(() => nullAdapter.play('lesson-complete')).not.toThrow();

    // Sem factory explícita em ambiente sem AudioContext / webkitAudioContext
    const originalWindow = globalThis.window;
    vi.stubGlobal('window', undefined);
    const ssrAdapter = createWebAudioSfxAdapter();
    expect(() => ssrAdapter.play('check')).not.toThrow();

    vi.stubGlobal('window', originalWindow);

    // Fallback para webkitAudioContext quando AudioContext padrão está ausente
    const webkitMock = createMockAudioContext();
    const WebkitAudioContextCtor = vi.fn(function WebkitAudioContextMock() {
      return webkitMock.ctx;
    });
    vi.stubGlobal('window', {
      AudioContext: undefined,
      webkitAudioContext: WebkitAudioContextCtor,
    });

    const webkitAdapter = createWebAudioSfxAdapter();
    webkitAdapter.play('promote');
    expect(WebkitAudioContextCtor).toHaveBeenCalledTimes(1);
    expect(webkitMock.oscillators.length).toBeGreaterThanOrEqual(1);

    // Falha interna na criação de nós não deve quebrar o fluxo do jogo
    const brokenMock = createMockAudioContext({ throwOnCreateOscillator: true });
    const resilientAdapter = createWebAudioSfxAdapter(() => brokenMock.ctx);
    expect(() => resilientAdapter.play('illegal')).not.toThrow();
  });
});
