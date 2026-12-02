import type { SectionDefinition, TrailProgressPort } from '@/contracts';

/**
 * Props da Trilha Linear em S (*Snake Path*).
 *
 * `sections` vem do servidor (RSC, serializável); `progressPort` é injetado pelo
 * Composition Root client-side em `src/app/`. O progresso só é lido no cliente
 * (após a hidratação), nunca durante a renderização no servidor.
 */
export type TrailViewProps = {
  sections: SectionDefinition[];
  progressPort: TrailProgressPort;
  /** Monta o link de uma lição. Padrão: `/aprender/licao/<lessonId>`. */
  lessonHref?: (lessonId: string) => string;
  /** Monta o link do teste de nivelamento. Padrão: `/aprender/nivelamento/<sectionId>`. */
  placementHref?: (sectionId: string) => string;
};
