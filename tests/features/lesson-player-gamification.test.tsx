import * as React from 'react';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Exercise, LessonCompletionReward, TrailProgressPort } from '@/contracts';
import { createEmptyTrailProgress } from '@/core';
import {
  LessonPlayer,
  type LessonPlayerComponentProps,
} from '@/features/lesson-player/lesson-player';
import type {
  LessonGamificationPort,
  LessonGamificationResult,
  LessonHeartsState,
} from '@/features/lesson-player/lesson-player-types';
import { BoardPreferencesProvider } from '@/shared/design-system/board-preferences-context';

const FEN = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';

function choiceExercise(id: string): Exercise {
  return {
    exercise_id: id,
    lesson_id: 'l1',
    type: 'MULTIPLE_CHOICE',
    elo_rating: 200,
    fen: FEN,
    orientation: 'white',
    tutor_prompt: `Prompt ${id}`,
    solution_uci: [],
    arrows: [],
    hints: [],
    feedback_success: `Certo ${id}!`,
    feedback_error: `Errado ${id}.`,
    concept_tags: [],
    choices: ['Opção A', 'Opção B'],
    correct_choice_index: 1,
  };
}

const hearts = (n: number, extra: Partial<LessonHeartsState> = {}): LessonHeartsState => ({
  hearts: n,
  maxHearts: 5,
  nextRefillInMs: null,
  isPremium: false,
  ...extra,
});
const ok = <T,>(data: T): LessonGamificationResult<T> => ({ ok: true, data });
const offline = { ok: false, kind: 'unavailable', message: 'off' } as const;

const reward: LessonCompletionReward = {
  xpAwarded: 20,
  gemsAwarded: 5,
  heartsAwarded: 1,
  streak: { count: 4, extended: true, freezeConsumed: false, broken: false },
  league: { weekKey: '2026-W49', tier: 'peao', rank: 3, zone: 'promotion' },
};

function fakePort(overrides: Partial<LessonGamificationPort> = {}) {
  const getHearts = vi.fn<LessonGamificationPort['getHearts']>(async () => ok(hearts(5)));
  const recordMistake = vi.fn<LessonGamificationPort['recordMistake']>(async () => ok(hearts(4)));
  const completeLesson = vi.fn<LessonGamificationPort['completeLesson']>(async () => ok(reward));
  const refillHeartsWithGems = vi.fn<LessonGamificationPort['refillHeartsWithGems']>(async () =>
    ok(hearts(5))
  );
  const port: LessonGamificationPort = {
    getHearts,
    recordMistake,
    completeLesson,
    refillHeartsWithGems,
    practiceHref: '/aprender/praticar',
    ...overrides,
  };
  return port;
}

function setup(
  gamification: LessonGamificationPort | undefined,
  extra: Partial<LessonPlayerComponentProps> = {}
) {
  let n = 0;
  const progressPort: TrailProgressPort = {
    load: vi.fn(() => createEmptyTrailProgress()),
    save: vi.fn(),
    reset: vi.fn(),
  };
  const props: LessonPlayerComponentProps = {
    mode: 'lesson',
    activityId: 'l1',
    sectionId: 'sec_01',
    title: 'Peças',
    tutor: { id: 'pipo', name: 'Pipo' },
    exercises: [choiceExercise('a'), choiceExercise('b')],
    sections: [],
    exitHref: '/aprender',
    progressPort,
    createIdempotencyKey: () => `key-${++n}`,
    ...(gamification ? { gamification } : {}),
    ...extra,
  };
  render(
    <BoardPreferencesProvider>
      <LessonPlayer {...props} />
    </BoardPreferencesProvider>
  );
  return { progressPort };
}

async function answer(user: ReturnType<typeof userEvent.setup>, option: string) {
  await user.click(screen.getByRole('button', { name: option }));
  await user.click(screen.getByRole('button', { name: 'Verificar' }));
}

async function finishCorrectly(user: ReturnType<typeof userEvent.setup>) {
  await answer(user, 'Opção B');
  await user.click(await screen.findByRole('button', { name: 'Continuar' }));
  await answer(user, 'Opção B');
  await user.click(await screen.findByRole('button', { name: 'Continuar' }));
}

const OUT_OF_HEARTS = 'Seus corações acabaram!';

afterEach(cleanup);

