import json
import urllib.request
from pathlib import Path

root = Path(__file__).resolve().parents[1]
env = {}
for line in (root / '.env').read_text().splitlines():
    if '=' in line and not line.lstrip().startswith('#'):
        key, value = line.split('=', 1)
        env[key.strip()] = value.strip()
endpoint = f"https://api.supabase.com/v1/projects/{env['SUPABASE_PROJECT_REF']}/config/auth"
headers = {'Authorization': 'Bearer ' + env['SUPABASE_ACCESS_TOKEN'], 'Content-Type': 'application/json'}
payload = {
    'site_url': 'https://www.darabaru.online',
    'uri_allow_list': 'https://www.darabaru.online/masuk,https://darabaru.online/masuk,https://darabaru.pages.dev/masuk,http://localhost:5173/masuk',
    'disable_signup': True,
    'password_min_length': 10,
}
request = urllib.request.Request(endpoint, json.dumps(payload).encode(), headers, method='PATCH')
with urllib.request.urlopen(request, timeout=30) as response:
    config = json.load(response)
for name in payload:
    if config.get(name) != payload[name]:
        raise SystemExit(f'Unexpected Auth config: {name}')
print('Production Auth URL, redirects and signup gate verified')
