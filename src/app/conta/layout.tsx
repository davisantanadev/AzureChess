import type { ReactNode } from 'react';
import { GuestSessionBootstrap } from '../guest-session-bootstrap';

/**
 * Layout de `/conta`: garante a sessão (convidado) antes de perfil/trilha serem buscados, para que
 * "Criar conta" converta o convidado (hook `onLinkAccount`) em vez de criar uma conta vazia.
 */
export default function ContaLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <>
      <GuestSessionBootstrap />
      {children}
    </>
  );
}
