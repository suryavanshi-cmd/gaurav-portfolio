# Reel Analyzer — database and migrations

The app lives in the portfolio, not here. This directory holds only what the
portfolio build has no place for: the Supabase schema, and the script that
proves it applies.

| | |
|---|---|
| Pages | `app/reels/` |
| API routes | `app/api/reels/`, `app/api/jobs/[id]/process/` |
| Library | `lib/reels/` |
| Components | `components/reels/` |
| Live at | `https://www.gauravspace.com/reels` |

It was a standalone Next.js app deployed to Vercel until it moved in here. The
move was not cosmetic: the portfolio deploys to Cloudflare Workers via OpenNext,
and three things did not survive the change of runtime.

**The local faster-whisper worker is gone.** It polled for jobs from a
long-lived process on your own machine. A Worker cannot be one, so the job
would simply never be claimed. Transcription is Gemini (default) or AssemblyAI,
both of which run inside the request.

**The Claude analysis provider is gone.** `@anthropic-ai/sdk` is not small, and
on Workers every unused dependency is weight against the bundle limit. The
provider interface is unchanged, so re-adding it is one file and one line — see
git history.

**Uploads are capped at 90MB, not 200MB.** Workers rejects request bodies over
roughly 100MB, well under the Storage bucket's own limit.

## Schema

Five tables — `profiles`, `reels`, `jobs`, `transcripts`, `analyses` — with RLS
on every one. Reads are scoped to the owner; there are no write policies at all,
because every write goes through the service-role key from a route handler that
has already checked ownership itself.

Two functions run `security definer`, both with `execute` revoked from `anon`
and `authenticated`:

- `handle_new_user()` — trigger on `auth.users`, creates the profile with five
  free credits.
- `consume_credit(uuid)` — decrements atomically and refuses to go below zero,
  so two concurrent jobs cannot overspend a balance.

`claim_transcription_job()` from migration 0005 is no longer called. It leased
jobs to the local worker; it is left in place because dropping a function that
an older deployment might still call buys nothing.

## Checking a migration

```bash
cd reel-analyzer && ./scripts/check-sql.sh     # needs a local PostgreSQL
```

It applies every migration in filename order to a throwaway server, with
Supabase's `auth`/`storage` schemas and its `anon`/`authenticated` roles
stubbed. A broken migration is only ever caught by a real server — `tsc` and
`next build` have no opinion about SQL. CI runs this on every change here.

## Environment

All of it is `REELS_`-namespaced, and the reason is in `../.env.example`: this
app shares a process with the portfolio, which already reads `SUPABASE_URL` for
the contact form and `GEMINI_MODEL` for the `/api/ask` assistant — a different
database and a different model. `GEMINI_API_KEY` is shared deliberately.
