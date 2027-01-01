import { cookies } from 'next/headers';
import { createServerClient } from '@supabase/ssr';
import { createClient as createPlainClient } from '@supabase/supabase-js';
import type { Database } from '@/lib/reels/types/database';
import { requireSupabaseConfig } from '@/lib/reels/env';

/** Request-scoped client carrying the caller's session, so RLS applies as them. */
export async function createClient() {
  const { url, anonKey } = requireSupabaseConfig();
  const cookieStore = await cookies();

  return createServerClient<Database>(url, anonKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          for (const { name, value, options } of cookiesToSet) {
            cookieStore.set(name, value, options);
          }
        } catch {
          // Read-only in a Server Component; the middleware refreshes instead.
        }
      },
    },
  });
}

export async function getUser() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  return data.user;
}

/**
 * Client for the pipeline, which runs in `after()` — past the response, where
 * the request's cookies are gone. The caller captures the access token while
 * it still can and hands it over, so the background work stays bound to that
 * user and every write is still checked by RLS.
 *
 * This is what a service-role client would otherwise be, minus the ability to
 * bypass anything.
 */
export function createUserClient(accessToken: string) {
  const { url, anonKey } = requireSupabaseConfig();
  return createPlainClient<Database>(url, anonKey, {
    auth: { autoRefreshToken: false, persistSession: false },
    global: { headers: { Authorization: `Bearer ${accessToken}` } },
  });
}
