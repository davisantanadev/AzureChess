import { describe, expect, it } from 'vitest';
import {
  completeLesson,
  getProfileView,
  normalizeIanaTimeZone,
  updateTimezone,
} from '@/core/gamification/use-cases';
import { ids, makeWorld, T0, type TestWorld } from './support';

const HOUR = 3_600_000;

async function seedStreak(
  world: TestWorld,
  state: { timezone: string; last: string | null; count: number; freezes?: number }
): Promise<void> {
  await world.deps.gamification.createProfileIfMissing('u1', {
    xpTotal: 0,
    gems: 0,
    hearts: 5,
    heartsUpdatedAtMs: world.clock.now,
    isPremium: false,
    streakCount: 0,
    streakLastActivityDate: null,
    streakTimezone: 'America/Sao_Paulo',
    streakFreezes: 0,
    equippedBoardTheme: 'azure_slate',
    leagueTier: 'peao',
    leagueWeekKey: null,
  });
  await world.repos.gamification.applyEconomicEvent('u1', {
    idempotencyKey: `seed-streak-${Math.round(world.clock.now)}`,
    eventType: 'test_seed',
    payloadHash: 'seed',
    mutate: (p) => ({
      profile: {
        ...p,
        streakTimezone: state.timezone,
        streakLastActivityDate: state.last,
        streakCount: state.count,
        streakFreezes: state.freezes ?? 0,
      },
    }),
  });
}

describe('normalizeIanaTimeZone', () => {
  it('aceita nomes IANA e devolve a forma canônica', () => {
    expect(normalizeIanaTimeZone('America/Sao_Paulo')).toBe('America/Sao_Paulo');
    expect(normalizeIanaTimeZone('UTC')).toBe('UTC');
    expect(normalizeIanaTimeZone('Europe/Lisbon')).toBe('Europe/Lisbon');
  });

  it.each(['', '   ', 'Marte/Olympus', '+03:00', '-0300', 'GMT-3 ', 'America/Sao_Paulo; drop'])(
    'recusa %j',
    (value) => {
      expect(normalizeIanaTimeZone(value)).toBeNull();
    }
  );
});

