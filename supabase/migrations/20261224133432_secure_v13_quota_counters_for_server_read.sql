-- Lock quota counters to server-side reads only.
ALTER TABLE public.elunea_v13_daily_usage ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.elunea_v13_global_usage ENABLE ROW LEVEL SECURITY;

REVOKE ALL PRIVILEGES ON TABLE
  public.elunea_v13_daily_usage,
  public.elunea_v13_global_usage
FROM anon, authenticated, service_role;

GRANT SELECT ON TABLE
  public.elunea_v13_daily_usage,
  public.elunea_v13_global_usage
TO service_role;
