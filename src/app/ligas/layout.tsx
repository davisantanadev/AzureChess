import type { ReactNode } from 'react';
import { GuestSessionBootstrap } from '../guest-session-bootstrap';

/** Layout de `/ligas`: garante a sessão (convidado) antes de a coorte ser buscada. */
export default function LigasLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <>
      <GuestSessionBootstrap />
      {children}
    </>
  );
}
