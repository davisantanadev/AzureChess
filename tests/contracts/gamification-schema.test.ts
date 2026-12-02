import { describe, expect, it } from 'vitest';
import { LocalDateKeySchema } from '@/contracts';

describe('LocalDateKeySchema', () => {
  it('aceita datas civis reais, inclusive 29/02 de ano bissexto', () => {
    expect(LocalDateKeySchema.safeParse('2026-12-01').success).toBe(true);
    expect(LocalDateKeySchema.safeParse('2028-02-29').success).toBe(true);
  });

  it.each(['2026-13-45', '2026-02-30', '2026-00-10', '2026-04-31', '2027-02-29', '2026-1-01'])(
    'rejeita %s',
    (value) => {
      expect(LocalDateKeySchema.safeParse(value).success).toBe(false);
    }
  );
});
