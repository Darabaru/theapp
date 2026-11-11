"""Verify roles for russtan996@gmail.com"""
import urllib.request, urllib.error, json

ref = "zmahplgjxqdjohkpbjau"
access_token = "sbp_fc87b2cfca2a438910cf73420093e517dca5f791"

sql = "SELECT role_code, granted_at FROM public.account_roles WHERE user_id = '76fefcf4-f9db-46ad-a474-443a34640c02' ORDER BY granted_at;"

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

with urllib.request.urlopen(req) as res:
    rows = json.loads(res.read().decode())
    print("Roles untuk russtan996@gmail.com:")
    for r in rows:
        print(f"  - {r['role_code']} (granted: {r['granted_at']})")
