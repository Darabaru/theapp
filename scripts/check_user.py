import os, urllib.request, json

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

print("=== USERS ===")
print(run_sql("SELECT id, email, created_at FROM auth.users;"))

print("\n=== ACCOUNT ROLES ===")
print(run_sql("SELECT * FROM account_roles;"))

print("\n=== KADER PROFILES ===")
print(run_sql("SELECT * FROM kader_profiles;"))
