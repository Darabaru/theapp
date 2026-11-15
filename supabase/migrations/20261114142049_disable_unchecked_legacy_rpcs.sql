-- These legacy RPCs have no caller authorization and are unused by the current app.
revoke all on function public.delete_posyandu_kader_member(uuid) from public, anon, authenticated;
revoke all on function public.get_kader_overall_stats() from public, anon, authenticated;
