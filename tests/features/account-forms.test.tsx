import * as React from 'react';
import { cleanup, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  AccountView,
  NETWORK_ERROR_MESSAGE,
  RATE_LIMIT_MESSAGE,
  TIMEZONE_LOCKED_MESSAGE,
  translateAuthError,
  type AccountViewProps,
  type AuthActionResult,
} from '@/features/account';

afterEach(cleanup);

function setup(overrides: Partial<AccountViewProps> = {}) {
  const props: AccountViewProps = {
    session: { kind: 'guest' },
    summary: { xpTotal: 120, streakCount: 3, completedLessons: 4 },
    currentTimezone: 'America/Sao_Paulo',
    detectedTimezone: 'America/Manaus',
    onSignUp: vi.fn(async (): Promise<AuthActionResult> => ({ ok: true })),
    onSignIn: vi.fn(async (): Promise<AuthActionResult> => ({ ok: true })),
    onSignOut: vi.fn(async (): Promise<AuthActionResult> => ({ ok: true })),
    onChangeTimezone: vi.fn(async (tz: string) => ({ ok: true as const, timezone: tz })),
    ...overrides,
  };
  const user = userEvent.setup();
  render(<AccountView {...props} />);
  return { props, user };
}

const signUpForm = () => screen.getByRole('form', { name: 'Criar conta' });
const signInForm = () => screen.getByRole('form', { name: /Já tenho conta/ });

async function fillSignUp(
  user: ReturnType<typeof userEvent.setup>,
  values: { name?: string; email?: string; password?: string; confirm?: string }
) {
  const form = within(signUpForm());
  if (values.name !== undefined) await user.type(form.getByLabelText('Nome'), values.name);
  if (values.email !== undefined) await user.type(form.getByLabelText('E-mail'), values.email);
  if (values.password !== undefined) await user.type(form.getByLabelText('Senha'), values.password);
  if (values.confirm !== undefined) {
    await user.type(form.getByLabelText('Confirmar senha'), values.confirm);
  }
}

describe('AccountView — convidado: Criar conta', () => {
  it('explica que o progresso é mantido e usa autocomplete correto', () => {
    setup();
    const form = within(signUpForm());
    expect(form.getByText(/progresso de convidado .* será mantido/)).toBeInTheDocument();
    expect(form.getByLabelText('Nome')).toHaveAttribute('autocomplete', 'name');
    expect(form.getByLabelText('E-mail')).toHaveAttribute('autocomplete', 'email');
    expect(form.getByLabelText('E-mail')).toHaveAttribute('type', 'email');
    expect(form.getByLabelText('Senha')).toHaveAttribute('autocomplete', 'new-password');
    expect(form.getByLabelText('Confirmar senha')).toHaveAttribute('autocomplete', 'new-password');
    expect(form.getByRole('button', { name: 'Criar conta' }).className).toContain('min-h-[44px]');
  });

  it('envio vazio: erros por campo ligados por aria-describedby e foco no 1o erro', async () => {
    const { props, user } = setup();
    await user.click(within(signUpForm()).getByRole('button', { name: 'Criar conta' }));
    const name = within(signUpForm()).getByLabelText('Nome');
    expect(name).toHaveFocus();
    expect(name).toHaveAttribute('aria-invalid', 'true');
    expect(name).toHaveAccessibleDescription(/Informe um nome\./);
    expect(within(signUpForm()).getByLabelText('E-mail')).toHaveAccessibleDescription(
      'Informe seu e-mail.'
    );
    expect(within(signUpForm()).getByLabelText('Confirmar senha')).toHaveAccessibleDescription(
      'Repita a senha.'
    );
    expect(props.onSignUp).not.toHaveBeenCalled();
  });

  it('nome > 30, senha curta e confirmação diferente', async () => {
    const { props, user } = setup();
    await fillSignUp(user, {
      name: 'A'.repeat(31),
      email: 'ana@exemplo.com',
      password: 'curta',
      confirm: 'outra',
    });
    await user.click(within(signUpForm()).getByRole('button', { name: 'Criar conta' }));
    const form = within(signUpForm());
    expect(form.getByText('O nome deve ter no máximo 30 caracteres.')).toBeInTheDocument();
    expect(form.getByText('A senha precisa ter pelo menos 8 caracteres.')).toBeInTheDocument();
    expect(form.getByText('As senhas não são iguais.')).toBeInTheDocument();
    expect(form.getByLabelText('Nome')).toHaveFocus();
    expect(props.onSignUp).not.toHaveBeenCalled();
  });

  it('dados válidos: chama onSignUp com nome/e-mail aparados e a senha', async () => {
    const { props, user } = setup();
    await fillSignUp(user, {
      name: '  Ana  ',
      email: ' ana@exemplo.com ',
      password: 'senha-forte-1',
      confirm: 'senha-forte-1',
    });
    await user.click(within(signUpForm()).getByRole('button', { name: 'Criar conta' }));
    expect(props.onSignUp).toHaveBeenCalledWith({
      name: 'Ana',
      email: 'ana@exemplo.com',
      password: 'senha-forte-1',
    });
  });

  it('e-mail já usado (erro do servidor): erro no campo, foco nele e nada é apagado', async () => {
    const { user } = setup({
      onSignUp: async () =>
        translateAuthError({ code: 'USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL', status: 422 }),
    });
    await fillSignUp(user, {
      name: 'Ana',
      email: 'ana@exemplo.com',
      password: 'senha-forte-1',
      confirm: 'senha-forte-1',
    });
    await user.click(within(signUpForm()).getByRole('button', { name: 'Criar conta' }));
    const email = within(signUpForm()).getByLabelText('E-mail');
    await waitFor(() => expect(email).toHaveFocus());
    expect(email).toHaveAccessibleDescription(/já tem uma conta/);
    expect(email).toHaveValue('ana@exemplo.com');
    expect(within(signUpForm()).getByLabelText('Senha')).toHaveValue('senha-forte-1');
  });

  it('erro de rede: alerta pt-BR e os campos continuam preenchidos', async () => {
    const { user } = setup({
      onSignUp: async () => ({ ok: false, message: NETWORK_ERROR_MESSAGE }),
    });
    await fillSignUp(user, {
      name: 'Ana',
      email: 'ana@exemplo.com',
      password: 'senha-forte-1',
      confirm: 'senha-forte-1',
    });
    await user.click(within(signUpForm()).getByRole('button', { name: 'Criar conta' }));
    expect(await within(signUpForm()).findByRole('alert')).toHaveTextContent(
      'o que você digitou foi mantido'
    );
    expect(within(signUpForm()).getByLabelText('Nome')).toHaveValue('Ana');
    expect(within(signUpForm()).getByLabelText('Confirmar senha')).toHaveValue('senha-forte-1');
  });
});