describe('LessonPlayer com gamificação', () => {
  it('renderiza o HUD recebido via prop', () => {
    setup(undefined, { hud: <div data-testid="meu-hud">HUD</div> });
    expect(screen.getByTestId('meu-hud')).toBeInTheDocument();
  });

  it('bloqueia a lição de início sem corações', async () => {
    setup(fakePort({ getHearts: vi.fn(async () => ok(hearts(0))) }));
    expect(
      await screen.findByRole('dialog', { name: OUT_OF_HEARTS }, { timeout: 5000 })
    ).toBeInTheDocument();
    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'Recarregar com Gemas' })).toHaveFocus()
    );
  });

  it('Premium com 0 corações não bloqueia', async () => {
    const port = fakePort({ getHearts: vi.fn(async () => ok(hearts(0, { isPremium: true }))) });
    setup(port);
    await waitFor(() => expect(port.getHearts).toHaveBeenCalled());
    expect(screen.queryByRole('dialog', { name: OUT_OF_HEARTS })).toBeNull();
  });

  it('um erro chama recordMistake uma vez, com chave estável, mesmo em re-render', async () => {
    const user = userEvent.setup();
    const port = fakePort();
    setup(port);
    await answer(user, 'Opção A');
    await screen.findByText('Errado a.');
    await waitFor(() => expect(port.recordMistake).toHaveBeenCalledTimes(1));
    const firstKey = vi.mocked(port.recordMistake).mock.calls[0]?.[0].idempotencyKey;
    expect(firstKey).toMatch(/^key-/);
    await user.click(screen.getByRole('button', { name: 'Continuar' }));
    expect(port.recordMistake).toHaveBeenCalledTimes(1);
    await answer(user, 'Opção A');
    await waitFor(() => expect(port.recordMistake).toHaveBeenCalledTimes(2));
    expect(vi.mocked(port.recordMistake).mock.calls[1]?.[0].idempotencyKey).not.toBe(firstKey);
  });

  it('modal ao zerar mostra as 3 ações e Escape não burla o bloqueio', async () => {
    const user = userEvent.setup();
    const port = fakePort({ recordMistake: vi.fn(async () => ok(hearts(0))) });
    setup(port);
    await answer(user, 'Opção A');
    const dialog = await screen.findByRole('dialog', { name: OUT_OF_HEARTS });
    expect(screen.getByRole('button', { name: 'Recarregar com Gemas' })).toHaveFocus();
    expect(screen.getByRole('link', { name: 'Praticar para ganhar +1 coração' })).toHaveAttribute(
      'href',
      '/aprender/praticar'
    );
    expect(screen.getByRole('link', { name: 'Voltar para a Trilha' })).toHaveAttribute(
      'href',
      '/aprender'
    );
    await user.keyboard('{Escape}');
    expect(screen.getByRole('dialog', { name: OUT_OF_HEARTS })).toBe(dialog);
  });

  it('recarregar com gemas fecha o modal e continua; erro de gemas aparece em pt-BR', async () => {
    const user = userEvent.setup();
    const refill = vi
      .fn<LessonGamificationPort['refillHeartsWithGems']>()
      .mockResolvedValueOnce({ ok: false, kind: 'rule', code: 'INSUFFICIENT_GEMS', message: 'x' })
      .mockResolvedValueOnce(ok(hearts(5)));
    setup(
      fakePort({ recordMistake: vi.fn(async () => ok(hearts(0))), refillHeartsWithGems: refill })
    );
    await answer(user, 'Opção A');
    await screen.findByRole('dialog', { name: OUT_OF_HEARTS });
    await user.click(screen.getByRole('button', { name: 'Recarregar com Gemas' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Você não tem gemas suficientes');
    await user.click(screen.getByRole('button', { name: 'Recarregar com Gemas' }));
    await waitFor(() => expect(screen.queryByRole('dialog', { name: OUT_OF_HEARTS })).toBeNull());
    expect(refill).toHaveBeenCalledTimes(2);
    expect(screen.getByRole('button', { name: 'Continuar' })).toBeInTheDocument();
  });

  it('oculta o link de prática quando practiceHref é null', async () => {
    setup(fakePort({ getHearts: vi.fn(async () => ok(hearts(0))), practiceHref: null }));
    await screen.findByRole('dialog', { name: OUT_OF_HEARTS });
    expect(screen.queryByRole('link', { name: /Praticar/ })).toBeNull();
  });

  it('porta indisponível nunca bloqueia a lição', async () => {
    const user = userEvent.setup();
    const port = fakePort({
      getHearts: vi.fn(async () => offline),
      recordMistake: vi.fn(async () => offline),
    });
    setup(port);
    await answer(user, 'Opção A');
    await waitFor(() => expect(port.recordMistake).toHaveBeenCalled());
    expect(screen.queryByRole('dialog', { name: OUT_OF_HEARTS })).toBeNull();
    expect(screen.getByRole('button', { name: 'Continuar' })).toBeInTheDocument();
  });

  it('placement não consome coração nem consulta o estado inicial', async () => {
    const user = userEvent.setup();
    const port = fakePort();
    setup(port, { mode: 'placement' });
    await answer(user, 'Opção A');
    await screen.findByText('Errado a.');
    expect(port.recordMistake).not.toHaveBeenCalled();
    expect(port.getHearts).not.toHaveBeenCalled();
  });

  it('conclusão chama completeLesson uma vez e mostra os ganhos reais', async () => {
    const user = userEvent.setup();
    const port = fakePort();
    const { progressPort } = setup(port);
    await finishCorrectly(user);
    expect(await screen.findByText('+20 XP')).toBeInTheDocument();
    expect(screen.getByText('+5 gemas')).toBeInTheDocument();
    expect(screen.getByText('+1 coração')).toBeInTheDocument();
    expect(screen.getByText(/Ofensiva estendida/)).toHaveTextContent('4');
    expect(screen.getByText(/3º lugar/)).toBeInTheDocument();
    expect(screen.getByText(/Zona de promoção/)).toBeInTheDocument();
    expect(port.completeLesson).toHaveBeenCalledTimes(1);
    expect(port.completeLesson).toHaveBeenCalledWith({
      idempotencyKey: expect.stringMatching(/^key-/),
      lessonId: 'l1',
      mode: 'lesson',
      accuracyPercent: 100,
    });
    expect(progressPort.save).toHaveBeenCalledTimes(1);
  });

  it('placement envia sectionId na conclusão', async () => {
    const user = userEvent.setup();
    const port = fakePort();
    setup(port, { mode: 'placement', sectionId: 'sec_02', activityId: 'pt2' });
    await finishCorrectly(user);
    await waitFor(() => expect(port.completeLesson).toHaveBeenCalledTimes(1));
    expect(vi.mocked(port.completeLesson).mock.calls[0]?.[0]).toMatchObject({
      mode: 'placement',
      lessonId: 'pt2',
      sectionId: 'sec_02',
    });
  });

  it('regra recusada na conclusão mostra aviso e mantém a persistência local', async () => {
    const user = userEvent.setup();
    const port = fakePort({
      completeLesson: vi.fn(
        async () =>
          ({
            ok: false,
            kind: 'rule',
            code: 'LESSON_LOCKED',
            message: 'x',
          }) as const
      ),
    });
    const { progressPort } = setup(port);
    await finishCorrectly(user);
    expect(await screen.findByText(/Lição bloqueada/)).toBeInTheDocument();
    expect(progressPort.save).toHaveBeenCalledTimes(1);
  });

  it('offline na conclusão mostra aviso discreto', async () => {
    const user = userEvent.setup();
    setup(fakePort({ completeLesson: vi.fn(async () => offline) }));
    await finishCorrectly(user);
    expect(await screen.findByText('Não foi possível registrar seus ganhos agora.')).toBeVisible();
  });
});

function deferred<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((r) => {
    resolve = r;
  });
  return { promise, resolve };
}

