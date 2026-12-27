-- Add covering indexes for foreign keys flagged by Supabase advisors.
-- These indexes do not change RLS policies, permissions, or application data.

create index if not exists conversations_user_id_idx
  on public.conversations (user_id);

create index if not exists elunea_device_commands_user_id_idx
  on public.elunea_device_commands (user_id);

create index if not exists elunea_device_media_device_id_idx
  on public.elunea_device_media (device_id);

create index if not exists elunea_device_media_user_id_idx
  on public.elunea_device_media (user_id);

create index if not exists elunea_device_telemetry_device_id_idx
  on public.elunea_device_telemetry (device_id);

create index if not exists elunea_device_telemetry_user_id_idx
  on public.elunea_device_telemetry (user_id);
