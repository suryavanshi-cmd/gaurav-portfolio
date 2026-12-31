/**
 * Every credential /reels reads, in one place.
 *
 * All of them are REELS_-namespaced on purpose. This app shares a process with
 * the portfolio, which already reads SUPABASE_URL / SUPABASE_PUBLISHABLE_KEY
 * for the contact form and GEMINI_MODEL for the /api/ask assistant — against
 * a different Supabase project and a different model. Falling back to those
 * bare names, as this module did when it was a standalone app, would have
 * pointed the analyzer at the contact form's database and at a model that has
 * since been retired. Both failures would have been silent.
 *
 * GEMINI_API_KEY is the deliberate exception: one Google account, one key,
 * already a Worker secret for /api/ask.
 */

function first(...values: (string | undefined)[]): string | undefined {
  return values.find((value) => value && value.length > 0);
}

export const supabaseUrl = first(process.env.NEXT_PUBLIC_REELS_SUPABASE_URL);

export const supabaseAnonKey = first(process.env.NEXT_PUBLIC_REELS_SUPABASE_ANON_KEY);

export function requirePublicSupabaseConfig(): { url: string; anonKey: string } {
  if (!supabaseUrl || !supabaseAnonKey) {
    throw new Error(
      'Supabase is not configured. Set NEXT_PUBLIC_REELS_SUPABASE_URL and NEXT_PUBLIC_REELS_SUPABASE_ANON_KEY.',
    );
  }
  return { url: supabaseUrl, anonKey: supabaseAnonKey };
}

/** True when the app can talk to Supabase at all — used to render a setup notice instead of crashing. */
export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey);

export function requireServiceRoleKey(): string {
  const key = process.env.REELS_SUPABASE_SERVICE_ROLE_KEY;
  if (!key) {
    throw new Error('REELS_SUPABASE_SERVICE_ROLE_KEY is not set — the processing route cannot write job state.');
  }
  return key;
}

/**
 * Which transcription path runs: 'gemini' (in-request, works on Vercel),
 * 'assemblyai' (in-request, needs its own key), or 'local' (faster-whisper on
 * your own machine — free, but it cannot run on a serverless deployment).
 *
 * Unset, it picks whichever key is present, preferring Gemini since that key
 * is already needed for the analysis step.
 */
export const transcriptionProvider = (process.env.REELS_TRANSCRIPTION_PROVIDER ?? '').toLowerCase();
export const transcriptionApiKey = process.env.REELS_TRANSCRIPTION_API_KEY;

/** Gemini reads video directly, so this is a general model, not a *-transcribe one. */
export const geminiTranscriptionModel =
  process.env.REELS_GEMINI_MODEL ?? 'gemini-3.8-flash';

export const extractionProvider = (process.env.REELS_EXTRACTION_PROVIDER ?? 'none').toLowerCase();
export const extractionApiKey = process.env.REELS_EXTRACTION_API_KEY;
export const instagramAccountId = process.env.REELS_INSTAGRAM_BUSINESS_ACCOUNT_ID;

/**
 * Which model writes the report: 'claude' or 'gemini'. Left unset, whichever
 * key is present is used, so a deployment with only one of them just works.
 */
export const geminiApiKey = process.env.GEMINI_API_KEY ?? process.env.GOOGLE_API_KEY;
export const geminiModel = process.env.REELS_GEMINI_MODEL ?? 'gemini-3.8-flash';

/**
 * Absolute origin of this deployment. Needed for magic-link redirects and for
 * the ingestion route to call the processing route by URL.
 */
export function siteUrl(): string {
  const explicit = first(process.env.NEXT_PUBLIC_SITE_URL, process.env.SITE_URL);
  if (explicit) return explicit.replace(/\/$/, '');
  if (process.env.VERCEL_PROJECT_PRODUCTION_URL) return `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`;
  if (process.env.VERCEL_URL) return `https://${process.env.VERCEL_URL}`;
  return 'http://localhost:3000';
}

// Re-exported so server modules have one import for configuration.
export { VIDEO_BUCKET, MAX_UPLOAD_BYTES, RATE_LIMIT_PER_HOUR } from './constants';
