"""Grant kader role to russtan996@gmail.com (user_id: 76fefcf4-f9db-46ad-a474-443a34640c02)"""
import urllib.request, urllib.error, json, os

ref = "zmahplgjxqdjohkpbjau"
access_token = "sbp_fc87b2cfca2a438910cf73420093e517dca5f791"

sql = """
INSERT INTO public.account_roles (user_id, role_code, granted_at)
VALUES ('76fefcf4-f9db-46ad-a474-443a34640c02', 'kader', now())
ON CONFLICT (user_id, role_code) DO NOTHING;
"""

payload = json.dumps({"query": sql}).encode()
req = urllib.request.Request(
    f"https://api.supabase.com/v1/projects/{ref}/database/query",
    data=payload,
    headers={
        "Authorization": f"Bearer {access_token}",
        "Content-Type": "application/json",
        "User-Agent": "Mozilla/5.0",
    },
    method="POST"
)

try:
    with urllib.request.urlopen(req) as res:
        body = res.read().decode()
        print("SUCCESS:", body)
except urllib.error.HTTPError as e:
    body = e.read().decode()
    print(f"ERROR {e.code}: {body}")
