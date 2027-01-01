import { createUserClient } from '@/lib/reels/supabase/server';
import { VIDEO_BUCKET } from '@/lib/reels/env';
import { getExtractionProvider, ExtractionError, UPLOAD_INSTEAD } from '@/lib/reels/providers/extraction';
import {
  getTranscriptionProvider,
  TranscriptionError,
  type TranscriptSegment,
} from '@/lib/reels/providers/transcription';
import { AnalysisError, analyseReel } from '@/lib/reels/providers/analysis';
import { fetchVideo, type VideoBytes } from '@/lib/reels/providers/video';
import type { JobRow, JobStatus, ReelRow } from '@/lib/reels/types/database';

/* The signed-in user's own client. Named for what it is: there is no
   privileged client in this app. */
type Db = ReturnType<typeof createUserClient>;

/** Signed URLs are handed to a third party, so they are short-lived by design. */
const SIGNED_URL_TTL_SECONDS = 60 * 30;

async function setStatus(
  db: Db,
  jobId: string,
  status: JobStatus,
  extra: Partial<Pick<JobRow, 'error_message' | 'started_at' | 'finished_at'>> = {},
) {
  await db.from('reel_jobs').update({ status, ...extra }).eq('id', jobId);
}

async function loadJobAndReel(db: Db, jobId: string) {
  const { data: job, error: jobError } = await db.from('reel_jobs').select('*').eq('id', jobId).single();
  if (jobError || !job) throw new Error('job not found');

  const { data: reel, error: reelError } = await db
    .from('reel_videos')
    .select('*')
    .eq('id', job.reel_id)
    .single();
  if (reelError || !reel) throw new Error('reel not found');

  return { job: job as JobRow, reel: reel as ReelRow };
}

/**
 * The whole pipeline, in one long-running request: fetch (link reels only),
 * transcribe, analyse. Each stage writes its status first, so a Realtime
 * subscriber sees the step change before the work for it starts.
 *
 * When the transcription provider is the local worker, this returns after the
 * `transcribing` write and the worker resumes at `runAnalysisStage`.
 */
export async function runJob(jobId: string, accessToken: string): Promise<void> {
  const db = createUserClient(accessToken);

  try {
    const { reel } = await loadJobAndReel(db, jobId);

    await setStatus(db, jobId, 'fetching', { started_at: new Date().toISOString(), error_message: null });

    const storagePath = reel.video_storage_path ?? (await fetchLinkReel(db, reel));

    await setStatus(db, jobId, 'transcribing');

    const provider = getTranscriptionProvider();
    if (!provider) {
      throw new TranscriptionError(
        'no transcription provider is configured on this deployment — set GEMINI_API_KEY',
      );
    }

    // Fetched once here and handed to both stages. Transcription and analysis
    // both need the footage, and downloading it twice would double the wait.
    const signedUrl = await createSignedUrl(db, storagePath);
    const video = await fetchVideo(signedUrl);

    const result = await provider.transcribe(signedUrl, video);

    await saveTranscript(db, reel.id, result.fullText, result.segments, result.language);

    if (result.durationSeconds && !reel.duration_seconds) {
      await db.from('reel_videos').update({ duration_seconds: result.durationSeconds }).eq('id', reel.id);
    }

    await runAnalysisStage(jobId, accessToken, video);
  } catch (error) {
    await failJob(jobId, accessToken, error);
  }
}

/**
 * Analysis. Separate from runJob so a job that already has a transcript can be
 * re-analysed without transcribing again.
 *
 * `video` is passed in by runJob, which has it in memory already; called on its
 * own, this re-fetches it, because an analysis without the footage can only
 * describe what was said.
 */
