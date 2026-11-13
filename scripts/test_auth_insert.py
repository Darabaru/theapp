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

test_sql = """
DO $$
DECLARE
  v_count int;
  v_id uuid;
BEGIN
  -- switch to authenticated role as russtan996
  SET LOCAL ROLE authenticated;
  EXECUTE 'SET LOCAL request.jwt.claim.sub = ''76fefcf4-f9db-46ad-a474-443a34640c02''';

  -- test SELECT account_roles
  SELECT count(*) INTO v_count FROM account_roles WHERE user_id = '76fefcf4-f9db-46ad-a474-443a34640c02';
  RAISE NOTICE 'account_roles count: %', v_count;

  -- test INSERT kader_form_submissions
  INSERT INTO kader_form_submissions (
    template_id,
    kader_user_id,
    responses,
    summary_text
  ) VALUES (
    'kader_stbm_rumah_sehat',
    '76fefcf4-f9db-46ad-a474-443a34640c02',
    '{"test": "val"}'::jsonb,
    'Uji coba verifikasi sistem'
  ) RETURNING id INTO v_id;

  RAISE NOTICE 'Inserted submission id: %', v_id;

  -- clean up test row
  DELETE FROM kader_form_submissions WHERE id = v_id;
  RAISE NOTICE 'Test row cleaned up successfully.';
END $$;
"""

res = run_sql(test_sql)
print("Test result:", res)
