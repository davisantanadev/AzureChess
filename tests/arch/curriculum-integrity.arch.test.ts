import { describe, expect, it } from 'vitest';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';
import { ExerciseSchema, type Exercise } from '@/contracts';
import { validateExerciseIntegrity } from '@/core';
import { validateExerciseIntegrity as validateFromModule } from '@/core/curriculum/validate-exercise';

function collectJsonFiles(dir: string): string[] {
  if (!existsSync(dir)) {
    return [];
  }

  const entries = readdirSync(dir, { withFileTypes: true }).sort((a, b) =>
    a.name.localeCompare(b.name)
  );
  const files: string[] = [];

  for (const entry of entries) {
    const fullPath = join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...collectJsonFiles(fullPath));
    } else if (entry.isFile() && entry.name.endsWith('.json')) {
      files.push(fullPath);
    }
  }

  return files;
}

function createValidScholarExercise(): Record<string, unknown> {
  return {
    exercise_id: 'ex_tactic_mate_f7_001',
    lesson_id: 'unit_02_lesson_03',
    type: 'PLAY_MOVE',
    elo_rating: 650,
    fen: 'r1bqkb1r/pppp1ppp/2n2n2/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR w KQkq - 4 4',
    orientation: 'white',
    tutor_prompt: 'As Pretas deixaram o ponto f7 desprotegido. Encontre o xeque-mate em 1!',
    solution_uci: ['h5f7'],
    arrows: [
      { from: 'c4', to: 'f7', color: 'green' },
      { from: 'h5', to: 'f7', color: 'green' },
    ],
    hints: [
      'Olhe para a casa f7, atacada pelo seu Bispo e pela sua Dama.',
      'Capture o peão em f7 com a Dama.',
    ],
    feedback_success: 'Xeque-mate! O Bispo em c4 protege a Dama, impedindo o Rei de capturá-la.',
    feedback_error: 'Esse lance não dá mate. Verifique qual peça pode capturar em f7 com proteção.',
    concept_tags: ['mateIn1', 'f7Weakness'],
  };
}

