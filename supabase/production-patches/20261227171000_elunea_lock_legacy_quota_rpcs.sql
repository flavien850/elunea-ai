-- Restrict obsolete quota RPCs to the database owner.
-- Current Elunea clients use ai-gateway-v13 and the server-only
-- elunea_v13_reserve_usage() routine. Keep legacy routines for rollback.

revoke execute on function public.consume_aelys_ai_usage(integer, integer)
  from public, anon, authenticated;

revoke execute on function public.consume_elunea_ai_provider_slot_v10(text)
  from public, anon, authenticated;

revoke execute on function public.consume_elunea_provider_slot_v9(text)
  from public, anon, authenticated;

revoke execute on function public.get_elunea_ai_provider_usage_v10()
  from public, anon, authenticated;

revoke execute on function public.get_elunea_provider_usage_v9()
  from public, anon, authenticated;
