import type { NextRequest } from 'next/server';
import { updateSession } from '@/lib/reels/supabase/middleware';

export async function middleware(request: NextRequest) {
  return updateSession(request);
}

export const config = {
  /*
    Only the reel analyzer needs a refreshed Supabase session. The rest of the
    portfolio is static and must not pay for — or depend on — this middleware,
    so the matcher names /reels and its own API routes explicitly rather than
    excluding things from everything.

    /api/jobs and /api/worker are left out on purpose: they are called
    machine-to-machine and carry no cookie to refresh.
  */
  matcher: ['/reels/:path*', '/api/reels'],
};