describe('AccountView — convidado: Já tenho conta — Entrar', () => {
  it('avisa que só a trilha vai junto e usa current-password', () => {
    setup();
    const form = within(signInForm());
    expect(form.getByText(/só a trilha de lições deste aparelho vai junto/)).toBeInTheDocument();
    expect(form.getByLabelText('E-mail')).toHaveAttribute('autocomplete', 'email');
    expect(form.getByLabelText('Senha')).toHaveAttribute('autocomplete', 'current-password');
  });

  it('credenciais inválidas: mensagem genérica pt-BR e e-mail preservado', async () => {
    const { props, user } = setup({
      onSignIn: vi.fn(async () =>
        translateAuthError({ code: 'INVALID_EMAIL_OR_PASSWORD', status: 401 })
      ),
    });
    const form = within(signInForm());
    await user.type(form.getByLabelText('E-mail'), 'ana@exemplo.com');
    await user.type(form.getByLabelText('Senha'), 'errada123');
    await user.click(form.getByRole('button', { name: 'Entrar' }));
    expect(props.onSignIn).toHaveBeenCalledWith({
      email: 'ana@exemplo.com',
      password: 'errada123',
    });
    expect(await form.findByRole('alert')).toHaveTextContent('E-mail ou senha incorretos.');
    expect(form.getByLabelText('E-mail')).toHaveValue('ana@exemplo.com');
  });

  it('validação: e-mail inválido focado primeiro', async () => {
    const { props, user } = setup();
    const form = within(signInForm());
    await user.type(form.getByLabelText('E-mail'), 'sem-arroba');
    await user.click(form.getByRole('button', { name: 'Entrar' }));
    expect(form.getByLabelText('E-mail')).toHaveFocus();
    expect(form.getByLabelText('Senha')).toHaveAccessibleDescription('Informe sua senha.');
    expect(props.onSignIn).not.toHaveBeenCalled();
  });
});

