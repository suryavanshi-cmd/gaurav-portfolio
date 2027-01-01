import { NextResponse } from 'next/server';
import { createClient } from '@/lib/reels/supabase/server';

import { runJob } from '@/lib/reels/pipeline';
import { isSupabaseConfigured } from '@/lib/reels/env';

/**
 * The long one. Download (link reels), transcribe and analyse all happen inside
 * this single request — there is no queue or worker service in v1.
 */
// No maxDuration here: this deploys to Cloudflare Workers, which has no such
// knob. Download, transcribe and analyse all still happen in this one request.
export const runtime = 'nodejs';

/**
 * POST /api/jobs/[id]/process
 *
 * Normally the ingestion route starts a job itself; this endpoint is how a
 * stalled or failed job gets retried, so it verifies the caller owns the reel
 * rather than trusting the job id alone.
 */
export async function POST(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  // Until the REELS_* secrets are set on the Worker this app has no database.
  // Say so plainly: constructing the client would throw, and a 500 tells the
  // caller nothing about what is actually wrong.
  if (!isSupabaseConfigured) {
    return NextResponse.json(
      { error: 'the reel analyzer is not configured on this deployment yet' },
      { status: 503 },
    );
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return NextResponse.json({ error: 'sign in first' }, { status: 401 });

  // The pipeline outlives this request, so it needs the token rather than the
  // cookies it came from.
  const { data: { session } } = await supabase.auth.getSession();
  if (!session) return NextResponse.json({ error: 'sign in first' }, { status: 401 });

  const { data: job } = await supabase.from('reel_jobs').select('id, status, reel_id').eq('id', id).maybeSingle();
  if (!job) return NextResponse.json({ error: 'no such job' }, { status: 404 });

  const { data: reel } = await supabase.from('reel_videos').select('user_id').eq('id', job.reel_id).maybeSingle();
  if (!reel || reel.user_id !== user.id) {
    return NextResponse.json({ error: 'no such job' }, { status: 404 });
  }

  if (job.status !== 'queued' && job.status !== 'failed') {
    return NextResponse.json({ error: 'this job is already running' }, { status: 409 });
  }

  await runJob(id, session.access_token);

  const { data: finished } = await supabase.from('reel_jobs').select('status, error_message').eq('id', id).maybeSingle();
  return NextResponse.json({ status: finished?.status ?? 'unknown', error: finished?.error_message ?? null });
}
