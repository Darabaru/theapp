import urllib.request, json

env = {}
with open('.env', 'r', encoding='utf-8') as f:
    for line in f:
        line = line.strip()
        if '=' in line and not line.startswith('#'):
            k, v = line.split('=', 1)
            env[k.strip()] = v.strip().strip('"').strip("'")

url = env.get('VITE_SUPABASE_URL')
anon_key = env.get('VITE_SUPABASE_ANON_KEY')

req = urllib.request.Request(
    f"{url}/auth/v1/token?grant_type=password",
    data=json.dumps({
        "email": "russtan996@gmail.com",
        "password": "Manissekali11"
    }).encode(),
    headers={
        "apikey": anon_key,
        "Content-Type": "application/json"
    }
)
try:
    with urllib.request.urlopen(req) as resp:
        print("LOGIN SUCCESSFUL!")
        data = json.loads(resp.read().decode())
        print("User:", data.get("user", {}).get("email"))
except urllib.error.HTTPError as e:
    print("LOGIN FAILED:", e.code, e.read().decode())