describe('translateAuthError', () => {
  it.each([
    [{ code: 'USER_ALREADY_EXISTS', status: 422 }, 'email', /já tem uma conta/],
    [{ code: 'PASSWORD_TOO_SHORT', status: 400 }, 'password', /pelo menos 8/],
    [{ code: 'INVALID_EMAIL', status: 400 }, 'email', /e-mail válido/],
    [{ code: 'INVALID_EMAIL_OR_PASSWORD', status: 401 }, undefined, /E-mail ou senha incorretos/],
    [
      { code: 'INVALID_DISPLAY_NAME', status: 400, message: 'Esse nome é reservado.' },
      'name',
      /Esse nome é reservado/,
    ],
    [{ status: 429, message: 'Too many requests' }, undefined, RATE_LIMIT_MESSAGE],
    [{ status: 0 }, undefined, NETWORK_ERROR_MESSAGE],
    [{ code: 'WHATEVER', status: 500, message: 'Internal' }, undefined, /Não foi possível/],
  ] as const)('%j', (input, field, message) => {
    const result = translateAuthError(input);
    expect(result.ok).toBe(false);
    expect(result.field).toBe(field);
    expect(result.message).toMatch(message);
    expect(result.message).not.toMatch(/Invalid|Too many|Internal/);
  });
});

