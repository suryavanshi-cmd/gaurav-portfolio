-- Signup trigger, credit spending, storage and realtime.

create or replace function public.reel_handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.reel_profiles (id, email) values (new.id, new.email)
  on conflict (id) do nothing;
  return new;
end;
$$;

-- Named for this app. Other apps in this database may add their own trigger on
-- auth.users later; separate names let them coexist.
drop trigger if exists on_auth_user_created_reels on auth.users;
create trigger on_auth_user_created_reels
  after insert on auth.users
  for each row execute function public.reel_handle_new_user();

/*
  Atomic credit spend, returning the remaining balance or null when there was
  none left.

  security definer matters more here than it did with a service-role key in
  play: reel_profiles has no UPDATE policy, so this function is the only way a
  balance can move. A caller cannot simply set their own credits back to five.
  The guard in the UPDATE is what keeps two concurrent jobs from overspending.
*/
create or replace function public.reel_consume_credit(p_user_id uuid)
returns int language plpgsql security definer set search_path = public as $$
declare remaining int;
begin
  -- Spend only your own credit, whatever id is passed in.
  if p_user_id is distinct from auth.uid() then
    raise exception 'can only spend your own credits';
  end if;

  update public.reel_profiles
     set credits_remaining = credits_remaining - 1
   where id = p_user_id and credits_remaining > 0
  returning credits_remaining into remaining;

  return remaining;
end;
$$;

revoke all on function public.reel_handle_new_user() from public, anon, authenticated;
revoke all on function public.reel_consume_credit(uuid) from public, anon;
-- The app runs as the signed-in user and has no privileged path, so this grant
-- is required. The auth.uid() check above is what makes it safe.
grant execute on function public.reel_consume_credit(uuid) to authenticated;

-- Private bucket; the app hands out short-lived signed URLs rather than
-- serving from it. Named to match studio-private-inputs and ig-slides.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('reel-videos', 'reel-videos', false, 104857600,
        array['video/mp4','video/quicktime','video/webm','video/x-m4v'])
on conflict (id) do update
  set file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

-- Objects are namespaced reel-videos/<uid>/<reel-id>.mp4, so the first path
-- segment is the owner.
drop policy if exists "own reel videos read" on storage.objects;
create policy "own reel videos read" on storage.objects for select
  using (bucket_id = 'reel-videos' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "own reel videos write" on storage.objects;
create policy "own reel videos write" on storage.objects for insert
  with check (bucket_id = 'reel-videos' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "own reel videos update" on storage.objects;
create policy "own reel videos update" on storage.objects for update
  using (bucket_id = 'reel-videos' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "own reel videos delete" on storage.objects;
create policy "own reel videos delete" on storage.objects for delete
  using (bucket_id = 'reel-videos' and (storage.foldername(name))[1] = auth.uid()::text);

-- The status page watches this table instead of polling. RLS applies to the
-- stream too, so a subscriber only ever sees their own job.
do $$ begin
  alter publication supabase_realtime add table reel_jobs;
exception when duplicate_object then null;
end $$;
