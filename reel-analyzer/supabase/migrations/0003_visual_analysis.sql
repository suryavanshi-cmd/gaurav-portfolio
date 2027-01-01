-- The analyzer used to read only the transcript. Gemini was already watching
-- the video to produce that transcript, and then the footage was thrown away
-- before the analysis call — so an app about short-form video had nothing to
-- say about cuts, pacing, on-screen text or the opening frame.
--
-- The analysis step now receives the video itself. These two columns hold what
-- that makes possible. Per-section visual notes live inside the existing
-- structure_breakdown jsonb and need no column.

alter table reel_analyses add column if not exists visual_hook text;
alter table reel_analyses add column if not exists pacing text;

comment on column reel_analyses.visual_hook is
  'What is on screen in the opening seconds and why it does or does not stop the scroll.';
comment on column reel_analyses.pacing is
  'Cut rhythm and visual energy across the reel, and how it holds attention.';
