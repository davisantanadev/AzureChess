/**
 * Navegação COMPLETA (recarrega o documento). Usada depois de "Sair": zera o estado de módulo do
 * `GuestSessionBootstrap` (que marca a aba como "concluída" após a 1a sessão), então ao abrir
 * `/aprender` o bootstrap roda de novo e cria uma NOVA sessão de convidado. Uma navegação
 * client-side (`router.push`) manteria esse estado e a aba ficaria sem sessão.
 */
export function hardNavigate(href: string): void {
  window.location.assign(href);
}
