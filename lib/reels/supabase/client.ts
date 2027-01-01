'use client';

import { createContext, createElement, useContext, useMemo, type ReactNode } from 'react';
import { createBrowserClient } from '@supabase/ssr';
import type { Database } from '@/lib/reels/types/database';

/*
  The browser's Supabase config arrives as props, not as NEXT_PUBLIC_ variables.

  The portfolio already stores its project as SUPABASE_URL and
  SUPABASE_PUBLISHABLE_KEY, which are server-only names — the bundler cannot
  inline them. Rather than ask for a duplicate NEXT_PUBLIC_ pair, the server
  layout reads the ones that exist and hands them down. A publishable key is
  public by definition, so this is exactly as safe as inlining it, and it means
  deploying /reels adds no variable to the Worker.
*/

type Config = { url: string; anonKey: string };

const SupabaseConfigContext = createContext<Config | null>(null);

export function SupabaseProvider({ config, children }: { config: Config; children: ReactNode }) {
  return createElement(SupabaseConfigContext.Provider, { value: config }, children);
}

/** One client per config, reused across renders so subscriptions survive them. */
export function useSupabase() {
  const config = useContext(SupabaseConfigContext);
  if (!config) {
    throw new Error('useSupabase must be used inside <SupabaseProvider>');
  }
  return useMemo(
    () => createBrowserClient<Database>(config.url, config.anonKey),
    [config.url, config.anonKey],
  );
}
