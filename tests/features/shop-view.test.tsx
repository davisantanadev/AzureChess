import * as React from 'react';
import { cleanup, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { SHOP_CATALOG } from '@/core';
import { ShopView, type ShopViewData, type ShopViewProps } from '@/features/shop';

function makeData(overrides: Partial<ShopViewData> = {}): ShopViewData {
  return {
    gems: 450,
    hearts: 3,
    maxHearts: 5,
    streakFreezes: 1,
    maxStreakFreezes: 2,
    isPremium: false,
    ownedItemIds: [],
    equippedBoardTheme: 'azure_slate',
    items: SHOP_CATALOG,
    ...overrides,
  };
}

function setup(data: Partial<ShopViewData> = {}, props: Partial<ShopViewProps> = {}) {
  const onPurchase = vi.fn<ShopViewProps['onPurchase']>().mockResolvedValue({ ok: true });
  const onEquip = vi.fn<ShopViewProps['onEquip']>().mockResolvedValue({ ok: true });
  const utils = render(
    <ShopView
      status="ready"
      data={makeData(data)}
      onPurchase={onPurchase}
      onEquip={onEquip}
      {...props}
    />
  );
  return { onPurchase, onEquip, user: userEvent.setup(), ...utils };
}

afterEach(cleanup);

describe('ShopView: estados', () => {
  it('mostra o saldo no topo e as duas seções', () => {
    setup();
    expect(screen.getByTestId('shop-balance')).toHaveTextContent('450 gemas');
    expect(screen.getByRole('heading', { name: 'Energia & Proteção' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Temas de Tabuleiro' })).toBeInTheDocument();
  });

  it('Proteção de Ofensiva mostra o contador N/2 e permite comprar', () => {
    setup({ streakFreezes: 1 });
    expect(screen.getByTestId('freeze-count')).toHaveTextContent('1/2');
    expect(screen.getByRole('button', { name: 'Comprar Proteção de Ofensiva' })).toBeEnabled();
  });

  it('Proteção de Ofensiva com estoque cheio troca o botão por texto e desabilita', () => {
    setup({ streakFreezes: 2 });
    expect(screen.getByTestId('freeze-count')).toHaveTextContent('2/2');
    expect(screen.getByRole('button', { name: 'Estoque cheio' })).toBeDisabled();
    expect(screen.queryByRole('button', { name: 'Comprar Proteção de Ofensiva' })).toBeNull();
  });

  it('Recarga de Corações: comprável, "Corações cheios" e "Premium"', () => {
    const first = setup({ hearts: 3 });
    expect(screen.getByRole('button', { name: 'Comprar Recarga de Corações' })).toBeEnabled();
    first.unmount();

    const full = setup({ hearts: 5 });
    expect(screen.getByRole('button', { name: 'Corações cheios' })).toBeDisabled();
    full.unmount();

    setup({ isPremium: true });
    expect(screen.getByRole('button', { name: 'Premium' })).toBeDisabled();
    expect(screen.getByTestId('hearts-count')).toHaveTextContent('Ilimitados');
  });

  it('lista Azure Slate (grátis, equipado) e os 3 temas pagos com prévia 4x4 e preço', () => {
    setup();
    const azure = screen.getByTestId('theme-card-azure_slate');
    expect(within(azure).getByText('Grátis')).toBeInTheDocument();
    expect(within(azure).getByRole('button', { name: 'Equipado' })).toBeDisabled();
    for (const [id, name, price] of [
      ['board_theme_emerald', 'Esmeralda Tática', '300'],
      ['board_theme_classic_wood', 'Madeira Clássica', '400'],
      ['board_theme_royal_night', 'Noite Real', '500'],
    ] as const) {
      const card = screen.getByTestId(`theme-card-${id}`);
      expect(within(card).getByRole('heading', { name })).toBeInTheDocument();
      expect(within(card).getByText(`${price} gemas`)).toBeInTheDocument();
      expect(within(card).getByRole('button', { name: `Comprar ${name}` })).toBeEnabled();
      const preview = within(card).getByTestId(`board-preview-${id}`);
      expect(preview).toHaveAttribute('data-board-theme', id);
      expect(preview).toHaveAttribute('aria-hidden', 'true');
      expect(preview.querySelectorAll('[data-square]')).toHaveLength(16);
      expect(preview.querySelectorAll('[data-square="light"]')).toHaveLength(8);
    }
  });

  it('tema possuído oferece Equipar; o equipado mostra Equipado (texto, não só cor)', () => {
    setup({ ownedItemIds: ['board_theme_emerald'], equippedBoardTheme: 'board_theme_emerald' });
    const emerald = screen.getByTestId('theme-card-board_theme_emerald');
    expect(emerald).toHaveAttribute('data-equipped', 'true');
    expect(within(emerald).getByRole('button', { name: 'Equipado' })).toBeDisabled();
    expect(within(emerald).getByText('Você possui')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Equipar Azure Slate' })).toBeEnabled();
  });

  it('carregando e indisponível', async () => {
    const onRetry = vi.fn();
    const user = userEvent.setup();
    const { rerender } = render(
      <ShopView status="loading" onPurchase={vi.fn()} onEquip={vi.fn()} onRetry={onRetry} />
    );
    expect(screen.getByRole('status')).toHaveTextContent('Carregando a loja');
    rerender(
      <ShopView status="unavailable" onPurchase={vi.fn()} onEquip={vi.fn()} onRetry={onRetry} />
    );
    expect(screen.getByRole('alert')).toHaveTextContent('Não foi possível abrir a loja');
    await user.click(screen.getByRole('button', { name: 'Tentar de novo' }));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it('botões de ação têm altura mínima de 44px (JuicyButton md)', () => {
    setup();
    expect(screen.getByRole('button', { name: 'Comprar Esmeralda Tática' }).className).toContain(
      'min-h-[44px]'
    );
  });
});

describe('ShopView: compra com confirmação', () => {
  it('abre <dialog> com preço e saldo depois; só chama onPurchase ao confirmar', async () => {
    const { user, onPurchase } = setup({ gems: 450 });
    await user.click(screen.getByRole('button', { name: 'Comprar Esmeralda Tática' }));

    const dialog = screen.getByRole('dialog', { name: 'Comprar Esmeralda Tática?' });
    expect(dialog.tagName).toBe('DIALOG');
    expect(within(dialog).getByText('Preço').nextElementSibling).toHaveTextContent('300 gemas');
    expect(within(dialog).getByText('Saldo depois').nextElementSibling).toHaveTextContent(
      '150 gemas'
    );
    expect(onPurchase).not.toHaveBeenCalled();
    expect(within(dialog).getByRole('button', { name: 'Cancelar' })).toHaveFocus();

    await user.click(within(dialog).getByRole('button', { name: 'Confirmar compra' }));
    expect(onPurchase).toHaveBeenCalledWith('board_theme_emerald');
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(screen.getByRole('status')).toHaveTextContent('Compra concluída: Esmeralda Tática.');
  });

  it('cancelar fecha sem comprar e devolve o foco ao botão de origem', async () => {
    const { user, onPurchase } = setup();
    const trigger = screen.getByRole('button', { name: 'Comprar Noite Real' });
    await user.click(trigger);
    await user.click(screen.getByRole('button', { name: 'Cancelar' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(onPurchase).not.toHaveBeenCalled();
    await waitFor(() => expect(trigger).toHaveFocus());
  });

  it('saldo insuficiente (local): explica a falta e bloqueia a confirmação', async () => {
    const { user, onPurchase } = setup({ gems: 100 });
    await user.click(screen.getByRole('button', { name: 'Comprar Noite Real' }));
    const dialog = screen.getByRole('dialog');
    expect(within(dialog).getByText(/faltam 400 gemas/)).toBeInTheDocument();
    expect(within(dialog).getByRole('button', { name: 'Confirmar compra' })).toBeDisabled();
    expect(onPurchase).not.toHaveBeenCalled();
  });

  it('422 INSUFFICIENT_GEMS (saldo defasado) aparece em pt-BR no diálogo, que segue aberto', async () => {
    const onPurchase = vi
      .fn<ShopViewProps['onPurchase']>()
      .mockResolvedValue({ ok: false, code: 'INSUFFICIENT_GEMS', message: 'Insufficient gems' });
    const { user } = setup({ gems: 450 }, { onPurchase });
    await user.click(screen.getByRole('button', { name: 'Comprar Esmeralda Tática' }));
    await user.click(screen.getByRole('button', { name: 'Confirmar compra' }));
    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent('Você não tem gemas suficientes para essa compra.');
    expect(alert).not.toHaveTextContent('Insufficient');
    expect(screen.getByRole('dialog')).toBeInTheDocument();
  });

  it.each([
    ['STOCK_FULL', 'Seu estoque de Proteções de Ofensiva já está cheio.'],
    ['HEARTS_FULL', 'Seus corações já estão cheios.'],
    ['ALREADY_OWNED', 'Você já possui esse item.'],
  ])('422 %s em pt-BR', async (code, text) => {
    const onPurchase = vi.fn<ShopViewProps['onPurchase']>().mockResolvedValue({ ok: false, code });
    const { user } = setup({}, { onPurchase });
    await user.click(screen.getByRole('button', { name: 'Comprar Recarga de Corações' }));
    await user.click(screen.getByRole('button', { name: 'Confirmar compra' }));
    expect(await screen.findByRole('alert')).toHaveTextContent(text);
  });

  it('falha inesperada (exceção) mostra mensagem genérica, sem detalhes técnicos', async () => {
    const onPurchase = vi.fn<ShopViewProps['onPurchase']>().mockRejectedValue(new Error('boom'));
    const { user } = setup({}, { onPurchase });
    await user.click(screen.getByRole('button', { name: 'Comprar Esmeralda Tática' }));
    await user.click(screen.getByRole('button', { name: 'Confirmar compra' }));
    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent('Não foi possível concluir agora');
    expect(alert).not.toHaveTextContent('boom');
  });
});

describe('ShopView: equipar', () => {
  it('chama onEquip direto (sem diálogo) e avisa', async () => {
    const { user, onEquip } = setup({ ownedItemIds: ['board_theme_royal_night'] });
    await user.click(screen.getByRole('button', { name: 'Equipar Noite Real' }));
    expect(onEquip).toHaveBeenCalledWith('board_theme_royal_night');
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(await screen.findByText(/Tema equipado: Noite Real\./)).toBeInTheDocument();
  });

  it('erro NOT_OWNED ao equipar vira alerta em pt-BR', async () => {
    const onEquip = vi
      .fn<ShopViewProps['onEquip']>()
      .mockResolvedValue({ ok: false, code: 'NOT_OWNED' });
    const { user } = setup({ ownedItemIds: ['board_theme_royal_night'] }, { onEquip });
    await user.click(screen.getByRole('button', { name: 'Equipar Noite Real' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Você ainda não possui esse tema.');
  });
});

describe('ShopView: regiões de feedback persistentes (M3)', () => {
  it('mantém uma região status e uma alert sempre renderizadas, vazias e sem borda', () => {
    setup();
    const status = screen.getByRole('status');
    const alert = screen.getByRole('alert');
    expect(status).toBeEmptyDOMElement();
    expect(alert).toBeEmptyDOMElement();
    expect(status.className).not.toMatch(/border-2|px-4/);
    expect(alert.className).not.toMatch(/border-2|px-4/);
    expect(status.className).not.toContain('empty:hidden');
    expect(alert.className).not.toContain('empty:hidden');
  });

  it('sucesso preenche só a região status; erro preenche só a alert (mesmos elementos)', async () => {
    const onEquip = vi
      .fn<ShopViewProps['onEquip']>()
      .mockResolvedValueOnce({ ok: true })
      .mockResolvedValueOnce({ ok: false, code: 'NOT_OWNED' });
    const { user } = setup({ ownedItemIds: ['board_theme_royal_night'] }, { onEquip });
    const status = screen.getByRole('status');
    const alert = screen.getByRole('alert');
    await user.click(screen.getByRole('button', { name: 'Equipar Noite Real' }));
    await waitFor(() => expect(status).toHaveTextContent('Tema equipado: Noite Real.'));
    expect(alert).toBeEmptyDOMElement();
    await user.click(screen.getByRole('button', { name: 'Equipar Noite Real' }));
    await waitFor(() => expect(alert).toHaveTextContent('Você ainda não possui esse tema.'));
    expect(status).toBeEmptyDOMElement();
    expect(screen.getByRole('status')).toBe(status);
    expect(screen.getByRole('alert')).toBe(alert);
  });
});