describe('updateTimezone (RN05 + anti-abuso)', () => {
  it('sem atividade registrada: troca o fuso do perfil', async () => {
    const world = makeWorld();
    const res = await updateTimezone(world.deps, {
      userId: 'u1',
      timezone: 'America/Manaus',
      ...ids('tz'),
    });
    expect(res).toEqual({
      status: 'ok',
      replayed: false,
      data: { timezone: 'America/Manaus' },
    });
    const view = await getProfileView(world.deps, { userId: 'u1' });
    expect(view.streak.timezone).toBe('America/Manaus');
  });

  it('fuso inválido: rejeita com INVALID_TIMEZONE e não grava nada', async () => {
    const world = makeWorld();
    const res = await updateTimezone(world.deps, {
      userId: 'u1',
      timezone: 'Marte/Olympus',
      ...ids('tz'),
    });
    expect(res).toMatchObject({ status: 'rejected', code: 'INVALID_TIMEZONE' });
    const view = await getProfileView(world.deps, { userId: 'u1' });
    expect(view.streak.timezone).toBe('America/Sao_Paulo');
  });

  it('mesmo fuso: ok sem mudança', async () => {
    const world = makeWorld();
    await seedStreak(world, { timezone: 'America/Sao_Paulo', last: '2026-12-02', count: 4 });
    const res = await updateTimezone(world.deps, {
      userId: 'u1',
      timezone: 'America/Sao_Paulo',
      ...ids('tz'),
    });
    expect(res.status).toBe('ok');
    const profile = await world.repos.gamification.getProfile('u1');
    expect(profile?.streakLastActivityDate).toBe('2026-12-02');
    expect(profile?.streakCount).toBe(4);
  });

  it('já jogou hoje no fuso antigo: TIMEZONE_LOCKED_TODAY e nada muda', async () => {
    const world = makeWorld();
    await completeLesson(world.deps, {
      userId: 'u1',
      lessonId: 'lesson_01',
      mode: 'lesson',
      accuracyPercent: 100,
      ...ids('l'),
    });
    const res = await updateTimezone(world.deps, {
      userId: 'u1',
      timezone: 'Europe/Lisbon',
      ...ids('tz'),
    });
    expect(res).toMatchObject({ status: 'rejected', code: 'TIMEZONE_LOCKED_TODAY' });
    const profile = await world.repos.gamification.getProfile('u1');
    expect(profile?.streakTimezone).toBe('America/Sao_Paulo');
  });

  it('ataque: jogar às 23h30 e pular para um fuso onde já é amanhã NÃO rende dia extra', async () => {
    // 2026-12-03T02:30Z = 2026-12-02 23:30 em São Paulo = 2026-12-03 16:30 em Kiritimati (+14).
    const world = makeWorld(Date.UTC(2026, 11, 3, 2, 30));
    const first = await completeLesson(world.deps, {
      userId: 'u1',
      lessonId: 'lesson_01',
      mode: 'lesson',
      accuracyPercent: 100,
      ...ids('l'),
    });
    expect(first.status === 'ok' && first.data.streak.count).toBe(1);

    const change = await updateTimezone(world.deps, {
      userId: 'u1',
      timezone: 'Pacific/Kiritimati',
      ...ids('tz'),
    });
    expect(change).toMatchObject({ status: 'rejected', code: 'TIMEZONE_LOCKED_TODAY' });

    world.clock.now += 5 * 60_000;
    const second = await completeLesson(world.deps, {
      userId: 'u1',
      lessonId: 'lesson_02',
      mode: 'lesson',
      accuracyPercent: 100,
      ...ids('l'),
    });
    expect(second.status === 'ok' && second.data.streak.count).toBe(1);
    const profile = await world.repos.gamification.getProfile('u1');
    expect(profile?.streakCount).toBe(1);
  });

  it('última atividade é "hoje" no fuso NOVO (mas não no antigo): TIMEZONE_LOCKED_TODAY', async () => {
    // 2026-12-03T11:00Z: Kiritimati 2026-12-04 01:00; Honolulu 2026-12-03 01:00.
    const world = makeWorld(Date.UTC(2026, 11, 3, 11, 0));
    await seedStreak(world, { timezone: 'Pacific/Kiritimati', last: '2026-12-03', count: 7 });
    const res = await updateTimezone(world.deps, {
      userId: 'u1',
      timezone: 'Pacific/Honolulu',
      ...ids('tz'),
    });
    expect(res).toMatchObject({ status: 'rejected', code: 'TIMEZONE_LOCKED_TODAY' });
  });

  it('voltar no calendário não "resgata" ofensiva já quebrada (data rebaseada)', async () => {
    // 2026-12-04T11:00Z: Kiritimati 2026-12-05 01:00 (2 dias sem jogar, sem freeze => quebrada);
    // Honolulu 2026-12-04 01:00 (só 1 dia, ofensiva "viva" se a data não fosse rebaseada).
    const world = makeWorld(Date.UTC(2026, 11, 4, 11, 0));
    await seedStreak(world, { timezone: 'Pacific/Kiritimati', last: '2026-12-03', count: 9 });
    const before = await getProfileView(world.deps, { userId: 'u1' });
    expect(before.streak.count).toBe(0);

    const res = await updateTimezone(world.deps, {
      userId: 'u1',
      timezone: 'Pacific/Honolulu',
      ...ids('tz'),
    });
    expect(res.status).toBe('ok');
    const after = await getProfileView(world.deps, { userId: 'u1' });
    expect(after.streak.timezone).toBe('Pacific/Honolulu');
    expect(after.streak.count).toBe(0);
    const profile = await world.repos.gamification.getProfile('u1');
    expect(profile?.streakLastActivityDate).toBe('2026-12-02');
  });

  it('avançar no calendário não pune: a ofensiva em risco continua em risco', async () => {
    // 2026-12-03T01:00Z: São Paulo 2026-12-02 22:00; Lisboa 2026-12-03 01:00.
    const world = makeWorld(Date.UTC(2026, 11, 3, 1, 0));
    await seedStreak(world, { timezone: 'America/Sao_Paulo', last: '2026-12-01', count: 5 });
    const before = await getProfileView(world.deps, { userId: 'u1' });
    expect(before.streak).toMatchObject({ count: 5, atRisk: true });

    const res = await updateTimezone(world.deps, {
      userId: 'u1',
      timezone: 'Europe/Lisbon',
      ...ids('tz'),
    });
    expect(res.status).toBe('ok');
    const after = await getProfileView(world.deps, { userId: 'u1' });
    expect(after.streak).toMatchObject({ count: 5, atRisk: true, timezone: 'Europe/Lisbon' });

    // Jogar agora (já é dia 03 em Lisboa) estende exatamente +1, como teria sido em São Paulo.
    world.clock.now += HOUR;
    const played = await completeLesson(world.deps, {
      userId: 'u1',
      lessonId: 'lesson_01',
      mode: 'lesson',
      accuracyPercent: 100,
      ...ids('l'),
    });
    expect(played.status === 'ok' && played.data.streak.count).toBe(6);
  });

  it('idempotência: mesma chave/hash repete; mesma chave com outro hash é conflito', async () => {
    const world = makeWorld(T0);
    const first = await updateTimezone(world.deps, {
      userId: 'u1',
      timezone: 'UTC',
      idempotencyKey: 'c:tz-key-0001',
      payloadHash: 'h1',
    });
    expect(first).toMatchObject({ status: 'ok', replayed: false });
    const replay = await updateTimezone(world.deps, {
      userId: 'u1',
      timezone: 'UTC',
      idempotencyKey: 'c:tz-key-0001',
      payloadHash: 'h1',
    });
    expect(replay).toEqual({ status: 'ok', replayed: true, data: { timezone: 'UTC' } });
    const conflict = await updateTimezone(world.deps, {
      userId: 'u1',
      timezone: 'Europe/Lisbon',
      idempotencyKey: 'c:tz-key-0001',
      payloadHash: 'h2',
    });
    expect(conflict).toEqual({ status: 'conflict' });
  });
});

