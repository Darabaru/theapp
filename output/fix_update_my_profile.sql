CREATE OR REPLACE FUNCTION public.update_my_profile(p_display_name text, p_phone text, p_about text DEFAULT NULL::text, p_avatar_url text DEFAULT NULL::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_uid uuid := auth.uid();
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Akses ditolak: Silakan masuk terlebih dahulu.';
  END IF;

  -- Update kader member jika user adalah kader
  UPDATE public.posyandu_kader_members
  SET full_name = coalesce(nullif(trim(p_display_name), ''), full_name),
      phone = coalesce(nullif(trim(p_phone), ''), phone),
      updated_at = now()
  WHERE user_id = v_uid;

  -- Update household member jika user terhubung ke anggota keluarga
  UPDATE public.household_members
  SET full_name = coalesce(nullif(trim(p_display_name), ''), full_name),
      phone = coalesce(nullif(trim(p_phone), ''), phone),
      updated_at = now()
  WHERE user_id = v_uid;

  RETURN jsonb_build_object(
    'success', true,
    'user_id', v_uid,
    'display_name', p_display_name,
    'phone', p_phone
  );
END;
$function$
