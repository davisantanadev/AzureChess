import type { ReactNode } from 'react';
import { GuestSessionBootstrap } from '../guest-session-bootstrap';

/** Layout de `/loja`: garante a sessão de convidado (mesmo padrão de `/aprender`). */
export default function LojaLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <>
      <GuestSessionBootstrap />
      {children}
    </>
  );
}
