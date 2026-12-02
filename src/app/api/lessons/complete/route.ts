import { createCompleteLessonHandler } from '@/app/_server/api-handlers';
import { apiDeps } from '@/app/_server/api-deps';

/** Sem cache e sempre no runtime Node (Better Auth/Drizzle/fs). */
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const handler = createCompleteLessonHandler(apiDeps);

export async function POST(request: Request): Promise<Response> {
  return handler(request);
}
