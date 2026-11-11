import json
import urllib.request
from pathlib import Path

root = Path(__file__).resolve().parents[1]
values = {}
for line in (root / '.env').read_text().splitlines():
    if '=' in line and not line.lstrip().startswith('#'):
        k, v = line.split('=', 1)
        values[k.strip()] = v.strip()

sql = """
-- 1. My Kader Profile RPC
CREATE OR REPLACE FUNCTION public.my_kader_profile()
RETURNS TABLE(
  user_id uuid,
  email text,
  referral_code text,
  total_assigned_tasks bigint,
  total_completed_tasks bigint,
  total_referred_warga bigint
)
LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $$
DECLARE
  v_actor uuid := auth.uid();
  v_ref text;
  v_email text;
BEGIN
  IF v_actor IS NULL THEN
    RAISE EXCEPTION 'Authentication required' USING errcode='42501';
  END IF;

  SELECT u.email INTO v_email FROM auth.users u WHERE u.id = v_actor;

  SELECT ar.referral_code INTO v_ref 
  FROM public.account_roles ar 
  WHERE ar.user_id = v_actor AND ar.role_code = 'kader' AND ar.revoked_at IS NULL
  LIMIT 1;

  IF v_ref IS NULL AND EXISTS (SELECT 1 FROM public.account_roles WHERE user_id = v_actor AND role_code = 'kader') THEN
    v_ref := 'KADER-' || upper(substr(replace(v_actor::text, '-', ''), 1, 6));
    UPDATE public.account_roles SET referral_code = v_ref WHERE user_id = v_actor AND role_code = 'kader';
  END IF;

  RETURN QUERY
  SELECT 
    v_actor AS user_id,
    v_email AS email,
    v_ref AS referral_code,
    (SELECT count(*) FROM public.kader_tasks WHERE kader_user_id = v_actor AND status = 'assigned') AS total_assigned_tasks,
    (SELECT count(*) FROM public.kader_tasks WHERE kader_user_id = v_actor AND status = 'completed') AS total_completed_tasks,
    (SELECT count(*) FROM public.registration_cases WHERE referred_by_kader_id = v_actor) AS total_referred_warga;
END;
$$;

-- 2. Enhanced preview_case_qr
DROP FUNCTION IF EXISTS public.preview_case_qr(uuid);
CREATE OR REPLACE FUNCTION public.preview_case_qr(p_token uuid)
RETURNS TABLE(
  task_id uuid,
  registration_id uuid,
  full_name text,
  person_type text,
  guardian_name text,
  contact_phone text,
  visit_address text,
  area_code text,
  referral_code text
)
LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $$
DECLARE
  v_actor uuid := auth.uid();
  v_case_id uuid;
  v_task_id uuid;
BEGIN
  IF v_actor IS NULL OR NOT EXISTS (
    SELECT 1 FROM public.account_roles 
    WHERE user_id = v_actor AND role_code = 'kader' AND revoked_at IS NULL
  ) THEN
    RAISE EXCEPTION 'Active kader role required' USING errcode='42501';
  END IF;

  SELECT q.registration_id INTO v_case_id
  FROM public.case_qr_tokens q
  JOIN public.registration_cases r ON r.id = q.registration_id
  WHERE q.token = p_token AND q.expires_at > now() AND q.consumed_at IS NULL
    AND r.status IN ('assigned', 'pending');

  IF v_case_id IS NULL THEN
    RETURN;
  END IF;

  SELECT t.id INTO v_task_id
  FROM public.kader_tasks t
  WHERE t.registration_id = v_case_id AND t.kader_user_id = v_actor
  LIMIT 1;

  IF v_task_id IS NULL THEN
    INSERT INTO public.kader_tasks (
      registration_id, kader_user_id, assigned_by, kind, due_on, status, assigned_at
    ) VALUES (
      v_case_id, v_actor, v_actor, 'visit', CURRENT_DATE, 'assigned', now()
    ) RETURNING id INTO v_task_id;
  END IF;

  RETURN QUERY
  SELECT 
    v_task_id, 
    r.id, 
    r.full_name, 
    r.person_type, 
    r.guardian_name,
    r.contact_phone, 
    r.visit_address, 
    r.area_code,
    r.referral_code
  FROM public.registration_cases r
  WHERE r.id = v_case_id;
END;
$$;

-- 3. Robust confirm_case_identity (photo optional, edits applied)
CREATE OR REPLACE FUNCTION public.confirm_case_identity(
  p_token uuid,
  p_photo_id uuid DEFAULT NULL,
  p_full_name text DEFAULT NULL,
  p_guardian_name text DEFAULT NULL,
  p_contact_phone text DEFAULT NULL,
  p_visit_address text DEFAULT NULL
) RETURNS uuid
LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $$
DECLARE 
  v_actor uuid := auth.uid();
  v_task uuid;
  v_case uuid;
BEGIN
  IF v_actor IS NULL OR NOT EXISTS (
    SELECT 1 FROM public.account_roles 
    WHERE user_id = v_actor AND role_code = 'kader' AND revoked_at IS NULL
  ) THEN
    RAISE EXCEPTION 'Active kader role required' USING errcode='42501';
  END IF;

  SELECT r.id INTO v_case
  FROM public.case_qr_tokens q
  JOIN public.registration_cases r ON r.id = q.registration_id
  WHERE q.token = p_token AND q.expires_at > now() AND q.consumed_at IS NULL;

  IF v_case IS NULL THEN
    RAISE EXCEPTION 'Valid and active QR token required' USING errcode='42501';
  END IF;

  UPDATE public.registration_cases 
  SET full_name = coalesce(btrim(p_full_name), full_name),
      guardian_name = CASE WHEN person_type = 'child' THEN coalesce(btrim(p_guardian_name), guardian_name) ELSE NULL END,
      contact_phone = coalesce(p_contact_phone, contact_phone),
      visit_address = coalesce(btrim(p_visit_address), visit_address),
      status = 'verified',
      identity_confirmed_at = now(),
      identity_confirmed_by = v_actor,
      identity_photo_id = coalesce(p_photo_id, identity_photo_id),
      updated_at = now()
  WHERE id = v_case;

  SELECT id INTO v_task 
  FROM public.kader_tasks 
  WHERE registration_id = v_case AND kader_user_id = v_actor;

  IF v_task IS NOT NULL THEN
    UPDATE public.kader_tasks 
    SET status = 'completed', completed_at = now() 
    WHERE id = v_task;
  ELSE
    INSERT INTO public.kader_tasks(registration_id, kader_user_id, assigned_by, kind, due_on, status, assigned_at, completed_at)
    VALUES (v_case, v_actor, v_actor, 'visit', CURRENT_DATE, 'completed', now(), now());
  END IF;

  UPDATE public.case_qr_tokens 
  SET consumed_at = now() 
  WHERE token = p_token;

  RETURN v_case;
END;
$$;
"""

req = urllib.request.Request(
    f"https://api.supabase.com/v1/projects/{values['SUPABASE_PROJECT_REF']}/database/query",
    json.dumps({'query': sql, 'read_only': False}).encode(),
    {'Authorization': 'Bearer ' + values['SUPABASE_ACCESS_TOKEN'], 'Content-Type': 'application/json'},
    method='POST'
)
with urllib.request.urlopen(req) as resp:
    print('SUCCESS:', resp.status, resp.read().decode())
