import { sql } from 'drizzle-orm';
import { leagueCohorts } from '@/adapters/db-drizzle-postgres/schema';
import { describe, expect, it } from 'vitest';
import type { GamificationProfile } from '@/contracts';
import { createDrizzleRepositories, type Db } from '@/adapters/db-drizzle-postgres';
import { isUniqueViolation } from '@/adapters/db-drizzle-postgres/drizzle-league-repository';

const NOW = 1_800_000_000_000;

function profile(over: Partial<GamificationProfile> = {}): GamificationProfile {
  return {
    xpTotal: 0,
    gems: 0,
    hearts: 5,
    heartsUpdatedAtMs: NOW,
    isPremium: false,
    streakCount: 0,
    streakLastActivityDate: null,
    streakTimezone: 'America/Sao_Paulo',
    streakFreezes: 0,
    equippedBoardTheme: 'azure_slate',
    leagueTier: 'peao',
    leagueWeekKey: null,
    ...over,
  };
}

async function insertProfileRaw(db: Db, userId: string, over: Record<string, unknown> = {}) {
  const cols: Record<string, unknown> = {
    user_id: userId,
    hearts_updated_at_ms: NOW,
    ...over,
  };
  const names = Object.keys(cols);
  await db.execute(
    sql`insert into user_gamification_profiles (${sql.raw(names.map((n) => `"${n}"`).join(', '))})
        values (${sql.join(
          names.map((n) => sql`${cols[n]}`),
          sql`, `
        )})`
  );
}

/** Falha esperada de constraint (drizzle embrulha o erro do driver; a mensagem inclui a query). */
async function expectRejects(promise: Promise<unknown>, constraint: string) {
  let message = '';
  try {
    await promise;
  } catch (error) {
    let current: unknown = error;
    while (current) {
      message += ` ${(current as Error).message ?? ''} ${(current as { constraint?: string }).constraint ?? ''}`;
      current = (current as { cause?: unknown }).cause;
    }
  }
  expect(message, `esperava violação de ${constraint}`).toContain(constraint);
}

