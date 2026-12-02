import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import {
  getPlacementPlayerData,
  listPlacementSectionIds,
} from '@/adapters/content/fs-curriculum-repository';
import { LessonPlayerRoot } from '../../_components/lesson-player-root';

type PlacementPageProps = { params: Promise<{ sectionId: string }> };

export const dynamicParams = false;

export function generateStaticParams(): { sectionId: string }[] {
  return listPlacementSectionIds().map((sectionId) => ({ sectionId }));
}

export async function generateMetadata({ params }: PlacementPageProps): Promise<Metadata> {
  const { sectionId } = await params;
  const data = getPlacementPlayerData(sectionId);
  return { title: data ? `${data.title} · AzureChess` : 'Teste de Nivelamento · AzureChess' };
}

export default async function PlacementPage({ params }: PlacementPageProps) {
  const { sectionId } = await params;
  const data = getPlacementPlayerData(sectionId);
  if (!data) notFound();
  return <LessonPlayerRoot data={data} />;
}
