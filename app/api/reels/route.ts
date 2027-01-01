import { after, NextResponse } from 'next/server';
import type { SupabaseClient } from '@supabase/supabase-js';
import { createClient } from '@/lib/reels/supabase/server';
import { checkCanCreateJob } from '@/lib/reels/guards';
import { runJob } from '@/lib/reels/pipeline';
import { MAX_UPLOAD_BYTES, VIDEO_BUCKET, isSupabaseConfigured } from '@/lib/reels/env';
import { parseShortcode } from '@/lib/reels/providers/extraction';

// Ingestion hands off to runJob via after(), so this route carries the same
// budget as the processing route.
// Runs on Cloudflare Workers via OpenNext, where Vercel's maxDuration has no
// meaning: the pipeline is I/O-bound (Supabase, Gemini), so it is the Worker's
// CPU budget that matters, not wall-clock.
export const runtime = 'nodejs';

const ALLOWED_TYPES = new Set(['video/mp4', 'video/quicktime', 'video/webm', 'video/x-m4v']);

/**
 * POST /api/reels
 *
 * Accepts either { url } as JSON or a `file` in a multipart body — the two
 * ingestion paths are peers, and both end in the same reel + job pair.
 */
export async function POST(request: Request) {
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

  if (!user) {
    return NextResponse.json({ error: 'sign in first' }, { status: 401 });
  }

  // after() runs past the response, where this request's cookies no longer
  // exist. The pipeline gets the token so its writes stay this user's.
  const {
    data: { session },
  } = await supabase.auth.getSession();
  if (!session) {
    return NextResponse.json({ error: 'sign in first' }, { status: 401 });
  }

  const guard = await checkCanCreateJob(supabase, user.id);
  if (!guard.ok) {
    return NextResponse.json({ error: guard.message }, { status: guard.status });
  }

  const contentType = request.headers.get('content-type') ?? '';

  try {
    const created = contentType.includes('multipart/form-data')
      ? await createFromUpload(supabase, user.id, await request.formData())
      : await createFromLink(supabase, user.id, await request.json());

    if ('error' in created) {
      return NextResponse.json({ error: created.error }, { status: created.status });
    }

    // Runs after the response is flushed, so the caller gets its job id
    // immediately and the status page can subscribe before the first step lands.
    after(() => runJob(created.jobId, session.access_token));

    return NextResponse.json({ reelId: created.reelId, jobId: created.jobId }, { status: 201 });
  } catch (error) {
    console.error('[POST /api/reels]', error);
    return NextResponse.json({ error: 'could not start this job' }, { status: 500 });
  }
}

type Created = { reelId: string; jobId: string };
type Failed = { error: string; status: number };

async function createFromLink(
  supabase: SupabaseClient,
  userId: string,
  body: unknown,
): Promise<Created | Failed> {
  const url = typeof body === 'object' && body && 'url' in body ? String((body as { url: unknown }).url) : '';

  if (!url) return { error: 'paste an Instagram reel link, or upload the video file', status: 400 };
  if (!parseShortcode(url)) {
    return { error: "that doesn't look like an Instagram reel link", status: 400 };
  }

  const { data: reel, error } = await supabase
    .from('reel_videos')
    .insert({ user_id: userId, source: 'link', instagram_url: url })
    .select('id')
    .single();

  if (error || !reel) return { error: 'could not save this reel', status: 500 };

  return withJob(supabase, reel.id);
}

async function createFromUpload(
  supabase: SupabaseClient,
  userId: string,
  form: FormData,
): Promise<Created | Failed> {
  const file = form.get('file');

  if (!(file instanceof File)) return { error: 'attach a video file', status: 400 };
  if (file.size === 0) return { error: 'that file is empty', status: 400 };
  if (file.size > MAX_UPLOAD_BYTES) {
    return { error: `that file is larger than ${Math.round(MAX_UPLOAD_BYTES / 1024 / 1024)}MB`, status: 413 };
  }
  if (file.type && !ALLOWED_TYPES.has(file.type)) {
    return { error: 'upload an .mp4, .mov or .webm video', status: 415 };
  }

  const { data: reel, error } = await supabase
    .from('reel_videos')
    .insert({ user_id: userId, source: 'upload' })
    .select('id')
    .single();

  if (error || !reel) return { error: 'could not save this reel', status: 500 };

  const path = `${userId}/${reel.id}.mp4`;
  const { error: uploadError } = await supabase.storage
    .from(VIDEO_BUCKET)
    .upload(path, new Uint8Array(await file.arrayBuffer()), {
      contentType: file.type || 'video/mp4',
      upsert: true,
    });

  if (uploadError) {
    // Nothing downstream can run without the file, so don't leave a reel behind.
    await supabase.from('reel_videos').delete().eq('id', reel.id);
    return { error: `could not store that video: ${uploadError.message}`, status: 500 };
  }

  await supabase.from('reel_videos').update({ video_storage_path: path }).eq('id', reel.id);

  return withJob(supabase, reel.id);
}

async function withJob(
  supabase: SupabaseClient,
  reelId: string,
): Promise<Created | Failed> {
  const { data: job, error } = await supabase.from('reel_jobs').insert({ reel_id: reelId }).select('id').single();
  if (error || !job) return { error: 'could not queue this job', status: 500 };
  return { reelId, jobId: job.id };
}
