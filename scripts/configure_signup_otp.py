"""Configure the hosted DaraBaru signup email without printing credentials."""

import json
import urllib.request
from pathlib import Path

root = Path(__file__).resolve().parents[1]
env = {}
for line in (root / '.env').read_text(encoding='utf-8').splitlines():
    if '=' in line and not line.lstrip().startswith('#'):
        key, value = line.split('=', 1)
        env[key.strip()] = value.strip()

template = (root / 'supabase' / 'templates' / 'confirm-signup.html').read_text(encoding='utf-8')
assert '{{ .Token }}' in template and '{{ .ConfirmationURL }}' not in template
assert env['SMTP_SENDER_EMAIL'] == 'noreply@darabaru.online'

payload = {
    'smtp_admin_email': env['SMTP_SENDER_EMAIL'],
    'smtp_sender_name': 'DaraBaru',
    'mailer_subjects_confirmation': 'Kode verifikasi akun DaraBaru',
    'mailer_templates_confirmation_content': template,
    'mailer_otp_length': 6,
    'mailer_otp_exp': 600,
    'mailer_autoconfirm': False,
}
endpoint = f"https://api.supabase.com/v1/projects/{env['SUPABASE_PROJECT_REF']}/config/auth"
request = urllib.request.Request(
    endpoint,
    data=json.dumps(payload).encode('utf-8'),
    headers={
        'Authorization': 'Bearer ' + env['SUPABASE_ACCESS_TOKEN'],
        'Content-Type': 'application/json',
        'User-Agent': 'DaraBaru-config/1.0',
    },
    method='PATCH',
)
with urllib.request.urlopen(request, timeout=30) as response:
    config = json.load(response)
for key in ('smtp_admin_email', 'smtp_sender_name', 'mailer_subjects_confirmation', 'mailer_otp_length', 'mailer_otp_exp', 'mailer_autoconfirm'):
    print(f'{key}: {config.get(key)}')
print('confirmation_template_uses_token:', '{{ .Token }}' in config.get('mailer_templates_confirmation_content', ''))
