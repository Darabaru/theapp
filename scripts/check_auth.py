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
headers = {'Authorization': 'Bearer ' + env['SUPABASE_ACCESS_TOKEN'], 'User-Agent': 'Mozilla/5.0'}
req = urllib.request.Request(endpoint, headers=headers)
with urllib.request.urlopen(req) as resp:
    cfg = json.load(resp)
    for k in ['site_url', 'mailer_autoconfirm', 'smtp_admin_email', 'smtp_host', 'smtp_port', 'smtp_user', 'smtp_sender_name', 'disable_signup']:
        print(f"{k}: {cfg.get(k)}")
