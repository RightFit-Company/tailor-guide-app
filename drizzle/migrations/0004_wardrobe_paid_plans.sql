CREATE TABLE public.subscriptions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  stripe_subscription_id text NOT NULL UNIQUE,
  stripe_customer_id text NOT NULL,
  product_id text NOT NULL,
  price_id text NOT NULL,
  status text NOT NULL DEFAULT 'active',
  current_period_start timestamptz,
  current_period_end timestamptz,
  cancel_at_period_end boolean NOT NULL DEFAULT false,
  environment text NOT NULL DEFAULT 'sandbox',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT subscriptions_environment_check CHECK (environment IN ('sandbox', 'live'))
);

GRANT SELECT ON public.subscriptions TO authenticated;
GRANT ALL ON public.subscriptions TO service_role;
ALTER TABLE public.subscriptions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Own subscription read" ON public.subscriptions
  FOR SELECT TO authenticated
  USING ((select auth.uid()) = user_id);

CREATE TABLE public.tryon_usage (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  environment text NOT NULL DEFAULT 'sandbox',
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT tryon_usage_environment_check CHECK (environment IN ('sandbox', 'live'))
);

GRANT SELECT ON public.tryon_usage TO authenticated;
GRANT ALL ON public.tryon_usage TO service_role;
ALTER TABLE public.tryon_usage ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Own tryon usage read" ON public.tryon_usage
  FOR SELECT TO authenticated
  USING ((select auth.uid()) = user_id);

ALTER TABLE public.wardrobe_items
  ADD COLUMN environment text NOT NULL DEFAULT 'live';
ALTER TABLE public.wardrobe_items
  ADD CONSTRAINT wardrobe_items_environment_check CHECK (environment IN ('sandbox', 'live'));

CREATE INDEX subscriptions_user_env_created_idx ON public.subscriptions (user_id, environment, created_at DESC);
CREATE INDEX tryon_usage_user_env_created_idx ON public.tryon_usage (user_id, environment, created_at DESC);
CREATE INDEX wardrobe_items_user_env_created_idx ON public.wardrobe_items (user_id, environment, created_at DESC);

CREATE OR REPLACE FUNCTION public.wardrobe_subscription_plan(user_uuid uuid, check_env text)
RETURNS text
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT COALESCE((
    SELECT CASE s.price_id
      WHEN 'wardrobe_plus_monthly' THEN 'plus'
      WHEN 'wardrobe_pro_monthly' THEN 'pro'
      ELSE 'free'
    END
    FROM public.subscriptions s
    WHERE s.user_id = user_uuid
      AND s.environment = check_env
      AND (
        (s.status IN ('active', 'trialing', 'past_due') AND (s.current_period_end IS NULL OR s.current_period_end > now()))
        OR (s.status = 'canceled' AND s.current_period_end > now())
      )
    ORDER BY s.created_at DESC
    LIMIT 1
  ), 'free');
$$;

CREATE OR REPLACE FUNCTION public.wardrobe_allowance(user_uuid uuid, check_env text)
RETURNS TABLE(plan text, item_limit integer, tryon_limit integer, items_used integer, tryons_used integer)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  plan_name text;
  day_start timestamptz;
BEGIN
  IF auth.uid() IS DISTINCT FROM user_uuid AND COALESCE(auth.role(), '') <> 'service_role' THEN
    RAISE EXCEPTION 'Not allowed';
  END IF;
  IF check_env NOT IN ('sandbox', 'live') THEN
    RAISE EXCEPTION 'Invalid environment';
  END IF;

  plan_name := public.wardrobe_subscription_plan(user_uuid, check_env);
  day_start := (date_trunc('day', now() AT TIME ZONE 'Europe/London') AT TIME ZONE 'Europe/London');

  SELECT count(*)::integer INTO items_used
    FROM public.wardrobe_items
    WHERE user_id = user_uuid AND environment = check_env AND created_at >= day_start;
  SELECT count(*)::integer INTO tryons_used
    FROM public.tryon_usage
    WHERE user_id = user_uuid AND environment = check_env AND created_at >= day_start;

  plan := plan_name;
  item_limit := CASE plan_name WHEN 'plus' THEN 15 WHEN 'pro' THEN 20 ELSE 3 END;
  tryon_limit := CASE plan_name WHEN 'plus' THEN 10 WHEN 'pro' THEN 20 ELSE 1 END;
  RETURN NEXT;
END;
$$;

CREATE OR REPLACE FUNCTION public.consume_tryon(user_uuid uuid, check_env text)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  allowance_record record;
BEGIN
  IF auth.uid() IS DISTINCT FROM user_uuid AND COALESCE(auth.role(), '') <> 'service_role' THEN
    RAISE EXCEPTION 'Not allowed';
  END IF;
  PERFORM pg_advisory_xact_lock(hashtextextended(user_uuid::text, 0));
  SELECT a.tryon_limit, a.tryons_used INTO allowance_record
    FROM public.wardrobe_allowance(user_uuid, check_env) a;
  IF allowance_record.tryons_used >= allowance_record.tryon_limit THEN
    RAISE EXCEPTION 'You have used all % try-on photos for today. Upgrade for more or come back tomorrow.', allowance_record.tryon_limit;
  END IF;
  INSERT INTO public.tryon_usage (user_id, environment) VALUES (user_uuid, check_env);
END;
$$;

CREATE OR REPLACE FUNCTION public.enforce_wardrobe_daily_limit()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  allowance_record record;
BEGIN
  SELECT a.item_limit, a.items_used INTO allowance_record
    FROM public.wardrobe_allowance(NEW.user_id, NEW.environment) a;
  IF allowance_record.items_used >= allowance_record.item_limit THEN
    RAISE EXCEPTION 'You can add % items a day. Upgrade for more or come back tomorrow.', allowance_record.item_limit;
  END IF;
  RETURN NEW;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.wardrobe_subscription_plan(uuid, text) FROM public, anon;
REVOKE EXECUTE ON FUNCTION public.wardrobe_allowance(uuid, text) FROM public, anon;
REVOKE EXECUTE ON FUNCTION public.consume_tryon(uuid, text) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.wardrobe_subscription_plan(uuid, text) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.wardrobe_allowance(uuid, text) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.consume_tryon(uuid, text) TO service_role;

COMMENT ON COLUMN public.wardrobe_items.environment IS 'Payment environment used for daily allowance accounting; items remain visible across environments.';