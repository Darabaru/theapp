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

print("--- Foreign keys of kader_form_submissions ---")
print(run_query("""
SELECT
    tc.table_schema, 
    tc.constraint_name, 
    tc.table_name, 
    kcu.column_name, 
    ccu.table_schema AS foreign_table_schema,
    ccu.table_name AS foreign_table_name,
    ccu.column_name AS foreign_column_name 
FROM information_schema.table_constraints AS tc 
JOIN information_schema.key_column_usage AS kcu
    ON tc.constraint_name = kcu.constraint_name
    AND tc.table_schema = kcu.table_schema
JOIN information_schema.constraint_column_usage AS ccu
    ON ccu.constraint_name = tc.constraint_name
WHERE tc.table_name = 'kader_form_submissions';
"""))
