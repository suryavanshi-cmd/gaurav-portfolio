-- Reel Analyzer schema, for the shared "instagram automation" project.
--
-- Two things differ from the standalone version this replaces.
--
-- Names are prefixed `reel_`, matching the `studio_` and `ig_` tables already
-- in this database. Bare `profiles` and `jobs` would be the first names a
-- future app here reaches for.
--
-- Every write has a row-level-security policy, because the app holds no
-- service-role key. It runs as the signed-in user throughout, so RLS is the
-- only thing standing between one account's reels and another's — there is no
-- privileged path that bypasses it.

create table if not exists reel_profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text,
  credits_remaining int not null default 5,
  plan text not null default 'free',
  created_at timestamptz not null default now()
);

do $$ begin
  create type reel_job_status as enum ('queued','fetching','transcribing','analyzing','done','failed');
exception when duplicate_object then null;
end $$;

create table if not exists reel_videos (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references reel_profiles(id) on delete cascade,
  source text not null check (source in ('link','upload')),
  instagram_url text,
  caption text,
  author_handle text,
  like_count bigint,
  comment_count bigint,
  view_count bigint,
  duration_seconds numeric,
  video_storage_path text,
  thumbnail_url text,
  created_at timestamptz not null default now()
);

create table if not exists reel_jobs (
  id uuid primary key default gen_random_uuid(),
  reel_id uuid not null references reel_videos(id) on delete cascade,
  status reel_job_status not null default 'queued',
  error_message text,
  started_at timestamptz,
  finished_at timestamptz
);

create table if not exists reel_transcripts (
  id uuid primary key default gen_random_uuid(),
  reel_id uuid not null references reel_videos(id) on delete cascade,
  full_text text not null,
  segments jsonb,
  language text
);

create table if not exists reel_analyses (
  id uuid primary key default gen_random_uuid(),
  reel_id uuid not null references reel_videos(id) on delete cascade,
  summary text not null,
  hook_analysis text,
  structure_breakdown jsonb,
  tone text,
  target_audience text,
  virality_factors jsonb,
  actionable_takeaways jsonb,
  raw_model_output jsonb,
  model_version text,
  created_at timestamptz not null default now()
);

-- One transcript and one analysis per reel; re-running overwrites rather than
-- accumulating, which is what the upserts rely on.
create unique index if not exists reel_transcripts_reel_id_key on reel_transcripts (reel_id);
create unique index if not exists reel_analyses_reel_id_key on reel_analyses (reel_id);
create index if not exists reel_videos_user_created_idx on reel_videos (user_id, created_at desc);
create index if not exists reel_jobs_reel_id_idx on reel_jobs (reel_id);

alter table reel_profiles enable row level security;
alter table reel_videos enable row level security;
alter table reel_jobs enable row level security;
alter table reel_transcripts enable row level security;
alter table reel_analyses enable row level security;

-- Owned by the signed-in user, checked the same way on read and on write.
create policy "own reel profile" on reel_profiles for select using (auth.uid() = id);

create policy "own reels" on reel_videos for all
  using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- The child tables are reachable only through a reel the caller owns. `for
-- all` covers the pipeline's inserts and status updates; without WITH CHECK an
-- insert would be refused, and without USING an update would be.
create policy "own reel jobs" on reel_jobs for all
  using (exists (select 1 from reel_videos v where v.id = reel_jobs.reel_id and v.user_id = auth.uid()))
  with check (exists (select 1 from reel_videos v where v.id = reel_jobs.reel_id and v.user_id = auth.uid()));

create policy "own reel transcripts" on reel_transcripts for all
  using (exists (select 1 from reel_videos v where v.id = reel_transcripts.reel_id and v.user_id = auth.uid()))
  with check (exists (select 1 from reel_videos v where v.id = reel_transcripts.reel_id and v.user_id = auth.uid()));

create policy "own reel analyses" on reel_analyses for all
  using (exists (select 1 from reel_videos v where v.id = reel_analyses.reel_id and v.user_id = auth.uid()))
  with check (exists (select 1 from reel_videos v where v.id = reel_analyses.reel_id and v.user_id = auth.uid()));
