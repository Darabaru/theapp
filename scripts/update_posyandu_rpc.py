import urllib.request, json

env = {}
with open('.env', 'r', encoding='utf-8') as f:
    for line in f:
        line = line.strip()
        if '=' in line and not line.startswith('#'):
            k, v = line.split('=', 1)
            env[k.strip()] = v.strip().strip('"').strip("'")

project_ref = env.get('SUPABASE_PROJECT_REF')
access_token = env.get('SUPABASE_ACCESS_TOKEN')

def run_sql(query):
    url = f'https://api.supabase.com/v1/projects/{project_ref}/database/query'
    req = urllib.request.Request(url, data=json.dumps({'query': query}).encode(), headers={
        'Authorization': f'Bearer {access_token}',
        'Content-Type': 'application/json'
    })
    try:
        with urllib.request.urlopen(req) as resp:
            return json.loads(resp.read().decode())
    except urllib.error.HTTPError as e:
        print("HTTP Error:", e.code, e.read().decode())
        return None

sql_update_rpc = """
-- 1. Create RPC for updating posyandu photo (callable by kader or leader or admin)
CREATE OR REPLACE FUNCTION public.update_posyandu_photo(
  p_unit_id uuid,
  p_photo_base64 text,
  p_photo_url text DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_is_authorized boolean := false;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Akses ditolak: Masuk terlebih dahulu.';
  END IF;

  -- Check if user is kader, leader, or admin
  SELECT (
    EXISTS (SELECT 1 FROM public.account_roles WHERE user_id = v_uid AND role_code IN ('kader', 'admin') AND revoked_at IS NULL)
    OR EXISTS (SELECT 1 FROM public.posyandu_units WHERE id = p_unit_id AND leader_user_id = v_uid)
    OR EXISTS (SELECT 1 FROM public.posyandu_kader_members WHERE posyandu_id = p_unit_id AND user_id = v_uid AND status = 'active')
  ) INTO v_is_authorized;

  IF NOT v_is_authorized THEN
    RAISE EXCEPTION 'Akses ditolak: Hanya pengurus Posyandu atau Kader terdaftar yang dapat mengganti foto Posyandu.';
  END IF;

  UPDATE public.posyandu_units
  SET photo_base64 = p_photo_base64,
      photo_url = coalesce(p_photo_url, photo_url),
      updated_at = now()
  WHERE id = p_unit_id;

  RETURN jsonb_build_object(
    'success', true,
    'unit_id', p_unit_id,
    'updated_at', now()
  );
END;
$$;

GRANT EXECUTE ON FUNCTION public.update_posyandu_photo(uuid, text, text) TO authenticated;

-- 2. Update get_my_posyandu_unit to return photo_url and photo_base64
CREATE OR REPLACE FUNCTION public.get_my_posyandu_unit()
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_unit record;
  v_kaders jsonb;
  v_households_count int := 0;
  v_residents_count int := 0;
  v_submissions_count int := 0;
  v_attendance_count int := 0;
  v_is_leader boolean := false;
BEGIN
  IF v_uid IS NULL THEN
    RETURN jsonb_build_object('error', 'Unauthenticated');
  END IF;

  SELECT p.* INTO v_unit
  FROM public.posyandu_units p
  LEFT JOIN public.posyandu_kader_members m ON m.posyandu_id = p.id AND m.user_id = v_uid
  WHERE p.leader_user_id = v_uid OR m.user_id = v_uid
  ORDER BY (p.leader_user_id = v_uid) DESC, p.created_at ASC
  LIMIT 1;

  IF NOT FOUND THEN
    SELECT * INTO v_unit
    FROM public.posyandu_units
    ORDER BY created_at ASC
    LIMIT 1;
  END IF;

  IF v_unit.id IS NULL THEN
    RETURN jsonb_build_object('has_posyandu', false);
  END IF;

  IF v_unit.leader_user_id = v_uid
     OR lower(coalesce(v_unit.leader_email, '')) = lower(coalesce((SELECT email FROM auth.users WHERE id = v_uid), ''))
     OR EXISTS (SELECT 1 FROM public.account_roles WHERE user_id = v_uid AND role_code = 'admin' AND revoked_at IS NULL)
  THEN
    v_is_leader := true;
  END IF;

  SELECT jsonb_agg(
    jsonb_build_object(
      'id', m.id,
      'posyandu_id', m.posyandu_id,
      'user_id', m.user_id,
      'full_name', m.full_name,
      'nik', m.nik,
      'email', m.email,
      'phone', m.phone,
      'role', m.role,
      'sk_number', m.sk_number,
      'is_trained', m.is_trained,
      'status', m.status,
      'approved_by_leader', m.approved_by_leader,
      'created_at', m.created_at
    ) ORDER BY 
      CASE m.role
        WHEN 'ketua' THEN 1
        WHEN 'sekretaris' THEN 2
        WHEN 'bendahara' THEN 3
        WHEN 'kader_posyandu' THEN 4
        ELSE 5
      END, m.full_name ASC
  ) INTO v_kaders
  FROM public.posyandu_kader_members m
  WHERE m.posyandu_id = v_unit.id;

  SELECT count(*) INTO v_households_count
  FROM public.households
  WHERE posyandu_id = v_unit.id OR rw = v_unit.rw;

  SELECT count(*) INTO v_residents_count
  FROM public.household_members m
  JOIN public.households h ON h.id = m.household_id
  WHERE h.posyandu_id = v_unit.id OR h.rw = v_unit.rw;

  SELECT count(*) INTO v_submissions_count
  FROM public.kader_form_submissions
  WHERE template_id LIKE 'kader_posyandu%' OR template_id LIKE 'kader_tpk%';

  SELECT count(*) INTO v_attendance_count
  FROM public.posyandu_attendance_logs
  WHERE posyandu_id = v_unit.id;

  RETURN jsonb_build_object(
    'has_posyandu', true,
    'is_leader', v_is_leader,
    'unit', jsonb_build_object(
      'id', v_unit.id,
      'name', v_unit.name,
      'code', v_unit.code,
      'strata', v_unit.strata,
      'city', v_unit.city,
      'district', v_unit.district,
      'subdistrict', v_unit.subdistrict,
      'rw', v_unit.rw,
      'rt', v_unit.rt,
      'address', v_unit.address,
      'latitude', coalesce(v_unit.latitude, -6.185265),
      'longitude', coalesce(v_unit.longitude, 106.678120),
      'google_maps_url', coalesce(v_unit.google_maps_url, 'https://maps.google.com/?q=' || coalesce(v_unit.latitude, -6.185265) || ',' || coalesce(v_unit.longitude, 106.678120)),
      'photo_url', coalesce(v_unit.photo_url, '/assets/community-clean.png'),
      'photo_base64', v_unit.photo_base64,
      'bank_name', v_unit.bank_name,
      'bank_account_number', v_unit.bank_account_number,
      'bank_account_holder', v_unit.bank_account_holder,
      'leader_user_id', v_unit.leader_user_id,
      'leader_name', v_unit.leader_name,
      'leader_phone', v_unit.leader_phone,
      'leader_email', v_unit.leader_email,
      'status', v_unit.status,
      'operational_schedule', v_unit.operational_schedule,
      'target_sasaran', v_unit.target_sasaran,
      'sarpras_inventory', v_unit.sarpras_inventory,
      'created_at', v_unit.created_at
    ),
    'kaders', coalesce(v_kaders, '[]'::jsonb),
    'stats', jsonb_build_object(
      'households', v_households_count,
      'residents', v_residents_count,
      'submissions', v_submissions_count,
      'attendance', v_attendance_count
    )
  );
END;
$$;

GRANT EXECUTE ON FUNCTION public.get_my_posyandu_unit() TO authenticated, anon;
"""

res = run_sql(sql_update_rpc)
print("Updated RPC result:", res)
