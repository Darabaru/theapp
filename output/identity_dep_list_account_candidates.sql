CREATE OR REPLACE FUNCTION public.list_account_candidates()
 RETURNS TABLE(user_id uuid, email text, display_name text, intent text, is_kader boolean, is_identity_complete boolean, phone text, address text, nik text, created_at timestamp with time zone)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  SELECT
    u.id AS user_id,
    u.email,
    coalesce(
      nullif(btrim(h.head_name), ''),
      nullif(btrim(r.full_name), ''),
      nullif(btrim(u.raw_user_meta_data->>'display_name'), ''),
      u.email
    ) AS display_name,
    'warga'::text AS intent,
    EXISTS (
      SELECT 1 FROM public.account_roles ar
      WHERE ar.user_id = u.id AND ar.role_code = 'kader' AND ar.revoked_at IS NULL
    ) AS is_kader,
    (
      (r.id IS NOT NULL OR h.id IS NOT NULL)
      AND coalesce(nullif(btrim(h.head_name), ''), nullif(btrim(r.full_name), ''), nullif(btrim(u.raw_user_meta_data->>'display_name'), '')) IS NOT NULL
      AND coalesce(nullif(btrim(h.contact_phone), ''), nullif(btrim(r.contact_phone), ''), nullif(btrim(u.raw_user_meta_data->>'phone_number'), '')) IS NOT NULL
      AND coalesce(nullif(btrim(h.address_street), ''), nullif(btrim(r.visit_address), '')) IS NOT NULL
    ) AS is_identity_complete,
    coalesce(
      nullif(btrim(h.contact_phone), ''),
      nullif(btrim(r.contact_phone), ''),
      nullif(btrim(u.raw_user_meta_data->>'phone_number'), ''),
      ''
    ) AS phone,
    coalesce(
      nullif(btrim(h.address_street), ''),
      nullif(btrim(r.visit_address), ''),
      ''
    ) AS address,
    coalesce(nullif(btrim(h.head_nik), ''), '') AS nik,
    u.created_at
  FROM auth.users u
  JOIN public.account_roles me ON me.user_id = auth.uid()
    AND me.role_code = 'admin' AND me.revoked_at IS NULL
  LEFT JOIN LATERAL (
    SELECT rc.* FROM public.registration_cases rc
    WHERE rc.owner_user_id = u.id
    ORDER BY (rc.person_type = 'adult') DESC, rc.created_at DESC
    LIMIT 1
  ) r ON true
  LEFT JOIN LATERAL (
    SELECT hh.* FROM public.households hh
    WHERE hh.primary_owner_user_id = u.id
    ORDER BY hh.created_at DESC
    LIMIT 1
  ) h ON true
  WHERE auth.jwt()->>'aal' = 'aal2'
    AND u.email_confirmed_at IS NOT NULL
    AND u.id <> auth.uid()
  ORDER BY u.created_at DESC
  LIMIT 200;
$function$
