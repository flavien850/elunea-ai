-- Add Tavily's no-card free web-search route to the Elunea server quota allow-list.
-- The Edge Function still requires a server-side key and explicit free-tier attestations.

CREATE OR REPLACE FUNCTION public.elunea_v13_reserve_usage(
  p_user_id uuid,
  p_provider text,
  p_daily_limit integer,
  p_global_daily_limit integer
)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
  u boolean := false;
  g boolean := false;
  d date := (now() at time zone 'utc')::date;
BEGIN
  IF p_provider NOT IN (
    'nvidia','cloudflare','openrouter','groq','sambanova','gemini','cohere','aihorde',
    'openai','anthropic','mistral','deepseek','xai','cerebras','fireworks','together','deepinfra','perplexity',
    'openrouter_paid','huggingface','novita','runway','meshy','elevenlabs','falai','replicate','tavily'
  ) OR p_daily_limit < 1 OR p_global_daily_limit < 1 THEN
    RETURN false;
  END IF;

  INSERT INTO public.elunea_v13_daily_usage(user_id, provider, usage_day, used_calls)
  VALUES (p_user_id, p_provider, d, 1)
  ON CONFLICT (user_id, provider, usage_day)
  DO UPDATE SET
    used_calls = public.elunea_v13_daily_usage.used_calls + 1,
    updated_at = now()
  WHERE public.elunea_v13_daily_usage.used_calls < p_daily_limit
  RETURNING true INTO u;

  IF NOT coalesce(u, false) THEN
    RETURN false;
  END IF;

  INSERT INTO public.elunea_v13_global_usage(provider, usage_day, used_calls)
  VALUES (p_provider, d, 1)
  ON CONFLICT (provider, usage_day)
  DO UPDATE SET
    used_calls = public.elunea_v13_global_usage.used_calls + 1,
    updated_at = now()
  WHERE public.elunea_v13_global_usage.used_calls < p_global_daily_limit
  RETURNING true INTO g;

  IF NOT coalesce(g, false) THEN
    UPDATE public.elunea_v13_daily_usage
    SET used_calls = greatest(0, used_calls - 1), updated_at = now()
    WHERE user_id = p_user_id AND provider = p_provider AND usage_day = d;
    RETURN false;
  END IF;

  RETURN true;
END;
$function$;
