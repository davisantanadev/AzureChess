import * as React from 'react';
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Exercise, SectionDefinition, TrailProgressPort } from '@/contracts';
import type { TrailProgressSnapshot } from '@/contracts/trail-schema';
import { createEmptyTrailProgress } from '@/core';
import type { AudioSfxPort, ChessSoundEvent } from '@/core';
import { LessonPlayer } from '@/features/lesson-player/lesson-player';
import type { LessonPlayerProps } from '@/features/lesson-player/lesson-player-types';
import { BoardPreferencesProvider } from '@/shared/design-system/board-preferences-context';

const START_FEN = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';

function exercise(overrides: Partial<Exercise> & { exercise_id: string }): Exercise {
  return {
    lesson_id: 'l1',
    type: 'PLAY_MOVE',
    elo_rating: 200,
    fen: START_FEN,
    orientation: 'white',
    tutor_prompt: `Prompt ${overrides.exercise_id}`,
    solution_uci: ['e2e4'],
    arrows: [],
    hints: ['Dica um.', 'Dica dois.'],
    feedback_success: `Certo ${overrides.exercise_id}!`,
    feedback_error: `Errado ${overrides.exercise_id}.`,
    concept_tags: [],
    ...overrides,
  };
}

const playMove = exercise({ exercise_id: 'ex_move' });
const choice = exercise({
  exercise_id: 'ex_choice',
  type: 'MULTIPLE_CHOICE',
  solution_uci: [],
  hints: [],
  choices: ['Opção A', 'Opção B', 'Opção C'],
  correct_choice_index: 1,
});
const choice2 = exercise({ ...choice, exercise_id: 'ex_choice2' });

const sections: SectionDefinition[] = [
  {
    section_id: 'sec_01',
    section_number: 1,
    title: 'S1',
    elo_range: { min: 0, max: 400 },
    tutor_id: 'pipo',
    units: [
      {
        unit_id: 'u1',
        section_id: 'sec_01',
        order: 1,
        title: 'U1',
        description: 'U1',
        elo_range: { min: 0, max: 100 },
        tutor_id: 'pipo',
        lessons: [],
      },
    ],
  },
  {
    section_id: 'sec_02',
    section_number: 2,
    title: 'S2',
    elo_range: { min: 400, max: 800 },
    tutor_id: 'mina',
    placement_test: { test_id: 'pt2', min_accuracy_percent: 50, exercise_ids: ['a'] },
    units: [],
  },
];

function createAudio(): AudioSfxPort & {
  play: ReturnType<typeof vi.fn<(e: ChessSoundEvent) => void>>;
} {
  return {
    play: vi.fn<(e: ChessSoundEvent) => void>(),
    setEnabled: vi.fn(),
    isEnabled: vi.fn(() => true),
  };
}

function createProgressPort() {
  const save = vi.fn<(s: TrailProgressSnapshot) => void>();
  const port: TrailProgressPort = {
    load: vi.fn(() => createEmptyTrailProgress()),
    save,
    reset: vi.fn(),
  };
  return { port, save };
}

function setup(overrides: Partial<LessonPlayerProps> = {}) {
  const audioPort = createAudio();
  const { port, save } = createProgressPort();
  const props: LessonPlayerProps = {
    mode: 'lesson',
    activityId: 'l1',
    sectionId: 'sec_01',
    title: 'Peças',
    tutor: { id: 'pipo', name: 'Pipo, o Escudeiro' },
    exercises: [playMove, choice],
    sections,
    exitHref: '/aprender',
    audioPort,
    progressPort: port,
    ...overrides,
  };
  const utils = render(
    <BoardPreferencesProvider>
      <LessonPlayer {...props} />
    </BoardPreferencesProvider>
  );
  return { ...utils, audioPort, save, port };
}

function square(container: HTMLElement, sq: string): HTMLElement {
  const el = container.querySelector<HTMLElement>(`[data-square="${sq}"]`);
  if (!el) throw new Error(`Casa ${sq} não encontrada`);
  return el;
}

async function playUci(
  user: ReturnType<typeof userEvent.setup>,
  container: HTMLElement,
  from: string,
  to: string
) {
  await user.click(square(container, from));
  await user.click(square(container, to));
}

function pieceAt(container: HTMLElement, sq: string): string | null {
  return (
    container.querySelector<HTMLElement>(`[data-square="${sq}"] [data-piece]`)?.dataset.piece ??
    null
  );
}

