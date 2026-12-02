import { createProfileHandler } from '@/app/_server/api-handlers';
import { apiDeps } from '@/app/_server/api-deps';

/** Sem cache e sempre no runtime Node (Better Auth/Drizzle/fs). */
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const handler = createProfileHandler(apiDeps);

export async function GET(request: Request): Promise<Response> {
  return handler(request);
}
