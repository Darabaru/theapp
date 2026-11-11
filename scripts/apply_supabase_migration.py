import json
import sys
import urllib.request
from pathlib import Path

root = Path(__file__).resolve().parents[1]
values = {}
for line in (root / '.env').read_text().splitlines():
    if '=' in line and not line.lstrip().startswith('#'):
        key, value = line.split('=', 1)
        values[key.strip()] = value.strip()
path = Path(sys.argv[1]).resolve()
if path.parent != root / 'supabase/migrations':
    raise SystemExit('Migration path must be in supabase/migrations')
sql = path.read_text()
ref = values['SUPABASE_PROJECT_REF']
base = f'https://api.supabase.com/v1/projects/{ref}/database'
headers = {'Authorization': 'Bearer ' + values['SUPABASE_ACCESS_TOKEN'], 'Content-Type': 'application/json'}

def post(endpoint, payload):
    request = urllib.request.Request(base + endpoint, json.dumps(payload).encode(), headers, method='POST')
    try:
        with urllib.request.urlopen(request, timeout=90) as response:
            return response.status, response.read().decode()
    except urllib.error.HTTPError as error:
        return error.code, error.read().decode()

status, body = post('/query', {'query': 'begin;\n' + sql + '\nrollback;', 'read_only': False})
print('dry_run_status', status)
if status not in (200, 201):
    print(body[:2000])
    raise SystemExit(1)
status, body = post('/migrations', {'name': path.stem, 'query': sql})
print('migration_status', status)
if status not in (200, 201):
    print(body[:2000])
    raise SystemExit(1)
