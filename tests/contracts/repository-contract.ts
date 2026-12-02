import { afterEach, describe, expect, it } from 'vitest';
import {
  COHORT_MAX_SIZE,
  type EconomicEventInput,
  type GamificationProfile,
  type GamificationRepositoryPort,
  type LeagueRepositoryPort,
  type ShopItemId,
  type TrailProgressRepositoryPort,
  type TrailProgressSnapshot,
} from '@/contracts';

export interface RepositoryContractSubject {
  gamification: GamificationRepositoryPort;
  trail: TrailProgressRepositoryPort;
  league: LeagueRepositoryPort;
  cleanup?: () => Promise<void>;
}

const NOW_MS = 1_800_000_000_000;
const WEEK = '2026-W49';
const OTHER_WEEK = '2026-W50';

function defaultsProfile(): GamificationProfile {
  return {
    xpTotal: 0,
    gems: 0,
    hearts: 5,
    heartsUpdatedAtMs: NOW_MS,
    isPremium: false,
    streakCount: 0,
    streakLastActivityDate: null,
    streakTimezone: 'America/Sao_Paulo',
    streakFreezes: 0,
    equippedBoardTheme: 'azure_slate',
    leagueTier: 'peao',
    leagueWeekKey: null,
  };
}

function emptyTrail(): TrailProgressSnapshot {
  return { version: 1, completedLessonIds: [], skippedUnitIds: [], lessonBestAccuracy: {} };
}

function sorted(values: readonly string[]): string[] {
  return [...values].sort();
}

/** Evento que soma xp/gemas ao perfil; `calls.count` conta invocações de `mutate`. */
function gainEvent(
  key: string,
  xp: number,
  gems: number,
  opts: { eventType?: string; payloadHash?: string; calls?: { count: number } } = {}
): EconomicEventInput<string, { note: string }> {
  return {
    idempotencyKey: key,
    eventType: opts.eventType ?? 'lesson_completed',
    payloadHash: opts.payloadHash ?? `hash-${key}`,
    mutate: (profile) => {
      if (opts.calls) opts.calls.count += 1;
      return {
        profile: { ...profile, xpTotal: profile.xpTotal + xp, gems: profile.gems + gems },
        result: { note: `ganhou-${xp}` },
      };
    },
  };
}

/**
 * Suíte de contrato reutilizável para as três portas de persistência. Cada teste recebe
 * repositórios novos e isolados (`makeRepos`); `cleanup` roda ao final de cada teste.
 */