describe('Fitness Function — Integridade Curricular (FF-03)', () => {
  it('1. aceita o arquivo real content/curriculum/samples/ex_tactic_mate_f7_001.json (h5f7 mate em 1) e normaliza setas', () => {
    const samplePath = resolve(
      process.cwd(),
      'content/curriculum/samples/ex_tactic_mate_f7_001.json'
    );
    expect(existsSync(samplePath)).toBe(true);

    const raw = JSON.parse(readFileSync(samplePath, 'utf-8')) as unknown;
    const result = validateExerciseIntegrity(raw);

    expect(validateFromModule).toBe(validateExerciseIntegrity);
    expect(result.ok).toBe(true);
    if (!result.ok) return;

    const exercise: Exercise = result.exercise;
    expect(exercise.exercise_id).toBe('ex_tactic_mate_f7_001');
    expect(exercise.solution_uci).toEqual(['h5f7']);
    expect(exercise.arrows).toEqual([
      { from: 'c4', to: 'f7', role: 'good' },
      { from: 'h5', to: 'f7', role: 'good' },
    ]);
    expect(exercise.concept_tags).toEqual(['mateIn1', 'f7Weakness']);
  });

  it('normaliza cores semânticas de setas (green/red/yellow -> good/threat/plan) via ExerciseSchema', () => {
    const input = createValidScholarExercise();
    input.arrows = [
      { from: 'c4', to: 'f7', color: 'green' },
      { from: 'f6', to: 'h5', color: 'red' },
      { from: 'h5', to: 'f7', color: 'yellow' },
    ];

    const parsed = ExerciseSchema.safeParse(input);
    expect(parsed.success).toBe(true);
    if (!parsed.success) return;

    expect(parsed.data.arrows).toEqual([
      { from: 'c4', to: 'f7', role: 'good' },
      { from: 'f6', to: 'h5', role: 'threat' },
      { from: 'h5', to: 'f7', role: 'plan' },
    ]);
  });

  it('2. rejeita JSON com FEN ilegal ou posição já finalizada', () => {
    const invalidFen = createValidScholarExercise();
    invalidFen.fen = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0';

    const resInvalid = validateExerciseIntegrity(invalidFen);
    expect(resInvalid.ok).toBe(false);
    if (!resInvalid.ok) {
      expect(resInvalid.errors.length).toBeGreaterThan(0);
    }

    const finishedGame = createValidScholarExercise();
    // Mate do Pastor já aplicado (xeque-mate consumado)
    finishedGame.fen = 'r1bqkb1r/pppp1Qpp/2n2n2/4p3/2B1P3/8/PPPP1PPP/RNB1K1NR b KQkq - 0 4';
    finishedGame.orientation = 'black';

    const resGameOver = validateExerciseIntegrity(finishedGame);
    expect(resGameOver.ok).toBe(false);
  });

  it('3. rejeita JSON onde lance em solution_uci (ex.: h5h8 atravessando peças) é ilegal na posição FEN', () => {
    const illegalMove = createValidScholarExercise();
    illegalMove.solution_uci = ['h5h8'];

    const resIllegal = validateExerciseIntegrity(illegalMove);
    expect(resIllegal.ok).toBe(false);
    if (!resIllegal.ok) {
      expect(resIllegal.errors.some((err) => err.includes('h5h8'))).toBe(true);
    }

    const emptySolution = createValidScholarExercise();
    emptySolution.solution_uci = [];

    const resEmpty = validateExerciseIntegrity(emptySolution);
    expect(resEmpty.ok).toBe(false);
  });

  it('4. rejeita arrows com casa fora de a1..h8', () => {
    const badArrow = createValidScholarExercise();
    badArrow.arrows = [{ from: 'c4', to: 'z9', color: 'green' }];

    const result = validateExerciseIntegrity(badArrow);
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.errors.length).toBeGreaterThan(0);
    }
  });

  it('valida orientação consistente e suporte a MULTIPLE_CHOICE com choices e correct_choice_index', () => {
    const wrongOrientation = createValidScholarExercise();
    wrongOrientation.orientation = 'black';

    const resOrientation = validateExerciseIntegrity(wrongOrientation);
    expect(resOrientation.ok).toBe(false);

    const multipleChoice = {
      ...createValidScholarExercise(),
      exercise_id: 'ex_theory_f7_001',
      type: 'MULTIPLE_CHOICE',
      solution_uci: [],
      choices: ['A casa f7 (protegida apenas pelo Rei)', 'A casa h8'],
      correct_choice_index: 0,
    };

    const resMcValid = validateExerciseIntegrity(multipleChoice);
    expect(resMcValid.ok).toBe(true);

    const mcOutOfBounds = {
      ...multipleChoice,
      correct_choice_index: 5,
    };
    const resMcInvalid = validateExerciseIntegrity(mcOutOfBounds);
    expect(resMcInvalid.ok).toBe(false);
  });

  it('5. varre automaticamente todos os arquivos content/curriculum/**/*.json garantindo IDs únicos e zero erros', () => {
    const curriculumRoot = resolve(process.cwd(), 'content/curriculum');
    const jsonFiles = collectJsonFiles(curriculumRoot);

    expect(jsonFiles.length).toBeGreaterThan(0);

    const seenIds = new Map<string, string>();
    const failures: string[] = [];

    for (const filePath of jsonFiles) {
      const relPath = relative(process.cwd(), filePath).replaceAll('\\', '/');
      let parsed: unknown;

      try {
        parsed = JSON.parse(readFileSync(filePath, 'utf-8')) as unknown;
      } catch (error) {
        failures.push(`${relPath}: JSON inválido (${String(error)})`);
        continue;
      }

      const result = validateExerciseIntegrity(parsed);
      if (!result.ok) {
        failures.push(`${relPath}: ${result.errors.join(' | ')}`);
        continue;
      }

      const id = result.exercise.exercise_id;
      const previousFile = seenIds.get(id);
      if (previousFile !== undefined) {
        failures.push(`${relPath}: exercise_id duplicado "${id}" (já usado em ${previousFile})`);
      } else {
        seenIds.set(id, relPath);
      }
    }

    expect(failures).toEqual([]);
  });
});