describe('AccountView — conta e resumo', () => {
  it('mostra nome, e-mail e "Sair" chama a ação', async () => {
    const { props, user } = setup({
      session: { kind: 'member', name: 'Ana', email: 'ana@exemplo.com' },
    });
    expect(screen.queryByRole('form', { name: 'Criar conta' })).not.toBeInTheDocument();
    expect(screen.getByText('Ana')).toBeInTheDocument();
    expect(screen.getByText('ana@exemplo.com')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Sair' }));
    expect(props.onSignOut).toHaveBeenCalledTimes(1);
  });

  it('falha ao sair mostra alerta', async () => {
    const { user } = setup({
      session: { kind: 'member', name: 'Ana', email: 'ana@exemplo.com' },
      onSignOut: async () => ({ ok: false, message: RATE_LIMIT_MESSAGE }),
    });
    await user.click(screen.getByRole('button', { name: 'Sair' }));
    expect(await screen.findByText(RATE_LIMIT_MESSAGE)).toBeInTheDocument();
  });

  it('resumo: XP total, ofensiva atual e lições concluídas', () => {
    setup();
    const summary = within(screen.getByRole('region', { name: 'Seu resumo' }));
    expect(summary.getByText('XP total').nextSibling).toHaveTextContent('120');
    expect(summary.getByText('Ofensiva atual').nextSibling).toHaveTextContent('3');
    expect(summary.getByText('Lições concluídas').nextSibling).toHaveTextContent('4');
  });
});

describe('TimezoneSelector', () => {
  const select = () => screen.getByLabelText('Fuso horário') as HTMLSelectElement;

  it('padrão = detectado (sem fuso salvo); lista inclui os fusos do Brasil, Lisboa e UTC', () => {
    setup({ currentTimezone: null });
    expect(select().value).toBe('America/Manaus');
    const ids = Array.from(select().options).map((o) => o.value);
    expect(ids).toEqual([
      'America/Sao_Paulo',
      'America/Manaus',
      'America/Belem',
      'America/Fortaleza',
      'America/Recife',
      'America/Noronha',
      'America/Rio_Branco',
      'America/Cuiaba',
      'Europe/Lisbon',
      'UTC',
    ]);
  });

  it('fuso detectado fora da lista é adicionado e pré-selecionado', () => {
    setup({ detectedTimezone: 'Asia/Tokyo', currentTimezone: null });
    expect(select().value).toBe('Asia/Tokyo');
    expect(Array.from(select().options).at(-1)?.value).toBe('Asia/Tokyo');
  });

  it('salvar chama a ação com o fuso escolhido e confirma', async () => {
    const { props, user } = setup();
    await user.selectOptions(select(), 'Europe/Lisbon');
    await user.click(screen.getByRole('button', { name: 'Salvar fuso' }));
    expect(props.onChangeTimezone).toHaveBeenCalledWith('Europe/Lisbon');
    expect(await screen.findByText('Fuso salvo: Europe/Lisbon.')).toHaveAttribute('role', 'status');
  });

  it('TIMEZONE_LOCKED_TODAY vira mensagem pt-BR em alerta, ligada ao seletor', async () => {
    const { user } = setup({
      onChangeTimezone: async () => ({
        ok: false,
        code: 'TIMEZONE_LOCKED_TODAY',
        message: 'server text',
      }),
    });
    await user.click(screen.getByRole('button', { name: 'Salvar fuso' }));
    const alert = await screen.findByText(TIMEZONE_LOCKED_MESSAGE);
    expect(alert).toHaveAttribute('role', 'alert');
    expect(select()).toHaveAttribute('aria-invalid', 'true');
    expect(select()).toHaveAccessibleDescription(new RegExp(TIMEZONE_LOCKED_MESSAGE.slice(0, 20)));
  });
});

describe('AccountView: foco e anúncio após criar conta/entrar (M2)', () => {
  function Harness({ mode }: { mode: 'signup' | 'signin' }) {
    const [member, setMember] = React.useState(false);
    const ok = async (): Promise<AuthActionResult> => {
      setMember(true);
      return { ok: true };
    };
    return (
      <AccountView
        session={member ? { kind: 'member', name: 'Davi', email: 'd@x.com' } : { kind: 'guest' }}
        summary={null}
        currentTimezone="America/Sao_Paulo"
        detectedTimezone="America/Sao_Paulo"
        onSignUp={mode === 'signup' ? ok : async () => ({ ok: true })}
        onSignIn={mode === 'signin' ? ok : async () => ({ ok: true })}
        onSignOut={async () => ({ ok: true })}
        onChangeTimezone={async (tz) => ({ ok: true as const, timezone: tz })}
      />
    );
  }

  it('criar conta: foco vai ao título "Sua conta" e o sucesso é anunciado em região persistente', async () => {
    const user = userEvent.setup();
    const { container } = render(<Harness mode="signup" />);
    const region = container.querySelector('[data-testid="account-announcement"]') as HTMLElement;
    expect(region).toHaveAttribute('role', 'status');
    expect(region).toBeEmptyDOMElement();
    const form = within(signUpForm());
    await user.type(form.getByLabelText('Nome'), 'Davi');
    await user.type(form.getByLabelText('E-mail'), 'd@x.com');
    await user.type(form.getByLabelText('Senha'), 'senha-segura-1');
    await user.type(form.getByLabelText('Confirmar senha'), 'senha-segura-1');
    await user.click(form.getByRole('button', { name: 'Criar conta' }));
    const heading = await screen.findByRole('heading', { name: 'Sua conta' });
    await waitFor(() => expect(document.activeElement).toBe(heading));
    expect(heading).toHaveAttribute('tabindex', '-1');
    expect(container.querySelector('[data-testid="account-announcement"]')).toBe(region);
    expect(region).toHaveTextContent(/Conta criada/);
  });

  it('entrar: mesmo comportamento com mensagem própria', async () => {
    const user = userEvent.setup();
    render(<Harness mode="signin" />);
    const form = within(signInForm());
    await user.type(form.getByLabelText('E-mail'), 'd@x.com');
    await user.type(form.getByLabelText('Senha'), 'senha-segura-1');
    await user.click(form.getByRole('button', { name: 'Entrar' }));
    const heading = await screen.findByRole('heading', { name: 'Sua conta' });
    await waitFor(() => expect(document.activeElement).toBe(heading));
    expect(screen.getByTestId('account-announcement')).toHaveTextContent(/Você entrou/);
  });
});

describe('AccountView: erro de sessão e fuso salvo (M4)', () => {
  it('sessionError mostra alerta e "Tentar de novo" no lugar dos formulários', async () => {
    const onRetrySession = vi.fn();
    const { user } = setup({ sessionError: true, onRetrySession });
    expect(screen.getByRole('alert')).toHaveTextContent('Não foi possível carregar sua conta.');
    expect(screen.queryByRole('form', { name: 'Criar conta' })).toBeNull();
    expect(screen.queryByRole('form', { name: /Já tenho conta/ })).toBeNull();
    await user.click(screen.getByRole('button', { name: 'Tentar de novo' }));
    expect(onRetrySession).toHaveBeenCalledTimes(1);
  });

  it('sem sessionError os formulários continuam (sem alerta de sessão)', () => {
    setup();
    expect(screen.queryByText('Não foi possível carregar sua conta.')).toBeNull();
    expect(screen.queryByRole('button', { name: 'Tentar de novo' })).toBeNull();
  });

  it('pré-seleciona o fuso salvo e destaca o detectado como opção', () => {
    setup({ currentTimezone: 'America/Sao_Paulo', detectedTimezone: 'America/Manaus' });
    const select = screen.getByLabelText('Fuso horário') as HTMLSelectElement;
    expect(select.value).toBe('America/Sao_Paulo');
    const detected = Array.from(select.options).find((o) => o.value === 'America/Manaus');
    expect(detected?.textContent).toContain('Detectado neste aparelho');
  });

  it('sem fuso salvo, o detectado é o padrão', () => {
    setup({ currentTimezone: null, detectedTimezone: 'America/Manaus' });
    expect((screen.getByLabelText('Fuso horário') as HTMLSelectElement).value).toBe(
      'America/Manaus'
    );
  });

  it('TIMEZONE_LOCKED_TODAY não afirma "Você já jogou hoje" (neutro)', async () => {
    expect(TIMEZONE_LOCKED_MESSAGE).not.toMatch(/já jogou hoje/);
    expect(TIMEZONE_LOCKED_MESSAGE).toMatch(/sem afetar sua ofensiva/);
  });
});
