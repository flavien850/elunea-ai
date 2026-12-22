-- Extend the atomic Elunea quota allowlist for fal.ai and Replicate.
-- Additive function replacement only: existing usage tables and counters are preserved.
-- Limits remain request-count safeguards, not monetary spend caps.
create or replace function public.elunea_v13_reserve_usage(
 p_user_id uuid,
 p_provider text,
 p_daily_limit integer,
 p_global_daily_limit integer
)
returns boolean
language plpgsql
security definer
set search_path=public,pg_temp
as $$
declare
 u boolean:=false;
 g boolean:=false;
 d date:=(now() at time zone 'utc')::date;
begin
 if p_provider not in (
  'nvidia','cloudflare','openrouter','groq','sambanova','gemini','cohere','aihorde',
  'openai','anthropic','mistral','deepseek','xai','cerebras','fireworks','together','deepinfra','perplexity',
  'openrouter_paid','huggingface','novita','runway','meshy','elevenlabs','falai','replicate'
 ) or p_daily_limit<1 or p_global_daily_limit<1 then
  return false;
 end if;

 insert into public.elunea_v13_daily_usage(user_id,provider,usage_day,used_calls)
 values(p_user_id,p_provider,d,1)
 on conflict(user_id,provider,usage_day)
 do update set used_calls=elunea_v13_daily_usage.used_calls+1,updated_at=now()
 where elunea_v13_daily_usage.used_calls<p_daily_limit
 returning true into u;

 if not coalesce(u,false) then return false; end if;

 insert into public.elunea_v13_global_usage(provider,usage_day,used_calls)
 values(p_provider,d,1)
 on conflict(provider,usage_day)
 do update set used_calls=elunea_v13_global_usage.used_calls+1,updated_at=now()
 where elunea_v13_global_usage.used_calls<p_global_daily_limit
 returning true into g;

 if not coalesce(g,false) then
  update public.elunea_v13_daily_usage
  set used_calls=greatest(0,used_calls-1),updated_at=now()
  where user_id=p_user_id and provider=p_provider and usage_day=d;
  return false;
 end if;
 return true;
end;
$$;

revoke all on function public.elunea_v13_reserve_usage(uuid,text,integer,integer) from public,anon,authenticated;
grant execute on function public.elunea_v13_reserve_usage(uuid,text,integer,integer) to service_role;