const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

const guided = exercise({
  exercise_id: 'ex_guided',
  type: 'GUIDED_THEORY',
  tutor_prompt: 'Guiada ex_guided',
});

const blunder = exercise({
  exercise_id: 'ex_blunder',
  type: 'BLUNDER_CHECK',
  opponent_pre_move_uci: 'e2e4',
  orientation: 'black',
  solution_uci: ['e7e5'],
});

function lessonSounds(audio: ReturnType<typeof createAudio>): ChessSoundEvent[] {
  return audio.play.mock.calls
    .map((c) => c[0])
    .filter((e) => e === 'lesson-correct' || e === 'lesson-wrong' || e === 'lesson-complete');
}

beforeEach(() => {
  window.localStorage.clear();
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('LessonPlayer', () => {
  it('mostra topo, tutor, prompt, modo e barra de progresso acessível', () => {
    setup();
    expect(screen.getByText('Lição')).toBeInTheDocument();
    expect(screen.getByText('Pipo, o Escudeiro')).toBeInTheDocument();
    expect(screen.getByText('P')).toBeInTheDocument();
    expect(screen.getByText('Prompt ex_move')).toBeInTheDocument();
    const bar = screen.getByRole('progressbar');
    expect(bar).toHaveAttribute('aria-valuenow', '0');
    expect(bar).toHaveAttribute('aria-valuemax', '2');
    expect(screen.getByRole('button', { name: 'Dica' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Continuar' })).not.toBeInTheDocument();
  });

  it('fluxo completo: acerto, múltipla escolha, conclusão e persistência única', async () => {
    const user = userEvent.setup();
    const { container, audioPort, save } = setup();

    await playUci(user, container, 'e2', 'e4');
    expect(await screen.findByText('Certo ex_move!')).toBeInTheDocument();
    const cont = screen.getByRole('button', { name: 'Continuar' });
    expect(cont).toHaveFocus();
    expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '1');
    expect(lessonSounds(audioPort)).toEqual(['lesson-correct']);

    await user.click(cont);
    expect(screen.getByText('Prompt ex_choice')).toBeInTheDocument();
    const verify = screen.getByRole('button', { name: 'Verificar' });
    expect(verify).toBeDisabled();
    expect(screen.queryByRole('button', { name: 'Dica' })).not.toBeInTheDocument();

    const optB = screen.getByRole('button', { name: 'Opção B' });
    await user.click(optB);
    expect(optB).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('button', { name: 'Opção A' })).toHaveAttribute(
      'aria-pressed',
      'false'
    );
    await user.click(verify);
    expect(await screen.findByText('Certo ex_choice!')).toBeInTheDocument();
    expect(lessonSounds(audioPort)).toEqual(['lesson-correct', 'lesson-correct']);

    await user.click(screen.getByRole('button', { name: 'Continuar' }));
    expect(screen.getByText('100%')).toBeInTheDocument();
    expect(screen.getByText(/2 de 2/)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Voltar para a Trilha' })).toHaveAttribute(
      'href',
      '/aprender'
    );
    expect(lessonSounds(audioPort)).toEqual([
      'lesson-correct',
      'lesson-correct',
      'lesson-complete',
    ]);
    expect(save).toHaveBeenCalledTimes(1);
    expect(save.mock.calls[0]?.[0].completedLessonIds).toContain('l1');
    expect(save.mock.calls[0]?.[0].lessonBestAccuracy['l1']).toBe(100);
  });

  it('erro re-enfileira para o fim, avisa e toca lesson-wrong uma vez', async () => {
    const user = userEvent.setup();
    const { container, audioPort } = setup();

    await playUci(user, container, 'd2', 'd4');
    expect(await screen.findByText('Errado ex_move.')).toBeInTheDocument();
    expect(screen.getByText('Este desafio voltará no final da lição.')).toBeInTheDocument();
    expect(lessonSounds(audioPort)).toEqual(['lesson-wrong']);
    expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '0');

    await user.click(screen.getByRole('button', { name: 'Continuar' }));
    // O desafio foi para o fim: agora vem a múltipla escolha.
    expect(screen.getByText('Prompt ex_choice')).toBeInTheDocument();
    expect(screen.queryByText('Este desafio voltará no final da lição.')).not.toBeInTheDocument();
  });

  it('múltipla escolha errada mostra erro e permanece sem lance no tabuleiro', async () => {
    const user = userEvent.setup();
    setup({ exercises: [choice, choice2] });
    await user.click(screen.getByRole('button', { name: 'Opção A' }));
    await user.click(screen.getByRole('button', { name: 'Verificar' }));
    expect(await screen.findByText('Errado ex_choice.')).toBeInTheDocument();
    expect(screen.getByText('Este desafio voltará no final da lição.')).toBeInTheDocument();
  });

  it('dica revela texto e some quando acabam as dicas', async () => {
    const user = userEvent.setup();
    setup();
    await user.click(screen.getByRole('button', { name: 'Dica' }));
    expect(screen.getByText('Dica um.')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Dica' }));
    expect(screen.getByText('Dica dois.')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Dica' })).not.toBeInTheDocument();
  });

  it('Enter avança quando o sheet está aberto, sem disparar duas vezes', async () => {
    const user = userEvent.setup();
    const { container } = setup({ exercises: [playMove, choice, choice2] });
    await playUci(user, container, 'e2', 'e4');
    await screen.findByText('Certo ex_move!');
    await wait(350); // guarda anti-avanço acidental (M-1)
    await user.keyboard('{Enter}');
    expect(screen.getByText('Prompt ex_choice')).toBeInTheDocument();
    expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '1');
  });

  it('Enter com foco fora do botão (body) também avança uma vez', async () => {
    const user = userEvent.setup();
    const { container } = setup({ exercises: [playMove, choice, choice2] });
    await playUci(user, container, 'e2', 'e4');
    await screen.findByText('Certo ex_move!');
    await wait(350); // guarda anti-avanço acidental (M-1)
    (document.activeElement as HTMLElement).blur();
    fireEvent.keyDown(document.body, { key: 'Enter' });
    expect(screen.getByText('Prompt ex_choice')).toBeInTheDocument();
    expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '1');
  });

  it('diálogo de saída: abre, permite continuar e oferece Sair para exitHref', async () => {
    const user = userEvent.setup();
    setup();
    await user.click(screen.getByRole('button', { name: 'Sair da lição' }));
    const dialog = await screen.findByRole('dialog');
    expect(
      within(dialog).getByText(/Sair agora\? Seu progresso nesta lição será perdido\./)
    ).toBeInTheDocument();
    expect(within(dialog).getByRole('link', { name: 'Sair' })).toHaveAttribute('href', '/aprender');
    await user.click(within(dialog).getByRole('button', { name: 'Continuar lição' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(screen.getByText('Prompt ex_move')).toBeInTheDocument();
  });

  it('nivelamento aprovado persiste pulo de unidades via porta e sem re-enfileirar', async () => {
    const user = userEvent.setup();
    const { save, audioPort } = setup({
      mode: 'placement',
      activityId: 'pt2',
      sectionId: 'sec_02',
      tutor: { id: 'mina', name: 'Mina Centelha' },
      exercises: [choice, choice2],
      minAccuracyPercent: 50,
    });
    expect(screen.getByText('Teste de Nivelamento')).toBeInTheDocument();
    expect(screen.getByText('M')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Dica' })).not.toBeInTheDocument();

    // 1º errado (sem aviso de repetição), 2º certo => 50% >= 50%.
    await user.click(screen.getByRole('button', { name: 'Opção A' }));
    await user.click(screen.getByRole('button', { name: 'Verificar' }));
    expect(await screen.findByText('Errado ex_choice.')).toBeInTheDocument();
    expect(screen.queryByText(/voltará no final/)).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Continuar' }));
    await user.click(screen.getByRole('button', { name: 'Opção B' }));
    await user.click(screen.getByRole('button', { name: 'Verificar' }));
    await user.click(await screen.findByRole('button', { name: 'Continuar' }));

    expect(screen.getByText('Aprovado!')).toBeInTheDocument();
    expect(screen.getByText(/mínimo/i)).toHaveTextContent('50%');
    expect(save).toHaveBeenCalledTimes(1);
    expect(save.mock.calls[0]?.[0].skippedUnitIds).toEqual(['u1']);
    expect(lessonSounds(audioPort).at(-1)).toBe('lesson-complete');
  });

  it('nivelamento reprovado mostra aviso e não altera o progresso', async () => {
    const user = userEvent.setup();
    const { save } = setup({
      mode: 'placement',
      activityId: 'pt2',
      sectionId: 'sec_02',
      exercises: [choice],
      minAccuracyPercent: 80,
    });
    await user.click(screen.getByRole('button', { name: 'Opção A' }));
    await user.click(screen.getByRole('button', { name: 'Verificar' }));
    await user.click(await screen.findByRole('button', { name: 'Continuar' }));
    expect(screen.getByText('Ainda não foi desta vez')).toBeInTheDocument();
    expect(screen.getByText(/mínimo/i)).toHaveTextContent('80%');
    expect(save).not.toHaveBeenCalled();
    expect(screen.getByRole('link', { name: 'Voltar para a Trilha' })).toBeInTheDocument();
  });

  it('I-1: o tabuleiro mostra o lance do aluno após acerto', async () => {
    const user = userEvent.setup();
    const { container } = setup({ exercises: [playMove, choice] });
    await playUci(user, container, 'e2', 'e4');
    await screen.findByText('Certo ex_move!');
    await waitFor(() => expect(pieceAt(container, 'e4')).toBe('wP'));
    expect(pieceAt(container, 'e2')).toBeNull();
    expect(container.querySelector('[data-square-overlay="e4"]')).toHaveAttribute(
      'data-last-move',
      'true'
    );
  });

  it('I-1: após erro o lance errado fica visível até Continuar', async () => {
    const user = userEvent.setup();
    const { container } = setup({ exercises: [playMove, choice] });
    await playUci(user, container, 'd2', 'd4');
    await screen.findByText('Errado ex_move.');
    expect(pieceAt(container, 'd4')).toBe('wP');
    expect(pieceAt(container, 'd2')).toBeNull();
  });

  it('I-1: com validador assíncrono pendente o lance aparece e outro lance é ignorado', async () => {
    const user = userEvent.setup();
    let resolve!: (v: boolean) => void;
    const isEquivalentWinningMove = vi.fn(
      () =>
        new Promise<boolean>((r) => {
          resolve = r;
        })
    );
    const { container, audioPort } = setup({
      exercises: [playMove, choice],
      moveValidator: { isEquivalentWinningMove },
    });
    await playUci(user, container, 'd2', 'd4');
    await waitFor(() => expect(pieceAt(container, 'd4')).toBe('wP'));
    await playUci(user, container, 'a2', 'a4');
    expect(pieceAt(container, 'a4')).toBeNull();
    expect(pieceAt(container, 'a2')).toBe('wP');
    expect(isEquivalentWinningMove).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole('button', { name: 'Continuar' })).not.toBeInTheDocument();

    await act(async () => {
      resolve(true);
    });
    expect(await screen.findByText('Certo ex_move!')).toBeInTheDocument();
    expect(lessonSounds(audioPort)).toEqual(['lesson-correct']);
  });

  it('I-2: GUIDED_THEORY errado fica no card, diz "Tente de novo." e restaura o tabuleiro', async () => {
    const user = userEvent.setup();
    const { container } = setup({ exercises: [guided, choice] });
    await playUci(user, container, 'd2', 'd4');
    expect(await screen.findByText('Tente de novo.')).toBeInTheDocument();
    expect(pieceAt(container, 'd4')).toBe('wP');
    await wait(350);
    await user.click(screen.getByRole('button', { name: 'Continuar' }));
    expect(screen.getByText('Guiada ex_guided')).toBeInTheDocument();
    expect(screen.queryByText('Tente de novo.')).not.toBeInTheDocument();
    await waitFor(() => expect(pieceAt(container, 'd2')).toBe('wP'));
    expect(pieceAt(container, 'd4')).toBeNull();
  });

  it('I-2: BLUNDER_CHECK destaca o último lance do adversário', () => {
    const { container } = setup({ exercises: [blunder] });
    expect(pieceAt(container, 'e4')).toBe('wP');
    expect(container.querySelector('[data-square-overlay="e2"]')).toHaveAttribute(
      'data-last-move',
      'true'
    );
    expect(container.querySelector('[data-square-overlay="e4"]')).toHaveAttribute(
      'data-last-move',
      'true'
    );
  });

  it('I-2: falha ao salvar mostra alerta de persistência', async () => {
    const user = userEvent.setup();
    const { save } = setup({ exercises: [choice] });
    save.mockImplementation(() => {
      throw new Error('quota');
    });
    await user.click(screen.getByRole('button', { name: 'Opção B' }));
    await user.click(screen.getByRole('button', { name: 'Verificar' }));
    await screen.findByText('Certo ex_choice!');
    await wait(350);
    await user.click(screen.getByRole('button', { name: 'Continuar' }));
    expect(screen.getByRole('alert')).toHaveTextContent(/não foi possível salvar/i);
  });

  it('I-2: Enter conta exatamente uma resposta e uma conclusão', async () => {
    const user = userEvent.setup();
    const { container, audioPort, save } = setup({ exercises: [playMove] });
    await playUci(user, container, 'e2', 'e4');
    await screen.findByText('Certo ex_move!');
    await wait(350);
    await user.keyboard('{Enter}');
    expect(screen.getByTestId('lesson-complete')).toBeInTheDocument();
    expect(lessonSounds(audioPort)).toEqual(['lesson-correct', 'lesson-complete']);
    expect(save).toHaveBeenCalledTimes(1);
  });

  it('I-3: Fechar, Dica e alternativas têm alvo de toque mínimo de 44px', () => {
    setup({ exercises: [playMove, choice] });
    expect(screen.getByRole('button', { name: 'Sair da lição' }).className).toContain(
      'min-h-[44px]'
    );
    expect(screen.getByRole('button', { name: 'Dica' }).className).toContain('min-h-[44px]');
    cleanup();
    setup({ exercises: [choice] });
    for (const name of ['Opção A', 'Opção B', 'Opção C']) {
      expect(screen.getByRole('button', { name }).className).toContain('min-h-[44px]');
    }
  });

  it('I-4: ao avançar o foco vai ao balão do tutor; ao concluir, ao h1 com o resultado', async () => {
    const user = userEvent.setup();
    const { container } = setup({ exercises: [playMove, choice] });
    await playUci(user, container, 'e2', 'e4');
    await screen.findByText('Certo ex_move!');
    await wait(350);
    await user.click(screen.getByRole('button', { name: 'Continuar' }));
    const prompt = screen.getByText('Prompt ex_choice');
    expect(document.activeElement).toHaveAttribute('tabindex', '-1');
    expect(document.activeElement).toContainElement(prompt);

    await user.click(screen.getByRole('button', { name: 'Opção B' }));
    await user.click(screen.getByRole('button', { name: 'Verificar' }));
    await screen.findByText('Certo ex_choice!');
    await wait(350);
    await user.click(screen.getByRole('button', { name: 'Continuar' }));
    const h1 = screen.getByRole('heading', { level: 1 });
    expect(document.activeElement).toBe(h1);
    expect(h1).toHaveAccessibleDescription(/100%/);
  });

  it('M-1: Continuar é ignorado nos primeiros 300ms do feedback', () => {
    vi.useFakeTimers();
    try {
      setup({ exercises: [choice, choice2] });
      fireEvent.click(screen.getByRole('button', { name: 'Opção B' }));
      fireEvent.click(screen.getByRole('button', { name: 'Verificar' }));
      expect(screen.getByText('Certo ex_choice!')).toBeInTheDocument();
      fireEvent.click(screen.getByRole('button', { name: 'Continuar' }));
      fireEvent.keyDown(document.body, { key: 'Enter' });
      expect(screen.getByText('Certo ex_choice!')).toBeInTheDocument();
      act(() => {
        vi.advanceTimersByTime(310);
      });
      fireEvent.keyDown(document.body, { key: 'Enter' });
      expect(screen.queryByText('Certo ex_choice!')).not.toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'Verificar' })).toBeInTheDocument();
    } finally {
      vi.useRealTimers();
    }
  });

  it('M-5: superfícies de acerto e erro usam tint de success/danger', async () => {
    const user = userEvent.setup();
    const { container } = setup({ exercises: [playMove, choice] });
    await playUci(user, container, 'e2', 'e4');
    await screen.findByText('Certo ex_move!');
    expect(screen.getByRole('region', { name: 'Feedback' }).className).toContain(
      'bg-ac-success/10'
    );
    cleanup();
    const second = setup({ exercises: [playMove, choice] });
    await playUci(user, second.container, 'd2', 'd4');
    await screen.findByText('Errado ex_move.');
    expect(screen.getByRole('region', { name: 'Feedback' }).className).toContain('bg-ac-danger/10');
  });

  it('M-6: alternativas com texto repetido não colidem (key por índice)', () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
    setup({ exercises: [{ ...choice, choices: ['Igual', 'Igual', 'Outra'] }] });
    expect(screen.getAllByRole('button', { name: 'Igual' })).toHaveLength(2);
    expect(spy).not.toHaveBeenCalled();
  });
});
