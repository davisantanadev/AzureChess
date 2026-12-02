import type { ArrowRole } from '@/core/chess/types';

export interface ArrowVisualSpec {
  stroke: string;
  dashArray?: string;
  label: string;
  markerShape: 'solid-triangle' | 'hollow-sharp' | 'diamond-dot';
}

const ARROW_VISUAL_MAP: Record<
  ArrowRole,
  {
    standardStroke: string;
    colorblindStroke: string;
    dashArray?: string;
    label: string;
    markerShape: ArrowVisualSpec['markerShape'];
  }
> = {
  good: {
    standardStroke: '#58CC02',
    colorblindStroke: '#1CB0F6',
    dashArray: undefined,
    label: 'Lance bom ou solução',
    markerShape: 'solid-triangle',
  },
  threat: {
    standardStroke: '#FF4B4B',
    colorblindStroke: '#E65100',
    dashArray: '8 5',
    label: 'Ameaça ou erro',
    markerShape: 'hollow-sharp',
  },
  plan: {
    standardStroke: '#FFC800',
    colorblindStroke: '#FFC800',
    dashArray: '2 6',
    label: 'Plano ou manobra',
    markerShape: 'diamond-dot',
  },
};

/**
 * Resolve cor, padrão de traço SVG (`strokeDasharray`) e ponta para setas táticas.
 * Combina paleta Okabe-Ito com codificação geométrica não cromática para daltonismo.
 */
export function resolveArrowVisual(role: ArrowRole, colorblindMode: boolean): ArrowVisualSpec {
  const entry = ARROW_VISUAL_MAP[role];
  return {
    stroke: colorblindMode ? entry.colorblindStroke : entry.standardStroke,
    dashArray: entry.dashArray,
    label: entry.label,
    markerShape: entry.markerShape,
  };
}
