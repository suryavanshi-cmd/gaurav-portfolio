'use client';

import { useRouter } from 'next/navigation';
import { useSupabase } from '@/lib/reels/supabase/client';
import { Button } from '@/components/reels/ui/button';

export function SignOutButton() {
  const supabase = useSupabase();
  const router = useRouter();

  return (
    <Button
      size="sm"
      variant="ghost"
      onClick={async () => {
        await supabase.auth.signOut();
        router.push('/');
        router.refresh();
      }}
    >
      Sign out
    </Button>
  );
}
