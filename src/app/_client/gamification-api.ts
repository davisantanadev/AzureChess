import { createGamificationHttpClient } from '@/adapters/http/gamification-http-client';

/** Cliente HTTP único por aba (mesma origem). O `fetch` é resolvido a cada chamada. */
export const gamificationApi = createGamificationHttpClient();
