ALTER TABLE public.subscriptions ADD COLUMN cancel_at timestamptz;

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
        (s.status IN ('active', 'trialing', 'past_due') AND (COALESCE(s.cancel_at, s.current_period_end) IS NULL OR COALESCE(s.cancel_at, s.current_period_end) > now()))
        OR (s.status = 'canceled' AND COALESCE(s.cancel_at, s.current_period_end) > now())
      )
    ORDER BY s.created_at DESC
    LIMIT 1
  ), 'free');
$$;

REVOKE EXECUTE ON FUNCTION public.wardrobe_subscription_plan(uuid, text) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.wardrobe_subscription_plan(uuid, text) TO authenticated, service_role;