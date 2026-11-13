import json
import urllib.request
from pathlib import Path

root = Path(__file__).resolve().parents[1]
env = {}
for line in (root / '.env').read_text().splitlines():
    if '=' in line and not line.lstrip().startswith('#'):
        key, value = line.split('=', 1)
        env[key.strip()] = value.strip()

ref = env['SUPABASE_PROJECT_REF']
secret_key = env.get('SUPABASE_SECRET_KEY')
access_token = env.get('SUPABASE_ACCESS_TOKEN')

email = "russtan996@gmail.com"
password = "Manissekali11"
display_name = "Russell"

# Create user via Supabase GoTrue Admin API
url = f"https://{ref}.supabase.co/auth/v1/admin/users"
headers = {
    'Authorization': f'Bearer {secret_key}',
    'apikey': secret_key,
    'Content-Type': 'application/json'
}
payload = {
    "email": email,
    "password": password,
    "email_confirm": True,
    "user_metadata": {
        "display_name": display_name,
        "registration_intent": "admin"
    }
}

req = urllib.request.Request(url, json.dumps(payload).encode('utf-8'), headers, method='POST')
user_id = None
try:
    with urllib.request.urlopen(req) as resp:
        user_data = json.load(resp)
        user_id = user_data['id']
        print(f"User created successfully: {email} (ID: {user_id})")
except urllib.error.HTTPError as e:
    err_body = e.read().decode()
    print("HTTP Error:", e.code, err_body)
    # Check if user already exists
    if "already" in err_body.lower():
        # Fetch user id
        req_list = urllib.request.Request(f"https://{ref}.supabase.co/auth/v1/admin/users", headers=headers)
        with urllib.request.urlopen(req_list) as r:
            users_list = json.load(r).get('users', [])
            for u in users_list:
                if u.get('email') == email:
                    user_id = u['id']
                    # Update password
                    req_update = urllib.request.Request(
                        f"https://{ref}.supabase.co/auth/v1/admin/users/{user_id}",
                        json.dumps({"password": password, "email_confirm": True}).encode(),
                        headers,
                        method='PUT'
                    )
                    with urllib.request.urlopen(req_update) as up_resp:
                        print("User password updated successfully.")
                    break

if not user_id:
    # Query via SQL management api
    sql = f"SELECT id FROM auth.users WHERE email = '{email}';"
    req_sql = urllib.request.Request(
        f"https://api.supabase.com/v1/projects/{ref}/database/query",
        json.dumps({'query': sql, 'read_only': True}).encode(),
        {'Authorization': f'Bearer {access_token}', 'Content-Type': 'application/json'},
        method='POST'
    )
    with urllib.request.urlopen(req_sql) as r:
        rows = json.load(r)
        if rows:
            user_id = rows[0]['id']

if user_id:
    # Grant admin and citizen role in account_roles
    grant_sql = f"""
    INSERT INTO public.account_roles (user_id, role_code, granted_at)
    VALUES 
      ('{user_id}', 'admin', now()),
      ('{user_id}', 'citizen', now())
    ON CONFLICT (user_id, role_code) DO NOTHING;
    """
    req_grant = urllib.request.Request(
        f"https://api.supabase.com/v1/projects/{ref}/database/query",
        json.dumps({'query': grant_sql, 'read_only': False}).encode(),
        {'Authorization': f'Bearer {access_token}', 'Content-Type': 'application/json'},
        method='POST'
    )
    with urllib.request.urlopen(req_grant) as r:
        print(f"Granted 'admin' and 'citizen' roles to user {user_id} in public.account_roles!")
else:
    print("Failed to obtain user_id.")
