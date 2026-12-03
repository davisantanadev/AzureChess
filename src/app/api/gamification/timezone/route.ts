import { apiDeps } from '@/app/_server/api-deps';
import { createTimezoneHandler } from '@/app/_server/timezone-handler';

/** Sem cache e sempre no runtime Node (Better Auth/Drizzle). */
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const handler = createTimezoneHandler(apiDeps);

export async function POST(request: Request): Promise<Response> {
  return handler(request);
}
