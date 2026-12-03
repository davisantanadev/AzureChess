'use client';

import * as React from 'react';
import { JuicyButton } from '@/shared/design-system/juicy-button';
import type {
  AccountSessionView,
  AccountSummary as AccountSummaryData,
  AuthActionResult,
  SignInInput,
  SignUpInput,
  TimezoneActionResult,
} from './account-types';
import { AccountSummary } from './account-summary';
import { SignInForm } from './sign-in-form';
import { SignUpForm } from './sign-up-form';
import { FormAlert } from './text-field';
import { TimezoneSelector } from './timezone-selector';

export interface AccountViewProps {
  session: AccountSessionView;
  summary: AccountSummaryData | null;
  currentTimezone?: string | null;
  /** Falha ao carregar a sessão: mostra erro acessível em vez dos formulários de convidado. */
  sessionError?: boolean;
  onRetrySession?: () => void;
  detectedTimezone: string | null;
  onSignUp: (input: SignUpInput) => Promise<AuthActionResult>;
  onSignIn: (input: SignInInput) => Promise<AuthActionResult>;
  onSignOut: () => Promise<AuthActionResult>;
  onChangeTimezone: (timezone: string) => Promise<TimezoneActionResult>;
}

const SIGN_OUT_FAILED: AuthActionResult = {
  ok: false,
  message: 'Não foi possível sair agora. Tente novamente.',
};

function MemberCard({
  name,
  email,
  onSignOut,
  headingRef,
}: {
  name: string;
  email: string;
  onSignOut: () => Promise<AuthActionResult>;
  headingRef: React.Ref<HTMLHeadingElement>;
}): React.JSX.Element {
  const [pending, setPending] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const signOut = async (): Promise<void> => {
    if (pending) return;
    setPending(true);
    setError(null);
    const result = await onSignOut().catch(() => SIGN_OUT_FAILED);
    setPending(false);
    if (!result.ok) setError(result.message);
  };
  return (
    <section
      aria-labelledby="member-title"
      className="flex flex-col gap-3 rounded-2xl border-2 border-ac-border bg-ac-surface p-4"
    >
      <h2
        id="member-title"
        ref={headingRef}
        tabIndex={-1}
        className="font-display text-xl font-bold outline-none focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-[var(--ac-focus-ring)]"
      >
        Sua conta
      </h2>
      <dl className="grid gap-2">
        <div>
          <dt className="text-sm font-bold text-ac-text-muted">Nome</dt>
          <dd className="text-base font-bold">{name}</dd>
        </div>
        <div>
          <dt className="text-sm font-bold text-ac-text-muted">E-mail</dt>
          <dd className="text-base break-all">{email}</dd>
        </div>
      </dl>
      <FormAlert id="signout-alert" message={error} />
      <JuicyButton variant="danger" size="md" disabled={pending} onClick={() => void signOut()}>
        {pending ? 'Saindo…' : 'Sair'}
      </JuicyButton>
    </section>
  );
}

/** Tela de conta (sem adapters): dados e ações chegam por props do Composition Root. */
export function AccountView(props: AccountViewProps): React.JSX.Element {
  const { session } = props;
  const [announcement, setAnnouncement] = React.useState('');
  const [justAuthed, setJustAuthed] = React.useState(false);
  const headingRef = React.useRef<HTMLHeadingElement>(null);

  // Ao entrar/criar conta o formulário desmonta: leva o foco ao título da conta (senão cai no body).
  React.useEffect(() => {
    if (justAuthed && session.kind === 'member') {
      headingRef.current?.focus();
    }
  }, [justAuthed, session.kind]);

  const withAnnouncement =
    <T,>(action: (input: T) => Promise<AuthActionResult>, text: string) =>
    async (input: T): Promise<AuthActionResult> => {
      const result = await action(input);
      if (result.ok) {
        setAnnouncement(text);
        setJustAuthed(true);
      }
      return result;
    };
  const signUp = withAnnouncement(props.onSignUp, 'Conta criada. Você já está conectado.');
  const signIn = withAnnouncement(props.onSignIn, 'Você entrou na sua conta.');

  return (
    <div className="flex flex-col gap-6">
      <p role="status" data-testid="account-announcement" className="sr-only">
        {announcement}
      </p>
      <AccountSummary summary={props.summary} />
      {session.kind === 'loading' ? (
        <p role="status" className="text-ac-text-muted">
          Carregando sua conta…
        </p>
      ) : session.kind === 'member' ? (
        <MemberCard
          name={session.name}
          email={session.email}
          onSignOut={props.onSignOut}
          headingRef={headingRef}
        />
      ) : props.sessionError ? (
        <div
          role="alert"
          className="flex flex-col items-start gap-3 rounded-2xl border-2 border-ac-danger bg-ac-surface p-4"
        >
          <p className="font-bold text-ac-danger-text">Não foi possível carregar sua conta.</p>
          {props.onRetrySession ? (
            <JuicyButton variant="outline" size="md" onClick={props.onRetrySession}>
              Tentar de novo
            </JuicyButton>
          ) : null}
        </div>
      ) : (
        <div className="flex flex-col gap-6">
          <p className="rounded-2xl border-2 border-ac-border bg-ac-surface p-4 text-sm">
            Você está jogando como <strong>convidado</strong>: o progresso fica só neste aparelho.
            Crie uma conta para salvá-lo e jogar em qualquer lugar.
          </p>
          <SignUpForm onSubmit={signUp} />
          <SignInForm onSubmit={signIn} />
        </div>
      )}
      <TimezoneSelector
        currentTimezone={props.currentTimezone ?? null}
        detectedTimezone={props.detectedTimezone}
        onSave={props.onChangeTimezone}
      />
    </div>
  );
}
