import type { ReactNode } from 'react';
import { GuestSessionBootstrap } from '../guest-session-bootstrap';

/**
 * Layout de `/aprender/**`: só aqui a sessão de convidado é criada e a trilha sincronizada.
 * `/`, `/design-system` e crawlers não geram convidados.
 */
export default function AprenderLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <>
      <GuestSessionBootstrap />
      {children}
    </>
  );
}
