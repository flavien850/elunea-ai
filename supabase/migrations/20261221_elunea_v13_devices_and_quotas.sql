-- Elunea V13 device tables and atomic daily provider quotas.
create table if not exists public.elunea_v13_daily_usage (
 user_id uuid not null references auth.users(id) on delete cascade,
 provider text not null,
 usage_day date not null,
 used_calls integer not null default 0 check (used_calls >= 0),
 updated_at timestamptz not null default now(),
 primary key(user_id,provider,usage_day)
);
create table if not exists public.elunea_v13_global_usage (
 provider text not null,
 usage_day date not null,
 used_calls integer not null default 0 check (used_calls >= 0),
 updated_at timestamptz not null default now(),
 primary key(provider,usage_day)
);
alter table public.elunea_v13_daily_usage enable row level security;
alter table public.elunea_v13_global_usage enable row level security;
drop function if exists public.elunea_v13_reserve_usage(uuid,text,integer,integer);
create or replace function public.elunea_v13_reserve_usage(p_user_id uuid,p_provider text,p_daily_limit integer,p_global_daily_limit integer)
returns boolean language plpgsql security definer set search_path=public,pg_temp as $$
declare u boolean:=false; g boolean:=false; d date:=(now() at time zone 'utc')::date;
begin
 if p_provider not in ('nvidia','cloudflare','openrouter','groq','sambanova','gemini','cohere','aihorde') or p_daily_limit<1 or p_global_daily_limit<1 then return false; end if;
 insert into public.elunea_v13_daily_usage(user_id,provider,usage_day,used_calls) values(p_user_id,p_provider,d,1)
 on conflict(user_id,provider,usage_day) do update set used_calls=elunea_v13_daily_usage.used_calls+1,updated_at=now()
 where elunea_v13_daily_usage.used_calls<p_daily_limit returning true into u;
 if not coalesce(u,false) then return false; end if;
 insert into public.elunea_v13_global_usage(provider,usage_day,used_calls) values(p_provider,d,1)
 on conflict(provider,usage_day) do update set used_calls=elunea_v13_global_usage.used_calls+1,updated_at=now()
 where elunea_v13_global_usage.used_calls<p_global_daily_limit returning true into g;
 if not coalesce(g,false) then
  update public.elunea_v13_daily_usage set used_calls=greatest(0,used_calls-1),updated_at=now() where user_id=p_user_id and provider=p_provider and usage_day=d;
  return false;
 end if;
 return true;
end; $$;
revoke all on function public.elunea_v13_reserve_usage(uuid,text,integer,integer) from public,anon,authenticated;
grant execute on function public.elunea_v13_reserve_usage(uuid,text,integer,integer) to service_role;

create table if not exists public.elunea_devices(
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null references auth.users(id) on delete cascade,
 name text not null check(char_length(name) between 1 and 80),
 board_type text not null check(board_type in ('esp32','esp32-s3','esp32-c3','esp32-cam')),
 token_hash text not null unique,
 enabled boolean not null default true,
 metadata jsonb not null default '{}'::jsonb,
 last_seen_at timestamptz,
 created_at timestamptz not null default now()
);
create index if not exists elunea_devices_owner_idx on public.elunea_devices(user_id,created_at desc);
create table if not exists public.elunea_device_commands(
 id uuid primary key default gen_random_uuid(),
 device_id uuid not null references public.elunea_devices(id) on delete cascade,
 user_id uuid not null references auth.users(id) on delete cascade,
 command jsonb not null,
 status text not null default 'pending' check(status in ('pending','sent','executed','failed','expired')),
 result jsonb,
 created_at timestamptz not null default now(),
 expires_at timestamptz not null default (now()+interval '30 seconds'),
 completed_at timestamptz
);
create index if not exists elunea_device_pending_idx on public.elunea_device_commands(device_id,status,created_at);
create table if not exists public.elunea_device_telemetry(
 id uuid primary key default gen_random_uuid(),
 device_id uuid not null references public.elunea_devices(id) on delete cascade,
 user_id uuid not null references auth.users(id) on delete cascade,
 payload jsonb not null,
 created_at timestamptz not null default now()
);
create table if not exists public.elunea_device_media(
 id uuid primary key default gen_random_uuid(),
 device_id uuid not null references public.elunea_devices(id) on delete cascade,
 user_id uuid not null references auth.users(id) on delete cascade,
 storage_path text not null unique,
 created_at timestamptz not null default now()
);
alter table public.elunea_devices enable row level security;
alter table public.elunea_device_commands enable row level security;
alter table public.elunea_device_telemetry enable row level security;
alter table public.elunea_device_media enable row level security;
drop policy if exists elunea_devices_owner_read on public.elunea_devices;
create policy elunea_devices_owner_read on public.elunea_devices for select to authenticated using(auth.uid()=user_id);
drop policy if exists elunea_device_commands_owner_read on public.elunea_device_commands;
create policy elunea_device_commands_owner_read on public.elunea_device_commands for select to authenticated using(auth.uid()=user_id);
drop policy if exists elunea_device_telemetry_owner_read on public.elunea_device_telemetry;
create policy elunea_device_telemetry_owner_read on public.elunea_device_telemetry for select to authenticated using(auth.uid()=user_id);
drop policy if exists elunea_device_media_owner_read on public.elunea_device_media;
create policy elunea_device_media_owner_read on public.elunea_device_media for select to authenticated using(auth.uid()=user_id);
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('elunea-device-media','elunea-device-media',false,1572864,array['image/jpeg'])
on conflict(id) do update set public=false,file_size_limit=1572864,allowed_mime_types=array['image/jpeg'];
