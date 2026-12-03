const KNOWN_ERRORS: Record<string, string> = {
  INSUFFICIENT_GEMS: 'Você não tem gemas suficientes para essa compra.',
  ALREADY_OWNED: 'Você já possui esse item.',
  STOCK_FULL: 'Seu estoque de Proteções de Ofensiva já está cheio.',
  HEARTS_FULL: 'Seus corações já estão cheios.',
  PREMIUM_UNLIMITED: 'Premium já tem corações ilimitados.',
  UNKNOWN_ITEM: 'Esse item não existe na loja.',
  NOT_OWNED: 'Você ainda não possui esse tema.',
};

export const GENERIC_SHOP_ERROR = 'Não foi possível concluir agora. Tente novamente em instantes.';

/** Mensagem em pt-BR para o código de recusa (422) do servidor. Sem vazar detalhes técnicos. */
export function describeShopError(code: string | undefined, message?: string): string {
  if (code && KNOWN_ERRORS[code]) return KNOWN_ERRORS[code];
  return message?.trim() ? message : GENERIC_SHOP_ERROR;
}
