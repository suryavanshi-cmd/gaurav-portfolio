/**
 * Configuration for /reels.
 *
 * Deliberately no variables of its own. The analyzer shares the portfolio's
 * Supabase project and reads exactly the names the contact form already reads,
 * in the same order, so deploying it adds no secret to the Worker.
 *
 * There is no service-role key anywhere in this app. Every database write goes
 * through the signed-in user's own token and is checked by row-level security,
 * which is why the schema carries a write policy for each table rather than
 * relying on a privileged client to bypass them.
 */

function first(...values: (string | undefined)[]): string | undefined {
  return values.find((value) => value && value.length > 0);
}

/** Server-side only. The browser gets these as props — see SupabaseProvider. */
export const supabaseUrl = first(
  process.env.SUPABASE_URL,
  process.env.NEXT_PUBLIC_SUPABASE_URL,
);

export const supabaseAnonKey = first(
  process.env.SUPABASE_PUBLISHABLE_KEY,
  process.env.SUPABASE_ANON_KEY,
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
);

/** True when the app can reach Supabase — used to show a setup notice, not crash. */
export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey);

export function requireSupabaseConfig(): { url: string; anonKey: string } {
  if (!supabaseUrl || !supabaseAnonKey) {
    throw new Error('Supabase is not configured. Set SUPABASE_URL and SUPABASE_PUBLISHABLE_KEY.');
  }
  return { url: supabaseUrl, anonKey: supabaseAnonKey };
}

/**
 * Transcription: `gemini` reads the .mp4 directly and needs no key of its own
 * beyond GEMINI_API_KEY, which the portfolio's /api/ask already sets.
 */
export const transcriptionProvider = (process.env.REELS_TRANSCRIPTION_PROVIDER ?? '').toLowerCase();
export const transcriptionApiKey = process.env.REELS_TRANSCRIPTION_API_KEY;

/*
  Model names are namespaced even though the key is shared: /api/ask sets
  GEMINI_MODEL to gemini-2.5-flash, which the API has since retired. Reading
  that here would break every job, silently.
*/
export const geminiApiKey = process.env.GEMINI_API_KEY;
export const geminiModel = process.env.REELS_GEMINI_MODEL ?? 'gemini-3.8-flash';
export const geminiTranscriptionModel = process.env.REELS_GEMINI_MODEL ?? 'gemini-3.8-flash';

/** Link ingestion is off unless a token is present; uploads are the main path. */
export const extractionProvider = (process.env.REELS_EXTRACTION_PROVIDER ?? 'none').toLowerCase();
export const extractionApiKey = process.env.REELS_EXTRACTION_API_KEY;
export const instagramAccountId = process.env.REELS_INSTAGRAM_BUSINESS_ACCOUNT_ID;

export { VIDEO_BUCKET, MAX_UPLOAD_BYTES, RATE_LIMIT_PER_HOUR } from './constants';
