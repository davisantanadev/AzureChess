import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getLessonPlayerData, listLessonIds } from '@/adapters/content/fs-curriculum-repository';
import { LessonPlayerRoot } from '../../_components/lesson-player-root';

type LessonPageProps = { params: Promise<{ lessonId: string }> };

export const dynamicParams = false;

export function generateStaticParams(): { lessonId: string }[] {
  return listLessonIds().map((lessonId) => ({ lessonId }));
}

export async function generateMetadata({ params }: LessonPageProps): Promise<Metadata> {
  const { lessonId } = await params;
  const data = getLessonPlayerData(lessonId);
  return { title: data ? `${data.title} · AzureChess` : 'Lição · AzureChess' };
}

export default async function LessonPage({ params }: LessonPageProps) {
  const { lessonId } = await params;
  const data = getLessonPlayerData(lessonId);
  if (!data) notFound();
  return <LessonPlayerRoot data={data} />;
}
