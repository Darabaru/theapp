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
query = sys.stdin.read()
request = urllib.request.Request(
    f"https://api.supabase.com/v1/projects/{values['SUPABASE_PROJECT_REF']}/database/query",
    json.dumps({'query': query, 'read_only': True}).encode(),
    {'Authorization': 'Bearer ' + values['SUPABASE_ACCESS_TOKEN'], 'Content-Type': 'application/json'},
    method='POST',
)
try:
    with urllib.request.urlopen(request, timeout=60) as response:
        print(response.read().decode())
except urllib.error.HTTPError as error:
    print('HTTP', error.code, error.read().decode()[:1000])
    raise SystemExit(1)
