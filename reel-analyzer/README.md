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
roughly 100MB, and the bucket's own limit is set to 100MB to match.

## Where it lives

The shared **instagram automation** Supabase project, alongside the `studio_`
and `ig_` tables. Names here are prefixed `reel_` to match: bare `profiles` or
`jobs` would be the first names the next app there reaches for.

## No service-role key

The app holds one, and only one, kind of database credential: the signed-in
user's own token. There is no privileged client anywhere in it.

That is what the policies are for. Five tables — `reel_profiles`,
`reel_videos`, `reel_jobs`, `reel_transcripts`, `reel_analyses` — each carry a
policy covering reads *and* writes, scoped through the owning reel. Row-level
security is not a second line of defence here; it is the only one.

Verified against the live project, in a rolled-back transaction: as the owner
every pipeline write succeeds and a credit spends 5 → 4; as a second user the
same tables read back `0, 0, 0, 0`, only their own profile is visible, an
`update` across accounts touches no rows, and spending another user's credit
raises.

Two functions run `security definer`:

- `reel_handle_new_user()` — trigger on `auth.users`, creates the profile with
  five free credits. `execute` revoked from `anon` and `authenticated`.
- `reel_consume_credit(uuid)` — granted to `authenticated`, because the app has
  no privileged path. It refuses any id but `auth.uid()`, and `reel_profiles`
  has no UPDATE policy, so this function is the only way a balance can move.

## Checking a migration

```bash
cd reel-analyzer && ./scripts/check-sql.sh     # needs a local PostgreSQL
```

It applies every migration in filename order to a throwaway server, with
Supabase's `auth`/`storage` schemas and its `anon`/`authenticated` roles
stubbed. A broken migration is only ever caught by a real server — `tsc` and
`next build` have no opinion about SQL. CI runs this on every change here.

## Environment

It adds nothing. `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY` and
`GEMINI_API_KEY` are already set for the contact form and the `/api/ask`
assistant, and this reads the same ones.

The one name that *is* namespaced is `REELS_GEMINI_MODEL`, and that is not
tidiness: `/api/ask` sets `GEMINI_MODEL` to `gemini-2.5-flash`, which the API
has since retired. Reading it here would break every job, silently.
