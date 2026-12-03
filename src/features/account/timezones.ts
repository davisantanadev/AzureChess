/** Fusos oferecidos no seletor (Brasil + Lisboa + UTC); o detectado entra se não estiver aqui. */
export const TIMEZONE_OPTIONS: readonly { id: string; label: string }[] = [
  { id: 'America/Sao_Paulo', label: 'São Paulo, Brasília e Sul/Sudeste' },
  { id: 'America/Manaus', label: 'Manaus e Amazonas' },
  { id: 'America/Belem', label: 'Belém e Pará' },
  { id: 'America/Fortaleza', label: 'Fortaleza e Nordeste' },
  { id: 'America/Recife', label: 'Recife e Pernambuco' },
  { id: 'America/Noronha', label: 'Fernando de Noronha' },
  { id: 'America/Rio_Branco', label: 'Rio Branco e Acre' },
  { id: 'America/Cuiaba', label: 'Cuiabá e Mato Grosso' },
  { id: 'Europe/Lisbon', label: 'Lisboa' },
  { id: 'UTC', label: 'UTC (tempo universal)' },
];

/** Lista final: as fixas + o fuso detectado e o atual do perfil, se forem diferentes. */
export function buildTimezoneOptions(
  detected: string | null,
  current: string | null
): { id: string; label: string }[] {
  const options = [...TIMEZONE_OPTIONS];
  for (const [id, label] of [
    [detected, 'detectado neste aparelho'],
    [current, 'fuso atual'],
  ] as const) {
    if (id && !options.some((o) => o.id === id)) options.push({ id, label: `${id} (${label})` });
  }
  return options.map((o) => {
    if (!TIMEZONE_OPTIONS.includes(o)) return o;
    const suffix = o.id === detected ? ' (Detectado neste aparelho)' : '';
    return { id: o.id, label: `${o.label} — ${o.id}${suffix}` };
  });
}

export const TIMEZONE_LOCKED_MESSAGE =
  'Não é possível trocar o fuso agora sem afetar sua ofensiva. Tente amanhã, antes da primeira lição.';
