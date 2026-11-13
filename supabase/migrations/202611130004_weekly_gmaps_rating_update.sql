-- Migration: Weekly Google Maps Rating & Reviews Update
-- Allows Ketua Posyandu & DaraBaru Admin to record and update Google Maps rating & review counts weekly
-- and displays dynamic weekly rating on Posyandu profile header.

ALTER TABLE public.posyandu_units 
  ADD COLUMN IF NOT EXISTS gmaps_rating numeric(2,1) DEFAULT 4.9,
  ADD COLUMN IF NOT EXISTS gmaps_reviews_count integer DEFAULT 28,
  ADD COLUMN IF NOT EXISTS last_gmaps_synced_at timestamptz DEFAULT now();

-- Update RPC function to accept rating & reviews update
CREATE OR REPLACE FUNCTION public.update_posyandu_weekly_gmaps_rating(
  p_posyandu_id uuid,
  p_gmaps_rating numeric,
  p_gmaps_reviews_count integer DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_unit record;
  v_is_leader boolean := false;
  v_valid_rating numeric;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Akses ditolak: Silakan masuk terlebih dahulu.';
  END IF;

  SELECT * INTO v_unit FROM public.posyandu_units WHERE id = p_posyandu_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Unit Posyandu tidak ditemukan.';
  END IF;

  SELECT (
    v_unit.leader_user_id = v_uid
    OR EXISTS (SELECT 1 FROM public.posyandu_kader_members WHERE posyandu_id = p_posyandu_id AND user_id = v_uid AND role = 'ketua' AND status = 'active')
    OR EXISTS (SELECT 1 FROM public.account_roles WHERE user_id = v_uid AND role_code = 'admin' AND revoked_at IS NULL)
  ) INTO v_is_leader;

  IF NOT v_is_leader THEN
    RAISE EXCEPTION 'Hanya Ketua Posyandu atau Admin DaraBaru yang dapat memperbarui rating Google Maps mingguan.';
  END IF;

  -- Validate rating range between 1.0 and 5.0
  v_valid_rating := round(p_gmaps_rating::numeric, 1);
  IF v_valid_rating < 1.0 OR v_valid_rating > 5.0 THEN
    RAISE EXCEPTION 'Nilai rating Google Maps harus berada di antara 1.0 sampai 5.0 bintang.';
  END IF;

  UPDATE public.posyandu_units
  SET gmaps_rating = v_valid_rating,
      gmaps_reviews_count = coalesce(p_gmaps_reviews_count, gmaps_reviews_count),
      last_gmaps_synced_at = now(),
      updated_at = now()
  WHERE id = p_posyandu_id
  RETURNING * INTO v_unit;

  -- Broadcast weekly update notice to members
  INSERT INTO public.posyandu_notifications (
    posyandu_id,
    kind,
    title,
    body,
    created_by
  ) VALUES (
    p_posyandu_id,
    'gmaps_update',
    '⭐ Rating Google Maps Diperbarui: ' || v_valid_rating || ' Bintang',
    'Pembaruan rating mingguan dari ulasan warga di Google Maps untuk ' || v_unit.name || ' tercatat ' || v_valid_rating || ' (' || coalesce(v_unit.gmaps_reviews_count, 0) || ' ulasan).',
    v_uid
  );

  RETURN to_jsonb(v_unit);
END;
$$;

GRANT EXECUTE ON FUNCTION public.update_posyandu_weekly_gmaps_rating(uuid, numeric, integer) TO authenticated;
