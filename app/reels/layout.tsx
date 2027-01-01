import type { Metadata } from 'next';
import { Toaster } from 'sonner';
import { SiteNav } from '@/components/reels/SiteNav';
import { SupabaseProvider } from '@/lib/reels/supabase/client';
import { supabaseAnonKey, supabaseUrl } from '@/lib/reels/env';
import './reels.css';

/*
  Nested under the portfolio's root layout, so /reels keeps the site's nav,
  footer and fonts. No <html> or <body> here — the root layout owns those.

  reels.css is imported at this segment and nowhere else. Next code-splits CSS
  per segment, so Tailwind (preflight reset included) loads on /reels pages
  only and cannot reach the hand-written CSS the rest of the site is built on.
*/

export const metadata: Metadata = {
  title: 'Reel Analyzer',
  description:
    'Paste an Instagram reel or upload the file, and get a structured read on its hook, structure, tone and what made it travel.',
};

export default function ReelsLayout({ children }: { children: React.ReactNode }) {
  // Read server-side and handed to the browser as props — see SupabaseProvider
  // for why this is not a NEXT_PUBLIC_ pair. Empty strings when unconfigured:
  // the pages render their setup notice rather than throwing.
  const config = { url: supabaseUrl ?? '', anonKey: supabaseAnonKey ?? '' };

  return (
    <SupabaseProvider config={config}>
      <div className="reels-root">
        <SiteNav />
        <main className="mx-auto w-full max-w-5xl px-4 pb-24 pt-8 sm:px-6">{children}</main>
        <Toaster position="top-center" richColors />
      </div>
    </SupabaseProvider>
  );
}