describe('updateTimezone: mensagem do bloqueio (M6)', () => {
  it('bloqueio vindo do fuso NOVO não diz "Você já registrou atividade hoje"', async () => {
    const world = makeWorld(Date.UTC(2026, 11, 3, 11, 0));
    await seedStreak(world, { timezone: 'Pacific/Kiritimati', last: '2026-12-03', count: 7 });
    const res = await updateTimezone(world.deps, {
      userId: 'u1',
      timezone: 'Pacific/Honolulu',
      ...ids('tz-msg-new'),
    });
    expect(res).toMatchObject({ status: 'rejected', code: 'TIMEZONE_LOCKED_TODAY' });
    const message = res.status === 'rejected' ? res.message : '';
    expect(message).not.toMatch(/já registrou atividade hoje/);
    expect(message).toMatch(/mudaria o dia da sua ofensiva/);
  });

  it('bloqueio vindo do fuso ANTIGO mantém a mensagem de atividade hoje', async () => {
    const world = makeWorld();
    await completeLesson(world.deps, {
      userId: 'u1',
      lessonId: 'lesson_01',
      mode: 'lesson',
      accuracyPercent: 100,
      ...ids('l-msg'),
    });
    const res = await updateTimezone(world.deps, {
      userId: 'u1',
      timezone: 'Europe/Lisbon',
      ...ids('tz-msg-old'),
    });
    const message = res.status === 'rejected' ? res.message : '';
    expect(message).toMatch(/já registrou atividade hoje/);
  });
});
