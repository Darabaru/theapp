import urllib.request, json

env = {}
with open('.env') as f:
    for line in f:
        if '=' in line and not line.startswith('#'):
            k, v = line.strip().split('=', 1)
            env[k.strip()] = v.strip().strip('"').strip("'")

project_ref = env.get('SUPABASE_PROJECT_REF')
access_token = env.get('SUPABASE_ACCESS_TOKEN')

def run_sql(query):
    url = f'https://api.supabase.com/v1/projects/{project_ref}/database/query'
    req = urllib.request.Request(url, data=json.dumps({'query': query}).encode(), headers={
        'Authorization': f'Bearer {access_token}',
        'Content-Type': 'application/json'
    })
    with urllib.request.urlopen(req) as resp:
        return json.loads(resp.read().decode())

res = run_sql("""
SELECT id, email, email_confirmed_at, confirmed_at, last_sign_in_at, banned_until, raw_user_meta_data
FROM auth.users
WHERE email ILIKE '%russtan%' OR email ILIKE '%russell%';
""")
for r in res:
    print(r)