export function runRepositoryContract(
  label: string,
  makeRepos: () => Promise<RepositoryContractSubject>
): void {
  describe(`contrato dos repositórios: ${label}`, () => {
    const cleanups: Array<() => Promise<void>> = [];

    async function setup(): Promise<RepositoryContractSubject> {
      const subject = await makeRepos();
      if (subject.cleanup) cleanups.push(subject.cleanup);
      return subject;
    }

    afterEach(async () => {
      while (cleanups.length > 0) await cleanups.pop()!();
    });

    describe('perfil', () => {
      it('getProfile devolve null e createProfileIfMissing cria com defaults válidos', async () => {
        const { gamification } = await setup();
        expect(await gamification.getProfile('u1')).toBeNull();

        const created = await gamification.createProfileIfMissing('u1', defaultsProfile());
        expect(created).toMatchObject({
          leagueTier: 'peao',
          leagueWeekKey: null,
          equippedBoardTheme: 'azure_slate',
          hearts: 5,
          xpTotal: 0,
          gems: 0,
        });
        expect(await gamification.getProfile('u1')).toEqual(created);
        expect(await gamification.listOwnedItems('u1')).toEqual([]);
      });

      it('createProfileIfMissing é idempotente e não sobrescreve o perfil existente', async () => {
        const { gamification } = await setup();
        await gamification.createProfileIfMissing('u1', defaultsProfile());
        await gamification.applyEconomicEvent('u1', gainEvent('k1', 35, 5));

        const again = await gamification.createProfileIfMissing('u1', {
          ...defaultsProfile(),
          xpTotal: 999,
          gems: 999,
        });
        expect(again.xpTotal).toBe(35);
        expect(again.gems).toBe(5);
        expect((await gamification.getProfile('u1'))?.xpTotal).toBe(35);
      });

      it('createProfileIfMissing concorrente cria uma só vez', async () => {
        const { gamification } = await setup();
        const results = await Promise.all(
          Array.from({ length: 10 }, (_, i) =>
            gamification.createProfileIfMissing('u1', { ...defaultsProfile(), xpTotal: i })
          )
        );
        const first = results[0];
        for (const r of results) expect(r).toEqual(first);
      });

      it('perfis de usuários diferentes são independentes', async () => {
        const { gamification } = await setup();
        await gamification.createProfileIfMissing('u1', defaultsProfile());
        expect(await gamification.getProfile('u2')).toBeNull();
      });
    });

    describe('applyEconomicEvent', () => {
      it('applied grava perfil, itens e trilha e devolve deltas derivados', async () => {
        const { gamification, trail } = await setup();
        await gamification.createProfileIfMissing('u1', defaultsProfile());
        const newTrail: TrailProgressSnapshot = {
          version: 1,
          completedLessonIds: ['l1'],
          skippedUnitIds: [],
          lessonBestAccuracy: { l1: 90 },
          lastPlayedLessonId: 'l1',
        };
        const owned: ShopItemId[] = ['board_theme_emerald'];

        const res = await gamification.applyEconomicEvent('u1', {
          idempotencyKey: 'k1',
          eventType: 'lesson_completed',
          payloadHash: 'h1',
          mutate: (profile) => ({
            profile: { ...profile, xpTotal: profile.xpTotal + 35, gems: profile.gems + 5 },
            ownedItemIds: owned,
            trail: newTrail,
            result: { ok: true },
          }),
        });

        expect(res.status).toBe('applied');
        if (res.status !== 'applied') return;
        expect(res.xpDelta).toBe(35);
        expect(res.gemsDelta).toBe(5);
        expect(res.result).toEqual({ ok: true });
        expect(res.state.profile.xpTotal).toBe(35);
        expect(res.state.profile.gems).toBe(5);
        expect(res.state.ownedItemIds).toEqual(owned);
        expect(res.state.trail.completedLessonIds).toEqual(['l1']);

        expect((await gamification.getProfile('u1'))?.xpTotal).toBe(35);
        expect(await gamification.listOwnedItems('u1')).toEqual(owned);
        const stored = await trail.getSnapshot('u1');
        expect(stored.completedLessonIds).toEqual(['l1']);
        expect(stored.lessonBestAccuracy).toEqual({ l1: 90 });
      });

      it('deltas podem ser negativos (compra gasta gemas)', async () => {
        const { gamification } = await setup();
        await gamification.createProfileIfMissing('u1', { ...defaultsProfile(), gems: 100 });
        const res = await gamification.applyEconomicEvent('u1', {
          idempotencyKey: 'buy',
          eventType: 'shop_purchase',
          payloadHash: 'h',
          mutate: (profile) => ({ profile: { ...profile, gems: profile.gems - 40 } }),
        });
        expect(res.status).toBe('applied');
        if (res.status !== 'applied') return;
        expect(res.xpDelta).toBe(0);
        expect(res.gemsDelta).toBe(-40);
      });

      it('omitir ownedItemIds e trail não os altera', async () => {
        const { gamification, trail } = await setup();
        await gamification.createProfileIfMissing('u1', defaultsProfile());
        await gamification.applyEconomicEvent('u1', {
          idempotencyKey: 'a',
          eventType: 'x',
          payloadHash: 'h',
          mutate: (profile) => ({
            profile,
            ownedItemIds: ['board_theme_emerald'],
            trail: { ...emptyTrail(), completedLessonIds: ['l1'] },
          }),
        });
        await gamification.applyEconomicEvent('u1', gainEvent('b', 1, 0));
        expect(await gamification.listOwnedItems('u1')).toEqual(['board_theme_emerald']);
        expect((await trail.getSnapshot('u1')).completedLessonIds).toEqual(['l1']);
      });

      it('duplicate (mesma chave, eventType e payloadHash) não chama mutate e devolve o result original', async () => {
        const { gamification } = await setup();
        await gamification.createProfileIfMissing('u1', defaultsProfile());
        const calls = { count: 0 };
        const first = await gamification.applyEconomicEvent(
          'u1',
          gainEvent('k1', 35, 5, { calls })
        );
        expect(first.status).toBe('applied');
        expect(calls.count).toBe(1);

        // Entre as duas chamadas o estado muda por outro evento.
        await gamification.applyEconomicEvent('u1', gainEvent('k2', 10, 0));

        const second = await gamification.applyEconomicEvent(
          'u1',
          gainEvent('k1', 35, 5, { calls })
        );
        expect(second.status).toBe('duplicate');
        expect(calls.count).toBe(1);
        if (second.status !== 'duplicate') return;
        expect(second.result).toEqual({ note: 'ganhou-35' });
        expect(second.xpDelta).toBe(35);
        expect(second.gemsDelta).toBe(5);
        expect(second.state.profile.xpTotal).toBe(45);
        expect((await gamification.getProfile('u1'))?.xpTotal).toBe(45);
      });

      it('conflict com payloadHash diferente não chama mutate nem altera nada', async () => {
        const { gamification } = await setup();
        await gamification.createProfileIfMissing('u1', defaultsProfile());
        await gamification.applyEconomicEvent('u1', gainEvent('k1', 35, 5, { payloadHash: 'A' }));
        const calls = { count: 0 };
        const res = await gamification.applyEconomicEvent(
          'u1',
          gainEvent('k1', 999, 999, { payloadHash: 'B', calls })
        );
        expect(res.status).toBe('conflict');
        expect(calls.count).toBe(0);
        expect(res.state.profile.xpTotal).toBe(35);
        expect((await gamification.getProfile('u1'))?.xpTotal).toBe(35);
      });

      it('conflict com eventType diferente não chama mutate nem altera nada', async () => {
        const { gamification } = await setup();
        await gamification.createProfileIfMissing('u1', defaultsProfile());
        await gamification.applyEconomicEvent(
          'u1',
          gainEvent('k1', 35, 5, { eventType: 'lesson_completed' })
        );
        const calls = { count: 0 };
        const res = await gamification.applyEconomicEvent(
          'u1',
          gainEvent('k1', 999, 999, { eventType: 'shop_purchase', payloadHash: 'hash-k1', calls })
        );
        expect(res.status).toBe('conflict');
        expect(calls.count).toBe(0);
        expect((await gamification.getProfile('u1'))?.gems).toBe(5);
      });

      it('rejected não grava nada e a mesma chave pode ser reutilizada depois', async () => {
        const { gamification } = await setup();
        await gamification.createProfileIfMissing('u1', defaultsProfile());

        const rejected = await gamification.applyEconomicEvent<string>('u1', {
          idempotencyKey: 'k1',
          eventType: 'shop_purchase',
          payloadHash: 'h',
          mutate: () => ({ error: 'gemas insuficientes' }),
        });
        expect(rejected.status).toBe('rejected');
        if (rejected.status === 'rejected') expect(rejected.error).toBe('gemas insuficientes');
        expect((await gamification.getProfile('u1'))?.gems).toBe(0);

        const retry = await gamification.applyEconomicEvent(
          'u1',
          gainEvent('k1', 0, 20, {
            eventType: 'shop_purchase',
            payloadHash: 'h',
          })
        );
        expect(retry.status).toBe('applied');
        expect((await gamification.getProfile('u1'))?.gems).toBe(20);
      });

      it('mesma chave para usuários diferentes é independente', async () => {
        const { gamification } = await setup();
        await gamification.createProfileIfMissing('u1', defaultsProfile());
        await gamification.createProfileIfMissing('u2', defaultsProfile());

        const a = await gamification.applyEconomicEvent('u1', gainEvent('same', 35, 5));
        const b = await gamification.applyEconomicEvent('u2', gainEvent('same', 10, 1));
        expect(a.status).toBe('applied');
        expect(b.status).toBe('applied');
        expect((await gamification.getProfile('u1'))?.xpTotal).toBe(35);
        expect((await gamification.getProfile('u2'))?.xpTotal).toBe(10);

        // Reenvio da mesma chave com o mesmo conteúdo, pelo MESMO usuário, é duplicate.
        const c = await gamification.applyEconomicEvent('u2', gainEvent('same', 10, 1));
        expect(c.status).toBe('duplicate');
      });

      it('outro usuário, mesma chave, hash diferente: applied independente (não é conflict)', async () => {
        const { gamification } = await setup();
        await gamification.createProfileIfMissing('u1', defaultsProfile());
        await gamification.createProfileIfMissing('u2', defaultsProfile());
        await gamification.applyEconomicEvent('u1', gainEvent('same', 35, 5, { payloadHash: 'A' }));
        const res = await gamification.applyEconomicEvent(
          'u2',
          gainEvent('same', 10, 1, { payloadHash: 'B' })
        );
        expect(res.status).toBe('applied');
        expect((await gamification.getProfile('u2'))?.xpTotal).toBe(10);
        expect((await gamification.getProfile('u1'))?.xpTotal).toBe(35);
      });

      it('ida e volta de valores reais do perfil via applyEconomicEvent/getProfile', async () => {
        const { gamification } = await setup();
        await gamification.createProfileIfMissing('u1', defaultsProfile());
        const target: GamificationProfile = {
          ...defaultsProfile(),
          xpTotal: 120,
          streakCount: 3,
          streakLastActivityDate: '2026-12-01',
          heartsUpdatedAtMs: 1_800_000_123_456,
          leagueWeekKey: '2026-W49',
        };
        const res = await gamification.applyEconomicEvent('u1', {
          idempotencyKey: 'rt',
          eventType: 'x',
          payloadHash: 'h',
          mutate: () => ({ profile: target }),
        });
        expect(res.status).toBe('applied');
        expect(await gamification.getProfile('u1')).toEqual(target);
      });

      it('duplicate de evento sem result devolve result ausente (undefined)', async () => {
        const { gamification } = await setup();
        await gamification.createProfileIfMissing('u1', defaultsProfile());
        const event: EconomicEventInput = {
          idempotencyKey: 'nores',
          eventType: 'x',
          payloadHash: 'h',
          mutate: (profile) => ({ profile: { ...profile, xpTotal: 1 } }),
        };
        const first = await gamification.applyEconomicEvent('u1', event);
        expect(first.status).toBe('applied');
        const second = await gamification.applyEconomicEvent('u1', event);
        expect(second.status).toBe('duplicate');
        if (second.status !== 'duplicate') return;
        expect(second.result).toBeUndefined();
      });

      it('idempotencyKey vazia rejeita a Promise sem gravar', async () => {
        const { gamification } = await setup();
        await gamification.createProfileIfMissing('u1', defaultsProfile());
        await expect(gamification.applyEconomicEvent('u1', gainEvent('', 5, 0))).rejects.toThrow();
        expect((await gamification.getProfile('u1'))?.xpTotal).toBe(0);
      });

      it('ownedItemIds inválido devolvido por mutate rejeita sem gravar nem consumir a chave', async () => {
        const { gamification } = await setup();
        await gamification.createProfileIfMissing('u1', defaultsProfile());
        const bad = gamification.applyEconomicEvent('u1', {
          idempotencyKey: 'bad-owned',
          eventType: 'x',
          payloadHash: 'h',
          mutate: (profile) => ({
            profile: { ...profile, xpTotal: 50 },
            ownedItemIds: ['item_inexistente' as ShopItemId],
          }),
        });
        await expect(bad).rejects.toThrow();
        expect((await gamification.getProfile('u1'))?.xpTotal).toBe(0);
        expect(await gamification.listOwnedItems('u1')).toEqual([]);
        const ok = await gamification.applyEconomicEvent(
          'u1',
          gainEvent('bad-owned', 1, 0, {
            eventType: 'x',
            payloadHash: 'h',
          })
        );
        expect(ok.status).toBe('applied');
      });

      it('ownedItemIds é devolvido ORDENADO por id (listOwnedItems e state)', async () => {
        const { gamification } = await setup();
        await gamification.createProfileIfMissing('u1', defaultsProfile());
        const res = await gamification.applyEconomicEvent('u1', {
          idempotencyKey: 'own',
          eventType: 'x',
          payloadHash: 'h',
          mutate: (profile) => ({
            profile,
            ownedItemIds: [
              'board_theme_royal_night',
              'board_theme_emerald',
              'board_theme_classic_wood',
            ],
          }),
        });
        const expected = [
          'board_theme_classic_wood',
          'board_theme_emerald',
          'board_theme_royal_night',
        ];
        expect(res.status).toBe('applied');
        if (res.status === 'applied') expect(res.state.ownedItemIds).toEqual(expected);
        expect(await gamification.listOwnedItems('u1')).toEqual(expected);
      });

      it('trilha via applyEconomicEvent é MESCLA: nunca remove nem reduz precisão', async () => {
        const { gamification, trail } = await setup();
        await gamification.createProfileIfMissing('u1', defaultsProfile());
        const withTrail = (key: string, t: TrailProgressSnapshot): EconomicEventInput => ({
          idempotencyKey: key,
          eventType: 'lesson_completed',
          payloadHash: key,
          mutate: (profile) => ({ profile, trail: t }),
        });
        await gamification.applyEconomicEvent(
          'u1',
          withTrail('t1', {
            version: 1,
            completedLessonIds: ['l1'],
            skippedUnitIds: ['u_a'],
            lessonBestAccuracy: { l1: 90 },
            lastPlayedLessonId: 'l1',
          })
        );
        // Precisão menor, listas menores e sem lastPlayedLessonId: nada diminui, lastPlayed permanece.
        await gamification.applyEconomicEvent(
          'u1',
          withTrail('t2', {
            version: 1,
            completedLessonIds: ['l2'],
            skippedUnitIds: [],
            lessonBestAccuracy: { l1: 50, l2: 70 },
          })
        );
        const snap = await trail.getSnapshot('u1');
        expect(snap.completedLessonIds).toEqual(['l1', 'l2']);
        expect(snap.skippedUnitIds).toEqual(['u_a']);
        expect(snap.lessonBestAccuracy).toEqual({ l1: 90, l2: 70 });
        expect(snap.lastPlayedLessonId).toBe('l1');

        // lastPlayedLessonId presente sobrescreve.
        await gamification.applyEconomicEvent(
          'u1',
          withTrail('t3', { ...emptyTrail(), lastPlayedLessonId: 'l2' })
        );
        expect((await trail.getSnapshot('u1')).lastPlayedLessonId).toBe('l2');
      });

      it('perfil inválido devolvido por mutate é recusado sem gravar', async () => {
        const { gamification } = await setup();
        await gamification.createProfileIfMissing('u1', defaultsProfile());
        const bad = gamification.applyEconomicEvent('u1', {
          idempotencyKey: 'bad',
          eventType: 'x',
          payloadHash: 'h',
          mutate: (profile) => ({ profile: { ...profile, hearts: 9, xpTotal: 500 } }),
        });
        await expect(bad).rejects.toThrow();
        const stored = await gamification.getProfile('u1');
        expect(stored?.hearts).toBe(5);
        expect(stored?.xpTotal).toBe(0);

        // A chave não foi consumida.
        const ok = await gamification.applyEconomicEvent('u1', {
          idempotencyKey: 'bad',
          eventType: 'x',
          payloadHash: 'h',
          mutate: (profile) => ({ profile: { ...profile, xpTotal: 1 } }),
        });
        expect(ok.status).toBe('applied');
      });

      it('perfil inexistente rejeita a Promise', async () => {
        const { gamification } = await setup();
        await expect(
          gamification.applyEconomicEvent('ghost', gainEvent('k', 1, 1))
        ).rejects.toThrow();
        expect(await gamification.getProfile('ghost')).toBeNull();
      });

      it('mutate recebe estado atual e não consegue vazar referências para o repositório', async () => {
        const { gamification } = await setup();
        await gamification.createProfileIfMissing('u1', defaultsProfile());
        const res = await gamification.applyEconomicEvent('u1', gainEvent('k1', 5, 0));
        expect(res.status).toBe('applied');
        if (res.status !== 'applied') return;
        res.state.profile.xpTotal = 12345;
        res.state.ownedItemIds.push('streak_freeze');
        res.state.trail.completedLessonIds.push('hack');
        expect((await gamification.getProfile('u1'))?.xpTotal).toBe(5);
        expect(await gamification.listOwnedItems('u1')).toEqual([]);
      });

      it('concorrência: 20 eventos com chaves distintas somam exatamente +200 XP', async () => {
        const { gamification } = await setup();
        await gamification.createProfileIfMissing('u1', defaultsProfile());
        const results = await Promise.all(
          Array.from({ length: 20 }, (_, i) =>
            gamification.applyEconomicEvent('u1', gainEvent(`k${i}`, 10, 0))
          )
        );
        expect(results.every((r) => r.status === 'applied')).toBe(true);
        expect((await gamification.getProfile('u1'))?.xpTotal).toBe(200);
      });

      it('concorrência: 10 chamadas com a MESMA chave aplicam uma só vez', async () => {
        const { gamification } = await setup();
        await gamification.createProfileIfMissing('u1', defaultsProfile());
        const results = await Promise.all(
          Array.from({ length: 10 }, () =>
            gamification.applyEconomicEvent('u1', gainEvent('same', 10, 2))
          )
        );
        expect(results.filter((r) => r.status === 'applied')).toHaveLength(1);
        expect(results.filter((r) => r.status === 'duplicate')).toHaveLength(9);
        const profile = await gamification.getProfile('u1');
        expect(profile?.xpTotal).toBe(10);
        expect(profile?.gems).toBe(2);
      });
    });

    describe('trilha', () => {
      it('getSnapshot de usuário novo é vazio com version 1', async () => {
        const { trail } = await setup();
        const snap = await trail.getSnapshot('u1');
        expect(snap.version).toBe(1);
        expect(snap.completedLessonIds).toEqual([]);
        expect(snap.skippedUnitIds).toEqual([]);
        expect(snap.lessonBestAccuracy).toEqual({});
      });

      it('mergeSnapshot une listas e mantém o máximo de precisão', async () => {
        const { trail } = await setup();
        await trail.mergeSnapshot('u1', {
          version: 1,
          completedLessonIds: ['l1', 'l2'],
          skippedUnitIds: ['u_a'],
          lessonBestAccuracy: { l1: 80, l2: 100 },
        });
        const merged = await trail.mergeSnapshot('u1', {
          version: 1,
          completedLessonIds: ['l2', 'l3'],
          skippedUnitIds: ['u_b'],
          lessonBestAccuracy: { l1: 95, l2: 60, l3: 70 },
        });
        expect(sorted(merged.completedLessonIds)).toEqual(['l1', 'l2', 'l3']);
        expect(sorted(merged.skippedUnitIds)).toEqual(['u_a', 'u_b']);
        expect(merged.lessonBestAccuracy).toEqual({ l1: 95, l2: 100, l3: 70 });
        const stored = await trail.getSnapshot('u1');
        expect(sorted(stored.completedLessonIds)).toEqual(['l1', 'l2', 'l3']);
        expect(stored.lessonBestAccuracy).toEqual({ l1: 95, l2: 100, l3: 70 });
      });

      it('mergeSnapshot é idempotente e ignora duplicatas na entrada', async () => {
        const { trail } = await setup();
        const snap: TrailProgressSnapshot = {
          version: 1,
          completedLessonIds: ['l1', 'l1'],
          skippedUnitIds: ['u1'],
          lessonBestAccuracy: { l1: 90 },
        };
        const a = await trail.mergeSnapshot('u1', snap);
        const b = await trail.mergeSnapshot('u1', snap);
        expect(sorted(b.completedLessonIds)).toEqual(['l1']);
        expect(sorted(b.skippedUnitIds)).toEqual(['u1']);
        expect(b.lessonBestAccuracy).toEqual({ l1: 90 });
        expect(sorted(a.completedLessonIds)).toEqual(sorted(b.completedLessonIds));
      });

      it('mergeSnapshot com precisão menor não reduz e sem lastPlayedLessonId mantém o atual', async () => {
        const { trail } = await setup();
        await trail.mergeSnapshot('u1', {
          ...emptyTrail(),
          completedLessonIds: ['l1'],
          lessonBestAccuracy: { l1: 90 },
          lastPlayedLessonId: 'l1',
        });
        const merged = await trail.mergeSnapshot('u1', {
          ...emptyTrail(),
          lessonBestAccuracy: { l1: 40 },
        });
        expect(merged.lessonBestAccuracy).toEqual({ l1: 90 });
        expect(merged.lastPlayedLessonId).toBe('l1');
      });

      it('mergeSnapshot com lastPlayedLessonId novo sobrescreve', async () => {
        const { trail } = await setup();
        await trail.mergeSnapshot('u1', { ...emptyTrail(), lastPlayedLessonId: 'l1' });
        const merged = await trail.mergeSnapshot('u1', {
          ...emptyTrail(),
          lastPlayedLessonId: 'l2',
        });
        expect(merged.lastPlayedLessonId).toBe('l2');
        expect((await trail.getSnapshot('u1')).lastPlayedLessonId).toBe('l2');
      });

      it('getSnapshot devolve completedLessonIds e skippedUnitIds ORDENADOS por id', async () => {
        const { trail } = await setup();
        await trail.mergeSnapshot('u1', {
          ...emptyTrail(),
          completedLessonIds: ['l3', 'l1', 'l2'],
          skippedUnitIds: ['u_c', 'u_a', 'u_b'],
        });
        await trail.mergeSnapshot('u1', {
          ...emptyTrail(),
          completedLessonIds: ['l0'],
          skippedUnitIds: ['u_0'],
        });
        const snap = await trail.getSnapshot('u1');
        expect(snap.completedLessonIds).toEqual(['l0', 'l1', 'l2', 'l3']);
        expect(snap.skippedUnitIds).toEqual(['u_0', 'u_a', 'u_b', 'u_c']);
      });

      it('mergeSnapshot é isolado por usuário', async () => {
        const { trail } = await setup();
        await trail.mergeSnapshot('u1', { ...emptyTrail(), completedLessonIds: ['l1'] });
        expect((await trail.getSnapshot('u2')).completedLessonIds).toEqual([]);
      });
    });

    describe('liga', () => {
      it('findOrCreateOpenCohort reaproveita a coorte aberta da mesma semana e tier', async () => {
        const { league } = await setup();
        const a = await league.findOrCreateOpenCohort(WEEK, 'peao', 'u1', NOW_MS);
        const b = await league.findOrCreateOpenCohort(WEEK, 'peao', 'u2', NOW_MS);
        expect(b.cohortId).toBe(a.cohortId);
        expect(a).toMatchObject({ weekKey: WEEK, tier: 'peao' });
        const c = await league.findOrCreateOpenCohort(WEEK, 'cavalo', 'u3', NOW_MS);
        expect(c.cohortId).not.toBe(a.cohortId);
        expect(c.tier).toBe('cavalo');
        const d = await league.findOrCreateOpenCohort(OTHER_WEEK, 'peao', 'u4', NOW_MS);
        expect(d.cohortId).not.toBe(a.cohortId);
        expect(d.weekKey).toBe(OTHER_WEEK);
      });

      it('devolve a mesma coorte se o usuário já é membro na semana (idempotente)', async () => {
        const { league } = await setup();
        const a = await league.findOrCreateOpenCohort(WEEK, 'peao', 'u1', NOW_MS);
        const again = await league.findOrCreateOpenCohort(WEEK, 'peao', 'u1', NOW_MS);
        expect(again).toEqual(a);
        // Já membro na semana: mesmo pedindo outro tier, devolve a coorte existente.
        const otherTier = await league.findOrCreateOpenCohort(WEEK, 'cavalo', 'u1', NOW_MS);
        expect(otherTier.cohortId).toBe(a.cohortId);
        expect(
          (await league.listCohortEntries(a.cohortId)).filter((e) => e.userId === 'u1')
        ).toHaveLength(1);
      });

      it('cria nova coorte ao atingir o teto: 31 usuários resultam em 2 coortes, nenhuma > 30', async () => {
        const { league } = await setup();
        const ids = new Set<string>();
        for (let i = 0; i < COHORT_MAX_SIZE + 1; i += 1) {
          ids.add(
            (await league.findOrCreateOpenCohort(WEEK, 'peao', `user-${i}`, NOW_MS)).cohortId
          );
        }
        expect(ids.size).toBe(2);
        const sizes = await Promise.all(
          [...ids].map(async (id) => (await league.listCohortEntries(id)).length)
        );
        expect(sizes.every((s) => s <= COHORT_MAX_SIZE)).toBe(true);
        expect(sizes.reduce((a, b) => a + b, 0)).toBe(COHORT_MAX_SIZE + 1);
      });

      it('concorrência: 35 usuários em Promise.all nunca geram coorte > 30', async () => {
        const { league } = await setup();
        const cohorts = await Promise.all(
          Array.from({ length: 35 }, (_, i) =>
            league.findOrCreateOpenCohort(WEEK, 'peao', `user-${i}`, NOW_MS)
          )
        );
        const ids = [...new Set(cohorts.map((c) => c.cohortId))];
        const sizes = await Promise.all(
          ids.map(async (id) => (await league.listCohortEntries(id)).length)
        );
        expect(Math.max(...sizes)).toBeLessThanOrEqual(COHORT_MAX_SIZE);
        expect(sizes.reduce((a, b) => a + b, 0)).toBe(35);
        expect(ids.length).toBeGreaterThanOrEqual(2);
      });

      it('concorrência: o mesmo usuário alocado 10 vezes entra uma só vez', async () => {
        const { league } = await setup();
        const cohorts = await Promise.all(
          Array.from({ length: 10 }, () =>
            league.findOrCreateOpenCohort(WEEK, 'peao', 'u1', NOW_MS)
          )
        );
        expect(new Set(cohorts.map((c) => c.cohortId)).size).toBe(1);
        expect(await league.listCohortEntries(cohorts[0]!.cohortId)).toHaveLength(1);
      });

      it('addWeeklyXp soma, registra updatedAtMs e é idempotente por (userId, chave)', async () => {
        const { league } = await setup();
        const cohort = await league.findOrCreateOpenCohort(WEEK, 'peao', 'u1', NOW_MS);
        await league.findOrCreateOpenCohort(WEEK, 'peao', 'u2', NOW_MS);

        await league.addWeeklyXp(cohort.cohortId, 'u1', 35, NOW_MS, 'k1');
        await league.addWeeklyXp(cohort.cohortId, 'u1', 35, NOW_MS + 5_000, 'k1');
        await league.addWeeklyXp(cohort.cohortId, 'u1', 10, NOW_MS + 9_000, 'k2');
        // Mesma chave de outro usuário não colide.
        await league.addWeeklyXp(cohort.cohortId, 'u2', 7, NOW_MS + 1_000, 'k1');

        const entries = await league.listCohortEntries(cohort.cohortId);
        const u1 = entries.find((e) => e.userId === 'u1');
        const u2 = entries.find((e) => e.userId === 'u2');
        expect(u1?.weeklyXp).toBe(45);
        expect(u1?.updatedAtMs).toBe(NOW_MS + 9_000);
        expect(u2?.weeklyXp).toBe(7);
        expect(u2?.updatedAtMs).toBe(NOW_MS + 1_000);
        expect(typeof u1?.displayName).toBe('string');
      });

      it('addWeeklyXp concorrente com a mesma chave soma uma só vez; chaves distintas somam todas', async () => {
        const { league } = await setup();
        const cohort = await league.findOrCreateOpenCohort(WEEK, 'peao', 'u1', NOW_MS);
        await Promise.all(
          Array.from({ length: 10 }, () =>
            league.addWeeklyXp(cohort.cohortId, 'u1', 10, NOW_MS, 'same')
          )
        );
        await Promise.all(
          Array.from({ length: 5 }, (_, i) =>
            league.addWeeklyXp(cohort.cohortId, 'u1', 1, NOW_MS, `d${i}`)
          )
        );
        const [entry] = await league.listCohortEntries(cohort.cohortId);
        expect(entry?.weeklyXp).toBe(15);
      });

      it('addWeeklyXp rejeita usuário que não é membro da coorte', async () => {
        const { league } = await setup();
        const cohort = await league.findOrCreateOpenCohort(WEEK, 'peao', 'u1', NOW_MS);
        await expect(
          league.addWeeklyXp(cohort.cohortId, 'intruso', 10, NOW_MS, 'k')
        ).rejects.toThrow();
        expect((await league.listCohortEntries(cohort.cohortId)).map((e) => e.userId)).toEqual([
          'u1',
        ]);
      });

      it('concorrência: o mesmo usuário em tiers diferentes (peao e cavalo) cai em uma só coorte', async () => {
        const { league } = await setup();
        const [a, b] = await Promise.all([
          league.findOrCreateOpenCohort(WEEK, 'peao', 'u1', NOW_MS),
          league.findOrCreateOpenCohort(WEEK, 'cavalo', 'u1', NOW_MS),
        ]);
        expect(a.cohortId).toBe(b.cohortId);
        expect(await league.listCohortEntries(a.cohortId)).toHaveLength(1);
        expect((await league.findUserCohort(WEEK, 'u1'))?.cohortId).toBe(a.cohortId);
      });

      it('membro novo tem updatedAtMs igual ao nowMs informado', async () => {
        const { league } = await setup();
        const cohort = await league.findOrCreateOpenCohort(WEEK, 'peao', 'u1', NOW_MS + 777);
        const [entry] = await league.listCohortEntries(cohort.cohortId);
        expect(entry?.updatedAtMs).toBe(NOW_MS + 777);
      });

      it('addWeeklyXp rejeita idempotencyKey vazia e delta inválido sem alterar o XP', async () => {
        const { league } = await setup();
        const cohort = await league.findOrCreateOpenCohort(WEEK, 'peao', 'u1', NOW_MS);
        await expect(league.addWeeklyXp(cohort.cohortId, 'u1', 10, NOW_MS, '')).rejects.toThrow();
        await expect(league.addWeeklyXp(cohort.cohortId, 'u1', -1, NOW_MS, 'k')).rejects.toThrow();
        await expect(league.addWeeklyXp(cohort.cohortId, 'u1', 1.5, NOW_MS, 'k')).rejects.toThrow();
        const [entry] = await league.listCohortEntries(cohort.cohortId);
        expect(entry?.weeklyXp).toBe(0);
        // 'k' não foi consumida pelas tentativas inválidas.
        await league.addWeeklyXp(cohort.cohortId, 'u1', 4, NOW_MS, 'k');
        expect((await league.listCohortEntries(cohort.cohortId))[0]?.weeklyXp).toBe(4);
      });

      it('membro novo começa com weeklyXp 0', async () => {
        const { league } = await setup();
        const cohort = await league.findOrCreateOpenCohort(WEEK, 'peao', 'u1', NOW_MS);
        const [entry] = await league.listCohortEntries(cohort.cohortId);
        expect(entry?.weeklyXp).toBe(0);
      });

      it('findUserCohort devolve a coorte da semana e null sem participação', async () => {
        const { league } = await setup();
        const cohort = await league.findOrCreateOpenCohort(WEEK, 'bispo', 'u1', NOW_MS);
        expect(await league.findUserCohort(WEEK, 'u1')).toEqual(cohort);
        expect(await league.findUserCohort(OTHER_WEEK, 'u1')).toBeNull();
        expect(await league.findUserCohort(WEEK, 'ninguem')).toBeNull();
      });

      it('listCohortEntries de coorte inexistente devolve lista vazia', async () => {
        const { league } = await setup();
        expect(await league.listCohortEntries('nao-existe')).toEqual([]);
      });
    });
  });
}
