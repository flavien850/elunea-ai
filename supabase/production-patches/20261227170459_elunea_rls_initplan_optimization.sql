-- Evaluate auth.uid() once per statement instead of once per candidate row.
-- Keep the same authenticated role, command scope, and user_id equality predicate.

alter policy "Users read their own AI usage"
  on public.aelys_ai_usage
  using ((select auth.uid()) = user_id);

alter policy "Users manage their own conversation tombstones"
  on public.conversation_tombstones
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

alter policy "Users can create their conversations"
  on public.conversations
  with check ((select auth.uid()) = user_id);

alter policy "Users can delete their conversations"
  on public.conversations
  using ((select auth.uid()) = user_id);

alter policy "Users can read their conversations"
  on public.conversations
  using ((select auth.uid()) = user_id);

alter policy "Users can update their conversations"
  on public.conversations
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

alter policy elunea_device_commands_owner_read
  on public.elunea_device_commands
  using ((select auth.uid()) = user_id);

alter policy elunea_device_media_owner_read
  on public.elunea_device_media
  using ((select auth.uid()) = user_id);

alter policy elunea_device_telemetry_owner_read
  on public.elunea_device_telemetry
  using ((select auth.uid()) = user_id);

alter policy elunea_devices_owner_read
  on public.elunea_devices
  using ((select auth.uid()) = user_id);

alter policy "Users manage their own Aelys workspace"
  on public.user_workspaces
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
