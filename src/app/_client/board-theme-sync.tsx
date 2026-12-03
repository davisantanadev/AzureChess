'use client';

import { useQuery } from '@tanstack/react-query';
import * as React from 'react';
import { gamificationApi } from '@/app/_client/gamification-api';
import type { SessionInfo } from '@/app/_client/guest-session';
import { queryKeys } from '@/app/_client/query-keys';
import { useSessionInfo } from '@/app/_client/use-session-info';
import { DEFAULT_BOARD_THEME, type BoardThemeId } from '@/contracts';
import { BOARD_THEME_STORAGE_KEY } from '@/shared/design-system/preferences-bootstrap';

/** Aplica o tema no <html>: o padrão (`azure_slate`) é "sem atributo" (valores do :root). */
export function applyBoardTheme(themeId: BoardThemeId | undefined): void {
  const root = document.documentElement;
  if (!themeId || themeId === DEFAULT_BOARD_THEME) {
    root.removeAttribute('data-board-theme');
  } else {
    root.setAttribute('data-board-theme', themeId);
  }
}

function writeThemeCache(themeId: BoardThemeId): void {
  try {
    localStorage.setItem(BOARD_THEME_STORAGE_KEY, themeId);
  } catch {
    // storage indisponível: só perdemos a otimização anti-flash
  }
}

/** Apaga o cache do tema (ao sair da conta, para o próximo convidado não herdar o tema). */
export function clearBoardThemeCache(): void {
  try {
    localStorage.removeItem(BOARD_THEME_STORAGE_KEY);
  } catch {
    // idem
  }
}

const selectHasSession = (info: SessionInfo): boolean => info.hasSession;
const selectNoSessionSettled = (info: SessionInfo): boolean =>
  !info.hasSession && info.settled === true;

/**
 * Sem UI, montado no RootLayout: lê o tema equipado do perfil (só quando há sessão; sessão e
 * perfil vêm das mesmas queries do HUD) e reflete em `data-board-theme` no <html>. O perfil é a
 * fonte de verdade; o valor também é gravado em cache local para o script do <head> aplicá-lo
 * antes do primeiro paint (sem flash do tema padrão). Enquanto o perfil não chega, o DOM não é
 * tocado (preserva o que o script aplicou); sem sessão confirmada, volta ao padrão e limpa o cache.
 */
export function BoardThemeSync(): null {
  const hasSession = useSessionInfo(selectHasSession).data === true;
  const noSession = useSessionInfo(selectNoSessionSettled).data === true;
  const profile = useQuery({
    queryKey: queryKeys.profile,
    queryFn: gamificationApi.fetchProfile,
    enabled: hasSession,
  });
  const themeId = hasSession ? profile.data?.equippedBoardTheme : undefined;

  React.useEffect(() => {
    if (themeId === undefined) return;
    applyBoardTheme(themeId);
    writeThemeCache(themeId);
  }, [themeId]);

  React.useEffect(() => {
    if (!noSession) return;
    applyBoardTheme(undefined);
    clearBoardThemeCache();
  }, [noSession]);

  React.useEffect(() => () => applyBoardTheme(undefined), []);

  return null;
}
