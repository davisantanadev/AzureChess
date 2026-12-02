import { describe, expect, it } from 'vitest';
import { createLocalTrailProgressAdapter } from '@/adapters/storage/local-trail-progress-adapter';
import { completeLesson, createEmptyTrailProgress } from '@/core/curriculum/trail-progress';

const KEY = 'azurechess:trail-progress:v1';

function fakeStorage(initial: Record<string, string> = {}) {
  const data = new Map(Object.entries(initial));
  return {
    data,
    getItem: (k: string) => data.get(k) ?? null,
    setItem: (k: string, v: string) => void data.set(k, v),
    removeItem: (k: string) => void data.delete(k),
  };
}

const throwing = {
  getItem: (): string | null => {
    throw new Error('negado');
  },
  setItem: (): void => {
    throw new Error('cota');
  },
  removeItem: (): void => {
    throw new Error('negado');
  },
};

describe('local-trail-progress-adapter', () => {
  it('save/load faz round-trip na chave versionada', () => {
    const storage = fakeStorage();
    const a = createLocalTrailProgressAdapter({ storage });
    const snap = completeLesson(createEmptyTrailProgress(), 'l1', 80);
    a.save(snap);
    expect(storage.data.has(KEY)).toBe(true);
    expect(createLocalTrailProgressAdapter({ storage }).load()).toEqual(snap);
  });

  it('sem dado salvo retorna snapshot vazio', () => {
    expect(createLocalTrailProgressAdapter({ storage: fakeStorage() }).load()).toEqual(
      createEmptyTrailProgress()
    );
  });

  it('JSON corrompido ou inválido retorna snapshot vazio', () => {
    for (const raw of ['{nao-json', JSON.stringify({ version: 9 })]) {
      const a = createLocalTrailProgressAdapter({ storage: fakeStorage({ [KEY]: raw }) });
      expect(a.load()).toEqual(createEmptyTrailProgress());
    }
  });

  it('save rejeita snapshot inválido', () => {
    const a = createLocalTrailProgressAdapter({ storage: fakeStorage() });
    expect(() =>
      a.save({ ...createEmptyTrailProgress(), lessonBestAccuracy: { x: 500 } })
    ).toThrow();
  });

  it('setItem que lança: guarda em memória e load seguinte devolve a memória', () => {
    const storage = { ...fakeStorage(), setItem: throwing.setItem };
    const a = createLocalTrailProgressAdapter({ storage });
    const snap = completeLesson(createEmptyTrailProgress(), 'l1', 80);
    expect(() => a.save(snap)).not.toThrow();
    expect(a.load()).toEqual(snap);
  });

  it('storage totalmente indisponível não lança', () => {
    const a = createLocalTrailProgressAdapter({ storage: throwing });
    expect(a.load()).toEqual(createEmptyTrailProgress());
    expect(() => a.reset()).not.toThrow();
  });

  it('storage null funciona só em memória', () => {
    const a = createLocalTrailProgressAdapter({ storage: null });
    const snap = completeLesson(createEmptyTrailProgress(), 'l2', 10);
    a.save(snap);
    expect(a.load()).toEqual(snap);
    a.reset();
    expect(a.load()).toEqual(createEmptyTrailProgress());
  });

  it('reset remove a chave e limpa a memória', () => {
    const storage = fakeStorage();
    const a = createLocalTrailProgressAdapter({ storage });
    a.save(completeLesson(createEmptyTrailProgress(), 'l1', 50));
    a.reset();
    expect(storage.data.has(KEY)).toBe(false);
    expect(a.load()).toEqual(createEmptyTrailProgress());
  });

  it('default usa globalThis.localStorage', () => {
    globalThis.localStorage.clear();
    const a = createLocalTrailProgressAdapter();
    a.save(completeLesson(createEmptyTrailProgress(), 'l1', 50));
    expect(globalThis.localStorage.getItem(KEY)).not.toBeNull();
    a.reset();
    expect(globalThis.localStorage.getItem(KEY)).toBeNull();
  });

  it('load não expõe a referência interna do fallback em memória', () => {
    const a = createLocalTrailProgressAdapter({ storage: null });
    a.save(completeLesson(createEmptyTrailProgress(), 'l1', 80));
    const first = a.load();
    first.completedLessonIds.push('hack');
    first.lessonBestAccuracy.hack = 1;
    const second = a.load();
    expect(second.completedLessonIds).toEqual(['l1']);
    expect(second.lessonBestAccuracy).toEqual({ l1: 80 });
    expect(second).not.toBe(first);
  });
});
