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
headers = {
    'Authorization': 'Bearer ' + env['SUPABASE_ACCESS_TOKEN'],
    'Content-Type': 'application/json',
    'User-Agent': 'Mozilla/5.0'
}

payload = {
    'smtp_admin_email': env['SMTP_SENDER_EMAIL'],
    'smtp_host': env['SMTP_HOST'],
    'smtp_port': str(env['SMTP_PORT']),
    'smtp_user': env['SMTP_USER'],
    'smtp_pass': env['SMTP_PASS'],
    'smtp_sender_name': env['SMTP_SENDER_NAME'],
    'mailer_autoconfirm': False,
    'disable_signup': False,
    'site_url': 'https://darabaru.online',
    'uri_allow_list': 'https://www.darabaru.online/masuk,https://darabaru.online/masuk,https://darabaru.pages.dev/masuk,http://localhost:5173/masuk'
}

req = urllib.request.Request(endpoint, json.dumps(payload).encode('utf-8'), headers, method='PATCH')
try:
    with urllib.request.urlopen(req, timeout=30) as resp:
        cfg = json.load(resp)
        print('SUCCESS: Supabase Auth SMTP configured successfully!')
        print('smtp_host:', cfg.get('smtp_host'))
        print('smtp_port:', cfg.get('smtp_port'))
        print('smtp_admin_email:', cfg.get('smtp_admin_email'))
        print('disable_signup:', cfg.get('disable_signup'))
        print('mailer_autoconfirm:', cfg.get('mailer_autoconfirm'))
except urllib.error.HTTPError as e:
    print('HTTP ERROR:', e.code, e.read().decode())
except Exception as e:
    print('ERROR:', e)
