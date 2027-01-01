import Link from 'next/link';
import { Clapperboard } from 'lucide-react';
import { createClient, getUser } from '@/lib/reels/supabase/server';
import { isSupabaseConfigured } from '@/lib/reels/env';
import { Badge } from '@/components/reels/ui/badge';
import { Button } from '@/components/reels/ui/button';
import { SignOutButton } from '@/components/reels/SignOutButton';

export async function SiteNav() {
  const user = isSupabaseConfigured ? await getUser() : null;

  let credits: number | null = null;
  if (user) {
    try {
      // RLS lets a user read their own profile row, so no privileged client.
      const supabase = await createClient();
      const { data } = await supabase
        .from('reel_profiles')
        .select('credits_remaining')
        .eq('id', user.id)
        .maybeSingle();
      credits = data?.credits_remaining ?? null;
    } catch {
      // The service-role key is optional for browsing; only the pipeline needs it.
    }
  }

  return (
    <header className="border-b">
      <div className="mx-auto flex w-full max-w-5xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
        <Link href="/" className="flex items-center gap-2 font-semibold tracking-tight">
          <Clapperboard className="size-5 text-primary" />
          Reel Analyzer
        </Link>

        <div className="flex items-center gap-3">
          {credits !== null && (
            <Badge variant="secondary" className="tabular-nums">
              {credits} {credits === 1 ? 'credit' : 'credits'}
            </Badge>
          )}
          {user ? (
            <SignOutButton />
          ) : (
            <Button asChild size="sm" variant="outline">
              <Link href="/reels/auth">Sign in</Link>
            </Button>
          )}
        </div>
      </div>
    </header>
  );
}
