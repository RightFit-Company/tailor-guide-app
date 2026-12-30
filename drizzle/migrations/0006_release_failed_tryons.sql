CREATE OR REPLACE FUNCTION public.release_tryon(user_uuid uuid, check_env text)
RETURNS void
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  DELETE FROM public.tryon_usage
  WHERE id = (
    SELECT id
    FROM public.tryon_usage
    WHERE user_id = user_uuid
      AND environment = check_env
      AND created_at >= ((now() AT TIME ZONE 'Europe/London')::date::timestamp AT TIME ZONE 'Europe/London')
    ORDER BY created_at DESC
    LIMIT 1
  );
$$;

REVOKE ALL ON FUNCTION public.release_tryon(uuid, text) FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.release_tryon(uuid, text) FROM public, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.release_tryon(uuid, text) TO service_role;