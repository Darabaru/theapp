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

res = run_sql("""
DO $$
DECLARE
  v_res jsonb;
BEGIN
  SET LOCAL ROLE authenticated;
  EXECUTE 'SET LOCAL request.jwt.claim.sub = ''76fefcf4-f9db-46ad-a474-443a34640c02''';

  SELECT get_my_posyandu_unit() INTO v_res;
  RAISE NOTICE 'Posyandu Unit: %', v_res->'unit'->>'name';
  RAISE NOTICE 'Photo URL: %', v_res->'unit'->>'photo_url';
END $$;
""")
print("Test:", res)
