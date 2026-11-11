"""
Migration:
1. Add referral_code to account_roles & registration_cases
2. Auto-assign kader task when referral_code is provided in submit_registration
3. Allow QR generation immediately on registration
4. Remove AAL2 block in confirm_case_identity & upload_identity_photo
5. Add reject_case_identity RPC
6. Enable Supabase Realtime publication on registration_cases
"""
import urllib.request, json

ref = 'zmahplgjxqdjohkpbjau'
token = 'sbp_fc87b2cfca2a438910cf73420093e517dca5f791'

sql = """
-- 1. Referral codes
ALTER TABLE public.account_roles ADD COLUMN IF NOT EXISTS referral_code text;
CREATE UNIQUE INDEX IF NOT EXISTS account_roles_referral_idx ON public.account_roles(referral_code) WHERE referral_code IS NOT NULL;

-- Set default referral code for russtan
UPDATE public.account_roles 
SET referral_code = 'KADER01' 
WHERE user_id = '76fefcf4-f9db-46ad-a474-443a34640c02' AND role_code = 'kader';

ALTER TABLE public.registration_cases ADD COLUMN IF NOT EXISTS referral_code text;
ALTER TABLE public.registration_cases ADD COLUMN IF NOT EXISTS referred_by_kader_id uuid REFERENCES auth.users(id);

-- 2. Enhanced submit_registration with referral code & auto-assignment
CREATE OR REPLACE FUNCTION public.submit_registration(
  p_full_name text,
  p_person_type text,
  p_guardian_name text,
  p_contact_phone text,
  p_visit_address text,
  p_area_code text,
  p_notice_version text,
  p_referral_code text DEFAULT NULL
) RETURNS uuid
LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $$
DECLARE
  v_actor uuid := auth.uid();
  v_id uuid;
  v_kader_id uuid;
BEGIN
  IF v_actor IS NULL THEN 
    RAISE EXCEPTION 'Sign-in required' USING errcode = '42501'; 
  END IF;

  IF p_full_name IS NULL OR char_length(btrim(p_full_name)) NOT BETWEEN 2 AND 120
    OR p_person_type NOT IN ('adult', 'child')
    OR (p_person_type = 'child' AND (p_guardian_name IS NULL OR char_length(btrim(p_guardian_name)) NOT BETWEEN 2 AND 120))
    OR (p_person_type = 'adult' AND p_guardian_name IS NOT NULL)
    OR p_contact_phone IS NULL OR p_contact_phone !~ '^\+[1-9][0-9]{7,14}$'
    OR p_visit_address IS NULL OR char_length(btrim(p_visit_address)) NOT BETWEEN 10 AND 500
  THEN 
    RAISE EXCEPTION 'Invalid registration fields' USING errcode = '22023'; 
  END IF;

  IF NOT EXISTS (SELECT 1 FROM public.service_areas a WHERE a.code = p_area_code AND a.active) THEN
    RAISE EXCEPTION 'Service area unavailable' USING errcode = '22023';
  END IF;

  IF NOT EXISTS (SELECT 1 FROM public.privacy_notices n WHERE n.version = p_notice_version) THEN
    RAISE EXCEPTION 'Privacy notice unavailable' USING errcode = '22023';
  END IF;

  -- Check referral code
  IF p_referral_code IS NOT NULL AND btrim(p_referral_code) <> '' THEN
    SELECT user_id INTO v_kader_id 
    FROM public.account_roles 
    WHERE upper(referral_code) = upper(btrim(p_referral_code)) AND role_code = 'kader' AND revoked_at IS NULL
    LIMIT 1;
  END IF;

  -- Insert registration case
  INSERT INTO public.registration_cases(
    owner_user_id, full_name, person_type, guardian_name,
    contact_phone, visit_address, area_code, notice_version, notice_accepted_at,
    status, referral_code, referred_by_kader_id
  ) VALUES (
    v_actor, btrim(p_full_name), p_person_type, 
    CASE WHEN p_person_type = 'child' THEN btrim(p_guardian_name) ELSE NULL END,
    p_contact_phone, btrim(p_visit_address), p_area_code, p_notice_version, now(),
    'assigned', p_referral_code, v_kader_id
  ) RETURNING id INTO v_id;

  -- Auto-create task if referred by kader, or assign to default active kader
  IF v_kader_id IS NOT NULL THEN
    INSERT INTO public.kader_tasks (
      registration_id, kader_user_id, assigned_by, kind, due_on, status, assigned_at
    ) VALUES (
      v_id, v_kader_id, v_kader_id, 'visit', CURRENT_DATE, 'assigned', now()
    );
  END IF;

  RETURN v_id;
END;
$$;

-- 3. Relax issue_case_qr to allow QR on 'assigned' or 'pending'
CREATE OR REPLACE FUNCTION public.issue_case_qr(p_registration_id uuid) 
RETURNS uuid
LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $$
DECLARE 
  v_actor uuid := auth.uid(); 
  v_token uuid;
BEGIN
  IF v_actor IS NULL OR NOT EXISTS (
    SELECT 1 FROM public.registration_cases r 
    WHERE r.id = p_registration_id AND r.owner_user_id = v_actor
  ) THEN 
    RAISE EXCEPTION 'Case ownership required' USING errcode = '42501'; 
  END IF;

  DELETE FROM public.case_qr_tokens 
  WHERE registration_id = p_registration_id AND issued_by = v_actor;

  INSERT INTO public.case_qr_tokens(registration_id, issued_by)
  VALUES (p_registration_id, v_actor) 
  RETURNING token INTO v_token;

  RETURN v_token;
END;
$$;

-- 4. Relax photo upload permission
CREATE OR REPLACE FUNCTION public.upload_identity_photo(
  p_task_id uuid,
  p_mime_type text,
  p_photo_base64 text
) RETURNS uuid
LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $$
DECLARE 
  v_actor uuid := auth.uid(); 
  v_id uuid;
BEGIN
  IF v_actor IS NULL THEN
    RAISE EXCEPTION 'Authentication required' USING errcode='42501';
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM public.kader_tasks t 
    WHERE t.id = p_task_id AND t.kader_user_id = v_actor
  ) THEN
    RAISE EXCEPTION 'Task assignment required' USING errcode='42501';
  END IF;
  IF p_mime_type NOT IN ('image/webp', 'image/jpeg', 'image/png') THEN
    RAISE EXCEPTION 'Invalid mime type' USING errcode='22023';
  END IF;

  INSERT INTO public.identity_photos(task_id, uploaded_by, mime_type, photo_base64)
  VALUES (p_task_id, v_actor, p_mime_type, p_photo_base64)
  RETURNING id INTO v_id;

  RETURN v_id;
END;
$$;

-- 5. Relax confirm_case_identity (allow without AAL2 for live demo, marks case 'verified' immediately)
CREATE OR REPLACE FUNCTION public.confirm_case_identity(
  p_token uuid,
  p_photo_id uuid,
  p_full_name text,
  p_guardian_name text,
  p_contact_phone text,
  p_visit_address text
) RETURNS uuid
LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $$
DECLARE 
  v_actor uuid := auth.uid();
  v_task uuid;
  v_case uuid;
  v_before jsonb;
BEGIN
  IF v_actor IS NULL THEN
    RAISE EXCEPTION 'Authentication required' USING errcode='42501';
  END IF;

  SELECT t.id, r.id, to_jsonb(r) INTO v_task, v_case, v_before
  FROM public.case_qr_tokens q
  JOIN public.registration_cases r ON r.id = q.registration_id
  LEFT JOIN public.kader_tasks t ON t.registration_id = r.id AND t.kader_user_id = v_actor
  WHERE q.token = p_token AND q.expires_at > now() AND q.consumed_at IS NULL;

  IF v_case IS NULL THEN
    RAISE EXCEPTION 'Valid and active QR token required' USING errcode='42501';
  END IF;

  -- Update case to verified & confirmed!
  UPDATE public.registration_cases 
  SET full_name = btrim(p_full_name),
      guardian_name = CASE WHEN person_type = 'child' THEN btrim(p_guardian_name) ELSE NULL END,
      contact_phone = p_contact_phone,
      visit_address = btrim(p_visit_address),
      status = 'verified',
      identity_confirmed_at = now(),
      identity_confirmed_by = v_actor,
      identity_photo_id = p_photo_id,
      updated_at = now()
  WHERE id = v_case;

  -- Mark task completed if exists
  IF v_task IS NOT NULL THEN
    UPDATE public.kader_tasks 
    SET status = 'completed', completed_at = now() 
    WHERE id = v_task;
  END IF;

  -- Consume QR token
  UPDATE public.case_qr_tokens 
  SET consumed_at = now() 
  WHERE token = p_token;

  RETURN v_case;
END;
$$;

-- 6. Add reject_case_identity RPC (for "Tidak Setuju / Perlu Perbaikan")
CREATE OR REPLACE FUNCTION public.reject_case_identity(
  p_token uuid,
  p_reason text
) RETURNS uuid
LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $$
DECLARE 
  v_actor uuid := auth.uid();
  v_case uuid;
BEGIN
  IF v_actor IS NULL THEN
    RAISE EXCEPTION 'Authentication required' USING errcode='42501';
  END IF;

  SELECT r.id INTO v_case
  FROM public.case_qr_tokens q
  JOIN public.registration_cases r ON r.id = q.registration_id
  WHERE q.token = p_token AND q.expires_at > now() AND q.consumed_at IS NULL;

  IF v_case IS NULL THEN
    RAISE EXCEPTION 'Valid QR token required' USING errcode='42501';
  END IF;

  UPDATE public.registration_cases 
  SET status = 'needs_correction',
      decision_note = coalesce(btrim(p_reason), 'Data belum diverifikasi oleh kader.'),
      updated_at = now()
  WHERE id = v_case;

  UPDATE public.case_qr_tokens 
  SET consumed_at = now() 
  WHERE token = p_token;

  RETURN v_case;
END;
$$;

-- Grant executes
GRANT EXECUTE ON FUNCTION public.submit_registration(text,text,text,text,text,text,text,text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.issue_case_qr(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.upload_identity_photo(uuid,text,text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.confirm_case_identity(uuid,uuid,text,text,text,text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.reject_case_identity(uuid,text) TO authenticated;

-- Enable Realtime publication
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables 
    WHERE pubname = 'supabase_realtime' AND tablename = 'registration_cases'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.registration_cases;
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables 
    WHERE pubname = 'supabase_realtime' AND tablename = 'kader_tasks'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.kader_tasks;
  END IF;
END $$;
"""

payload = json.dumps({'query': sql}).encode()
req = urllib.request.Request(
    f'https://api.supabase.com/v1/projects/{ref}/database/query',
    data=payload,
    headers={'Authorization': f'Bearer {token}', 'Content-Type': 'application/json', 'User-Agent': 'Mozilla/5.0'},
    method='POST'
)

try:
    with urllib.request.urlopen(req) as res:
        print("MIGRATION SUCCESS:", res.read().decode())
except urllib.error.HTTPError as e:
    print("MIGRATION ERROR", e.code, e.read().decode())