export async function runAnalysisStage(
  jobId: string,
  accessToken: string,
  video?: VideoBytes,
): Promise<void> {
  const db = createUserClient(accessToken);

  try {
    const { reel } = await loadJobAndReel(db, jobId);

    await setStatus(db, jobId, 'analyzing');

    const { data: transcript } = await db
      .from('reel_transcripts')
      .select('*')
      .eq('reel_id', reel.id)
      .maybeSingle();

    if (!transcript) throw new AnalysisError('there is no transcript to analyse');

    const footage =
      video ??
      (reel.video_storage_path ? await fetchVideo(await createSignedUrl(db, reel.video_storage_path)) : undefined);

    const { analysis, modelVersion, raw } = await analyseReel({
      video: footage,
      transcript: transcript.full_text,
      segments: (transcript.segments as TranscriptSegment[] | null) ?? [],
      caption: reel.caption,
      authorHandle: reel.author_handle,
      likeCount: reel.like_count,
      commentCount: reel.comment_count,
      viewCount: reel.view_count,
      durationSeconds: reel.duration_seconds,
    });

    const { error } = await db.from('reel_analyses').upsert(
      {
        reel_id: reel.id,
        summary: analysis.summary,
        hook_analysis: analysis.hook_analysis,
        visual_hook: analysis.visual_hook ?? null,
        pacing: analysis.pacing ?? null,
        structure_breakdown: analysis.structure_breakdown,
        tone: analysis.tone,
        target_audience: analysis.target_audience,
        virality_factors: analysis.virality_factors,
        actionable_takeaways: analysis.actionable_takeaways,
        raw_model_output: raw as never,
        model_version: modelVersion,
      },
      { onConflict: 'reel_id' },
    );
    if (error) throw new AnalysisError(`could not save the analysis: ${error.message}`);

    // Credit is spent on a completed analysis, not on job creation — a job that
    // fails halfway costs the user nothing.
    // Spends one credit; the function refuses any id but the caller's own.
    await db.rpc('reel_consume_credit', { p_user_id: reel.user_id });

    await setStatus(db, jobId, 'done', { finished_at: new Date().toISOString(), error_message: null });
  } catch (error) {
    await failJob(jobId, accessToken, error);
  }
}

/**
 * Link path. Resolves the reel through the extraction provider, then copies the
 * video into Storage so that every downstream step works the same way whichever
 * way the reel arrived.
 */
async function fetchLinkReel(db: Db, reel: ReelRow): Promise<string> {
  if (!reel.instagram_url) {
    throw new ExtractionError(`this reel has no link and no uploaded file — ${UPLOAD_INSTEAD}`);
  }

  const provider = getExtractionProvider();
  if (!provider) {
    throw new ExtractionError(
      `link fetching is not configured on this deployment — ${UPLOAD_INSTEAD}`,
    );
  }

  const extracted = await provider.extract(reel.instagram_url);

  const response = await fetch(extracted.videoUrl);
  if (!response.ok) {
    throw new ExtractionError(`the video file could not be downloaded (${response.status}) — ${UPLOAD_INSTEAD}`);
  }
  const bytes = new Uint8Array(await response.arrayBuffer());

  const path = `${reel.user_id}/${reel.id}.mp4`;
  const { error } = await db.storage
    .from(VIDEO_BUCKET)
    .upload(path, bytes, { contentType: 'video/mp4', upsert: true });
  if (error) throw new ExtractionError(`the video could not be stored: ${error.message}`);

  await db
    .from('reel_videos')
    .update({
      video_storage_path: path,
      caption: extracted.caption,
      author_handle: extracted.authorHandle,
      like_count: extracted.likeCount,
      comment_count: extracted.commentCount,
      view_count: extracted.viewCount,
      duration_seconds: extracted.durationSeconds,
      thumbnail_url: extracted.thumbnailUrl,
    })
    .eq('id', reel.id);

  return path;
}

export async function createSignedUrl(db: Db, path: string): Promise<string> {
  const { data, error } = await db.storage.from(VIDEO_BUCKET).createSignedUrl(path, SIGNED_URL_TTL_SECONDS);
  if (error || !data) throw new Error(`could not sign the video URL: ${error?.message ?? 'unknown error'}`);
  return data.signedUrl;
}

async function saveTranscript(
  db: Db,
  reelId: string,
  fullText: string,
  segments: TranscriptSegment[],
  language: string | null,
) {
  const { error } = await db
    .from('reel_transcripts')
    .upsert({ reel_id: reelId, full_text: fullText, segments, language }, { onConflict: 'reel_id' });
  if (error) throw new TranscriptionError(`could not save the transcript: ${error.message}`);
}

/**
 * Every failure ends here. It takes the token too: by the time a job fails the
 * request is long gone, and without it this could not write the error the
 * status page shows.
 *
 * Every failure ends here. The message is written for the person reading the
 * status page, so it says what to do next rather than naming an internal step.
 */
async function failJob(jobId: string, accessToken: string, error: unknown): Promise<void> {
  const db = createUserClient(accessToken);
  const message =
    error instanceof ExtractionError || error instanceof TranscriptionError || error instanceof AnalysisError
      ? error.message
      : error instanceof Error
        ? error.message
        : 'something went wrong while processing this reel';

  console.error(`[job ${jobId}] failed:`, error);

  await db
    .from('reel_jobs')
    .update({ status: 'failed', error_message: message, finished_at: new Date().toISOString() })
    .eq('id', jobId);
}
