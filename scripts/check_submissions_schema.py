import json
import urllib.request
from pathlib import Path

root = Path('.')
values = {}
for line in (root / '.env').read_text().splitlines():
    if '=' in line and not line.lstrip().startswith('#'):
        k, v = line.split('=', 1)
        values[k.strip()] = v.strip()

def run_query(sql):
    req = urllib.request.Request(
        f"https://api.supabase.com/v1/projects/{values['SUPABASE_PROJECT_REF']}/database/query",
        json.dumps({'query': sql, 'read_only': True}).encode(),
        {'Authorization': 'Bearer ' + values['SUPABASE_ACCESS_TOKEN'], 'Content-Type': 'application/json'},
        method='POST'
    )
    with urllib.request.urlopen(req) as resp:
        return resp.read().decode()

print("--- Columns of kader_form_submissions ---")
print(run_query("""
SELECT column_name, data_type, is_nullable, column_default 
FROM information_schema.columns 
WHERE table_name = 'kader_form_submissions';
"""))

print("--- RLS Policies on kader_form_submissions ---")
print(run_query("""
SELECT polname, polcmd, polroles, polqual, polwithcheck 
FROM pg_policy 
WHERE polrelid = 'kader_form_submissions'::regclass;
"""))