/** Testes de schema (constraints) e de comportamento sob chamadas concorrentes. */
export function runSchemaAndConcurrencyTests(
  label: string,
  makeDb: () => Promise<{ db: Db; cleanup: () => Promise<void> }>
) {
  describe(`schema e concorrência: ${label}`, () => {
    it('constraints do perfil rejeitam valores inválidos', async () => {
      const { db, cleanup } = await makeDb();
      try {
        await insertProfileRaw(db, 'ok'); // defaults válidos
        await expectRejects(insertProfileRaw(db, 'a', { hearts: 6 }), 'ugp_hearts_range');
        await expectRejects(insertProfileRaw(db, 'b', { hearts: -1 }), 'ugp_hearts_range');
        await expectRejects(insertProfileRaw(db, 'c', { gems: -1 }), 'ugp_gems_nonneg');
        await expectRejects(insertProfileRaw(db, 'd', { xp_total: -5 }), 'ugp_xp_total_nonneg');
        await expectRejects(
          insertProfileRaw(db, 'e', { streak_freezes: 3 }),
          'ugp_streak_freezes_range'
        );
        await expectRejects(
          insertProfileRaw(db, 'f', { league_tier: 'rei' }),
          'ugp_league_tier_valid'
        );
        await expectRejects(
          insertProfileRaw(db, 'g', { equipped_board_theme: 'neon' }),
          'ugp_board_theme_valid'
        );
        await expectRejects(
          insertProfileRaw(db, 'h', { league_week_key: '2026-49' }),
          'ugp_league_week_key_format'
        );
        await expectRejects(insertProfileRaw(db, 'ok'), 'user_gamification_profiles_pkey');
      } finally {
        await cleanup();
      }
    });

    it('constraints de trilha, inventário e liga rejeitam valores inválidos', async () => {
      const { db, cleanup } = await makeDb();
      try {
        await expectRejects(
          db.execute(
            sql`insert into user_trail_progress (user_id, lesson_id, best_accuracy) values ('u','l',101)`
          ),
          'utp_best_accuracy_range'
        );
        await expectRejects(
          db.execute(sql`insert into user_trail_progress (user_id, lesson_id) values ('u','l')`),
          'utp_has_signal'
        );
        await expectRejects(
          db.execute(sql`insert into user_inventory_items (user_id, item_id) values ('u','ouro')`),
          'uii_item_valid'
        );
        await expectRejects(
          db.execute(sql`insert into league_cohorts (week_key, tier) values ('2026-W49','rei')`),
          'lc_tier_valid'
        );
        await expectRejects(
          db.execute(sql`insert into league_cohorts (week_key, tier) values ('semana','peao')`),
          'lc_week_key_format'
        );
        // membership com week_key incoerente com a coorte viola a FK composta
        const [cohort] = await db
          .insert(leagueCohorts)
          .values({ weekKey: '2026-W49', tier: 'peao' })
          .returning({ id: leagueCohorts.id });
        const cohortId = cohort!.id;
        await expectRejects(
          db.execute(
            sql`insert into league_memberships (cohort_id, user_id, week_key) values (${cohortId}, 'u', '2026-W50')`
          ),
          'league_memberships_cohort_week_fk'
        );
      } finally {
        await cleanup();
      }
    });

    it('ledger: PK composta permite a mesma chave em usuários diferentes e barra duplicata', async () => {
      const { db, cleanup } = await makeDb();
      try {
        const repos = createDrizzleRepositories(db);
        await repos.gamification.createProfileIfMissing('u1', profile());
        await repos.gamification.createProfileIfMissing('u2', profile());
        const event = (xp: number) => ({
          idempotencyKey: 'mesma-chave',
          eventType: 'lesson_completed',
          payloadHash: `h${xp}`,
          mutate: (p: GamificationProfile) => ({
            profile: { ...p, xpTotal: p.xpTotal + xp },
            result: { xp },
          }),
        });
        const r1 = await repos.gamification.applyEconomicEvent('u1', event(10));
        const r2 = await repos.gamification.applyEconomicEvent('u2', event(30));
        expect(r1.status).toBe('applied');
        expect(r2.status).toBe('applied');
        expect(r2.status === 'applied' && r2.result).toEqual({ xp: 30 });
        // duplicata no mesmo usuário
        await expectRejects(
          db.execute(
            sql`insert into gamification_events (user_id, idempotency_key, event_type, payload_hash)
                values ('u1','mesma-chave','x','y')`
          ),
          'gamification_events_user_id_idempotency_key_pk'
        );
      } finally {
        await cleanup();
      }
    });

    it('concorrência: mesma chave aplicada uma única vez', async () => {
      const { db, cleanup } = await makeDb();
      try {
        const { gamification } = createDrizzleRepositories(db);
        await gamification.createProfileIfMissing('u1', profile());
        const run = () =>
          gamification.applyEconomicEvent('u1', {
            idempotencyKey: 'k',
            eventType: 't',
            payloadHash: 'h',
            mutate: (p) => ({ profile: { ...p, gems: p.gems + 10 } }),
          });
        const results = await Promise.all(Array.from({ length: 8 }, run));
        expect(results.filter((r) => r.status === 'applied')).toHaveLength(1);
        expect(results.filter((r) => r.status === 'duplicate')).toHaveLength(7);
        expect((await gamification.getProfile('u1'))?.gems).toBe(10);
      } finally {
        await cleanup();
      }
    });

    it('concorrência: coorte nunca passa de 30 e cada usuário entra uma vez', async () => {
      const { db, cleanup } = await makeDb();
      try {
        const { league } = createDrizzleRepositories(db);
        const users = Array.from({ length: 65 }, (_, i) => `user-${i}`);
        const cohorts = await Promise.all(
          users.map((u) => league.findOrCreateOpenCohort('2026-W49', 'peao', u, NOW))
        );
        const bySize = new Map<string, number>();
        for (const c of cohorts) bySize.set(c.cohortId, (bySize.get(c.cohortId) ?? 0) + 1);
        expect(Math.max(...bySize.values())).toBeLessThanOrEqual(30);
        expect(bySize.size).toBe(3);
        for (const id of bySize.keys()) {
          expect((await league.listCohortEntries(id)).length).toBeLessThanOrEqual(30);
        }
        // mesmo usuário chamando de novo (e concorrentemente) cai sempre na mesma coorte
        const again = await Promise.all(
          Array.from({ length: 5 }, () =>
            league.findOrCreateOpenCohort('2026-W49', 'peao', 'user-0', NOW)
          )
        );
        expect(new Set(again.map((c) => c.cohortId))).toEqual(new Set([cohorts[0]!.cohortId]));
      } finally {
        await cleanup();
      }
    });

    it('isUniqueViolation reconhece 23505 do postgres-js, do PGlite e embrulhado (caminho de retry)', () => {
      // Formato do postgres-js: PostgresError com `code` e `constraint_name`.
      const pgJs = Object.assign(new Error('duplicate key'), {
        code: '23505',
        constraint_name: 'league_memberships_user_week_uq',
      });
      // Formato do PGlite: DatabaseError com `code`.
      const pglite = Object.assign(new Error('duplicate key'), { code: '23505' });
      // drizzle 0.45 embrulha o erro do driver em `cause`.
      const wrapped = Object.assign(new Error('Failed query'), { cause: pgJs });
      expect(isUniqueViolation(pgJs)).toBe(true);
      expect(isUniqueViolation(pglite)).toBe(true);
      expect(isUniqueViolation(wrapped)).toBe(true);
      expect(isUniqueViolation(Object.assign(new Error('x'), { code: '23503' }))).toBe(false);
      expect(isUniqueViolation(new Error('x'))).toBe(false);
      expect(isUniqueViolation(undefined)).toBe(false);
    });

    it('applyEconomicEvent grava apenas lições alteradas (linha antiga não é regravada)', async () => {
      const { db, cleanup } = await makeDb();
      try {
        const { gamification } = createDrizzleRepositories(db);
        await gamification.createProfileIfMissing('u1', profile());
        const snap = (ids: string[], acc: Record<string, number>) => ({
          version: 1 as const,
          completedLessonIds: ids,
          skippedUnitIds: [],
          lessonBestAccuracy: acc,
        });
        const apply = (key: string, trail: ReturnType<typeof snap>) =>
          gamification.applyEconomicEvent('u1', {
            idempotencyKey: key,
            eventType: 'lesson_completed',
            payloadHash: key,
            mutate: (p) => ({ profile: p, trail }),
          });
        await apply('k1', snap(['l1'], { l1: 80 }));
        const xminOf = async (lesson: string) => {
          const r = await db.execute(
            sql`select xmin::text as x from user_trail_progress where user_id = 'u1' and lesson_id = ${lesson}`
          );
          const rows = (Array.isArray(r) ? r : (r as { rows: unknown[] }).rows) as { x: string }[];
          return rows[0]!.x;
        };
        const l1Before = await xminOf('l1');
        // l1 igual (não mudou); l2 nova.
        await apply('k2', snap(['l1', 'l2'], { l1: 80, l2: 90 }));
        expect(await xminOf('l1')).toBe(l1Before);
        expect(await xminOf('l2')).not.toBe(l1Before);
        // melhora de precisão em l1 regrava só l1.
        await apply('k3', snap(['l1', 'l2'], { l1: 95, l2: 90 }));
        expect(await xminOf('l1')).not.toBe(l1Before);
        const final = await gamification.applyEconomicEvent('u1', {
          idempotencyKey: 'k3',
          eventType: 'lesson_completed',
          payloadHash: 'k3',
          mutate: (p) => ({ profile: p }),
        });
        expect(final.state.trail.completedLessonIds).toEqual(['l1', 'l2']);
        expect(final.state.trail.lessonBestAccuracy).toEqual({ l1: 95, l2: 90 });
      } finally {
        await cleanup();
      }
    });
  });
}
