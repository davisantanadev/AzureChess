import { apiDeps } from '@/app/_server/api-deps';
import { createProgressHandler } from '@/app/_server/progress-handler';

/** Sem cache e sempre no runtime Node (Better Auth/Drizzle/fs). */
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const handler = createProgressHandler(apiDeps);

export async function GET(request: Request): Promise<Response> {
  return handler(request);
}
