/** Values shared by server and client code — no environment access, so this is safe to import into a client component. */

export const VIDEO_BUCKET = 'reel-videos';

/*
  Cloudflare Workers rejects request bodies over roughly 100MB, so the app's
  ceiling sits below that rather than at the Storage bucket's 200MB. A reel is
  normally 5-25MB, so this is not a practical limit — but a file over it must
  fail here with a readable message instead of dying in the runtime.
*/
export const MAX_UPLOAD_BYTES = 90 * 1024 * 1024;

/** Jobs one user may create per hour, independent of credits. */
export const RATE_LIMIT_PER_HOUR = 10;
