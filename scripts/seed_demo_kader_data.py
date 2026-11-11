"""
Seed sample registration cases and kader tasks for demo with cadres
"""
import urllib.request, json

ref = 'zmahplgjxqdjohkpbjau'
token = 'sbp_fc87b2cfca2a438910cf73420093e517dca5f791'
user_id = '76fefcf4-f9db-46ad-a474-443a34640c02'

sql = f"""
DO $$
DECLARE
  v_case1 uuid := gen_random_uuid();
  v_case2 uuid := gen_random_uuid();
BEGIN
  -- Insert demo registration case 1
  INSERT INTO public.registration_cases (
    id, owner_user_id, full_name, person_type, contact_phone,
    visit_address, area_code, notice_version, notice_accepted_at, status, created_at
  ) VALUES (
    v_case1, '{user_id}', 'Ibu Siti Aminah', 'adult', '+6281234567801',
    'Jl. KH Hasyim Ashari No. 12, RT 02/RW 03, Cipondoh Indah', 'cipondoh-indah', '2026-11-11-v2', now(), 'assigned', now()
  ) ON CONFLICT DO NOTHING;

  -- Insert demo task 1 for russtan
  INSERT INTO public.kader_tasks (
    id, registration_id, kader_user_id, assigned_by, kind, due_on, status, assigned_at
  ) VALUES (
    gen_random_uuid(), v_case1, '{user_id}', '{user_id}', 'visit', CURRENT_DATE, 'assigned', now()
  ) ON CONFLICT DO NOTHING;

  -- Insert demo registration case 2
  INSERT INTO public.registration_cases (
    id, owner_user_id, full_name, person_type, guardian_name, contact_phone,
    visit_address, area_code, notice_version, notice_accepted_at, status, created_at
  ) VALUES (
    v_case2, '{user_id}', 'Rayhan Al-Ghifari', 'child', 'Bpk. Ahmad Hidayat', '+6281234567802',
    'Gg. Musholla Al-Ikhlas No. 5, RT 01/RW 03, Cipondoh Indah', 'cipondoh-indah', '2026-11-11-v2', now(), 'assigned', now()
  ) ON CONFLICT DO NOTHING;

  -- Insert demo task 2 for russtan
  INSERT INTO public.kader_tasks (
    id, registration_id, kader_user_id, assigned_by, kind, due_on, status, assigned_at
  ) VALUES (
    gen_random_uuid(), v_case2, '{user_id}', '{user_id}', 'growth_followup', CURRENT_DATE + interval '1 day', 'assigned', now()
  ) ON CONFLICT DO NOTHING;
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
        print("Seed result:", res.read().decode())
except urllib.error.HTTPError as e:
    print("HTTP ERROR", e.code, e.read().decode())