describe('LessonPlayer: prática, corrida, retry e acessibilidade', () => {
  it('practiceMode abre com 0 corações, não registra erro e conclui com completeLesson', async () => {
    const user = userEvent.setup();
    const port = fakePort({ getHearts: vi.fn(async () => ok(hearts(0))) });
    setup(port, { practiceMode: true });
    expect(screen.queryByRole('dialog', { name: OUT_OF_HEARTS })).toBeNull();
    await answer(user, 'Opção A');
    await screen.findByText('Errado a.');
    await user.click(screen.getByRole('button', { name: 'Continuar' }));
    await answer(user, 'Opção B');
    await user.click(await screen.findByRole('button', { name: 'Continuar' }));
    await answer(user, 'Opção B');
    await user.click(await screen.findByRole('button', { name: 'Continuar' }));
    expect(await screen.findByText('+20 XP')).toBeInTheDocument();
    expect(port.recordMistake).not.toHaveBeenCalled();
    expect(port.completeLesson).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole('dialog', { name: OUT_OF_HEARTS })).toBeNull();
  });

  it('getHearts atrasado não desbloqueia depois de um recordMistake mais novo bloquear', async () => {
    const user = userEvent.setup();
    const late = deferred<LessonGamificationResult<LessonHeartsState>>();
    const port = fakePort({
      getHearts: vi.fn(() => late.promise),
      recordMistake: vi.fn(async () => ok(hearts(0))),
    });
    setup(port);
    await answer(user, 'Opção A');
    await screen.findByRole('dialog', { name: OUT_OF_HEARTS });
    late.resolve(ok(hearts(5)));
    await new Promise((r) => setTimeout(r, 20));
    expect(screen.getByRole('dialog', { name: OUT_OF_HEARTS })).toBeInTheDocument();
  });

  it('recordMistake antigo resolvido fora de ordem não desbloqueia', async () => {
    const user = userEvent.setup();
    const first = deferred<LessonGamificationResult<LessonHeartsState>>();
    const recordMistake = vi
      .fn<LessonGamificationPort['recordMistake']>()
      .mockImplementationOnce(() => first.promise)
      .mockImplementationOnce(async () => ok(hearts(0)));
    setup(fakePort({ recordMistake }));
    await answer(user, 'Opção A');
    await user.click(await screen.findByRole('button', { name: 'Continuar' }));
    await answer(user, 'Opção A');
    await screen.findByRole('dialog', { name: OUT_OF_HEARTS });
    first.resolve(ok(hearts(2)));
    await new Promise((r) => setTimeout(r, 20));
    expect(screen.getByRole('dialog', { name: OUT_OF_HEARTS })).toBeInTheDocument();
  });

  it('indisponível na conclusão oferece Tentar de novo com a MESMA chave', async () => {
    const user = userEvent.setup();
    const completeLesson = vi
      .fn<LessonGamificationPort['completeLesson']>()
      .mockResolvedValueOnce(offline)
      .mockResolvedValueOnce(ok(reward));
    setup(fakePort({ completeLesson }));
    await finishCorrectly(user);
    expect(await screen.findByText('Não foi possível registrar seus ganhos agora.')).toBeVisible();
    expect(screen.queryByText(/quando possível/)).toBeNull();
    await user.click(screen.getByRole('button', { name: 'Tentar de novo' }));
    expect(await screen.findByText('+20 XP')).toBeInTheDocument();
    expect(completeLesson).toHaveBeenCalledTimes(2);
    expect(completeLesson.mock.calls[1]?.[0].idempotencyKey).toBe(
      completeLesson.mock.calls[0]?.[0].idempotencyKey
    );
  });

  it('regra LESSON_LOCKED mostra só a mensagem, sem retry', async () => {
    const user = userEvent.setup();
    setup(
      fakePort({
        completeLesson: vi.fn(
          async () => ({ ok: false, kind: 'rule', code: 'LESSON_LOCKED', message: 'x' }) as const
        ),
      })
    );
    await finishCorrectly(user);
    expect(await screen.findByText(/Lição bloqueada/)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Tentar de novo' })).toBeNull();
  });

  it('a região de ganhos é um único role=status persistente entre loading e ready', async () => {
    const user = userEvent.setup();
    const pending = deferred<LessonGamificationResult<LessonCompletionReward>>();
    setup(fakePort({ completeLesson: vi.fn(() => pending.promise) }));
    await finishCorrectly(user);
    const region = await screen.findByRole('status');
    expect(region).toHaveTextContent('Calculando seus ganhos');
    pending.resolve(ok(reward));
    await screen.findByText('+20 XP');
    expect(screen.getAllByRole('status')).toHaveLength(1);
    expect(screen.getByRole('status')).toBe(region);
  });

  it('close do dialog bloqueado reabre com showModal', async () => {
    const proto = HTMLDialogElement.prototype as unknown as { showModal?: () => void };
    const showModal = vi.fn(function (this: HTMLDialogElement) {
      this.setAttribute('open', '');
    });
    proto.showModal = showModal;
    try {
      setup(fakePort({ getHearts: vi.fn(async () => ok(hearts(0))) }));
      const dialog = await screen.findByRole('dialog', { name: OUT_OF_HEARTS });
      const before = showModal.mock.calls.length;
      dialog.removeAttribute('open');
      fireEvent(dialog, new Event('close'));
      expect(showModal.mock.calls.length).toBe(before + 1);
      expect(dialog).toHaveAttribute('open');
    } finally {
      delete proto.showModal;
    }
  });

  it('chave de idempotência padrão funciona sem crypto.randomUUID', async () => {
    const user = userEvent.setup();
    const realCrypto = globalThis.crypto;
    vi.stubGlobal('crypto', {
      getRandomValues: realCrypto.getRandomValues.bind(realCrypto),
    });
    try {
      const port = fakePort();
      setup(port, { createIdempotencyKey: undefined as unknown as () => string });
      await answer(user, 'Opção A');
      await waitFor(() => expect(port.recordMistake).toHaveBeenCalledTimes(1));
      expect(vi.mocked(port.recordMistake).mock.calls[0]?.[0].idempotencyKey).toMatch(
        /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/
      );
    } finally {
      vi.unstubAllGlobals();
    }
  });
});
