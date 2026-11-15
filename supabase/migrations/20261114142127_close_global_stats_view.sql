-- The view bypasses table RLS and exposes global field-report activity.
revoke all on public.v_kader_form_stats from anon, authenticated;
