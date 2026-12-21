-- Elunea V14: private user library for saved creations and uploaded media.
create table if not exists public.aelys_creations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null check (char_length(title) between 1 and 200),
  kind text not null default 'file' check (kind in ('image','video','audio','pdf','html','code','model','file')),
  storage_path text unique,
  content text,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index if not exists aelys_creations_owner_date_idx on public.aelys_creations(user_id, created_at desc);
alter table public.aelys_creations enable row level security;
drop policy if exists aelys_creations_owner_select on public.aelys_creations;
create policy aelys_creations_owner_select on public.aelys_creations
  for select to authenticated using ((select auth.uid()) = user_id);
drop policy if exists aelys_creations_owner_insert on public.aelys_creations;
create policy aelys_creations_owner_insert on public.aelys_creations
  for insert to authenticated with check ((select auth.uid()) = user_id);
drop policy if exists aelys_creations_owner_update on public.aelys_creations;
create policy aelys_creations_owner_update on public.aelys_creations
  for update to authenticated using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
drop policy if exists aelys_creations_owner_delete on public.aelys_creations;
create policy aelys_creations_owner_delete on public.aelys_creations
  for delete to authenticated using ((select auth.uid()) = user_id);
grant select, insert, update, delete on public.aelys_creations to authenticated;
grant all on public.aelys_creations to service_role;

insert into storage.buckets(id, name, public, file_size_limit)
values ('aelys-creations', 'aelys-creations', false, 26214400)
on conflict (id) do update set public = false, file_size_limit = 26214400;
drop policy if exists elunea_creations_storage_select on storage.objects;
create policy elunea_creations_storage_select on storage.objects
  for select to authenticated using (
    bucket_id = 'aelys-creations' and (storage.foldername(name))[1] = (select auth.uid())::text
  );
drop policy if exists elunea_creations_storage_insert on storage.objects;
create policy elunea_creations_storage_insert on storage.objects
  for insert to authenticated with check (
    bucket_id = 'aelys-creations' and (storage.foldername(name))[1] = (select auth.uid())::text
  );
drop policy if exists elunea_creations_storage_update on storage.objects;
create policy elunea_creations_storage_update on storage.objects
  for update to authenticated using (
    bucket_id = 'aelys-creations' and (storage.foldername(name))[1] = (select auth.uid())::text
  ) with check (
    bucket_id = 'aelys-creations' and (storage.foldername(name))[1] = (select auth.uid())::text
  );
drop policy if exists elunea_creations_storage_delete on storage.objects;
create policy elunea_creations_storage_delete on storage.objects
  for delete to authenticated using (
    bucket_id = 'aelys-creations' and (storage.foldername(name))[1] = (select auth.uid())::text
  );
