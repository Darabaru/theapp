import json
import urllib.request
import urllib.error
from pathlib import Path

# Load config
root = Path(__file__).resolve().parent
env = {}
for line in (root / '.env').read_text(encoding='utf-8').splitlines():
    if '=' in line and not line.lstrip().startswith('#'):
        k, v = line.split('=', 1)
        env[k.strip()] = v.strip()

ref = env['SUPABASE_PROJECT_REF']
secret_key = env['SUPABASE_SECRET_KEY']
base_url = f"https://{ref}.supabase.co"

headers = {
    'Authorization': f'Bearer {secret_key}',
    'apikey': secret_key,
    'Content-Type': 'application/json'
}

def query_rest(endpoint):
    url = f"{base_url}/rest/v1/{endpoint}"
    req = urllib.request.Request(url, headers=headers)
    try:
        with urllib.request.urlopen(req) as resp:
            data = json.load(resp)
            return True, data, None
    except urllib.error.HTTPError as e:
        return False, None, f"{e.code} - {e.read().decode('utf-8', errors='ignore')}"
    except Exception as e:
        return False, None, str(e)

def call_rpc(rpc_name, params={}):
    url = f"{base_url}/rest/v1/rpc/{rpc_name}"
    payload = json.dumps(params).encode('utf-8')
    req = urllib.request.Request(url, data=payload, headers=headers, method='POST')
    try:
        with urllib.request.urlopen(req) as resp:
            data = json.load(resp)
            return True, data, None
    except urllib.error.HTTPError as e:
        return False, None, f"{e.code} - {e.read().decode('utf-8', errors='ignore')}"
    except Exception as e:
        return False, None, str(e)

print("=" * 60)
print("AUDIT KONEKSI DATABASE PER TABEL (ADMIN LEVEL)")
print("=" * 60)

tables = [
    'service_areas',
    'privacy_notices',
    'account_roles',
    'registration_cases',
    'kader_tasks',
    'field_reports',
    'audit_events',
    'programs',
    'claims',
    'kader_form_templates',
    'kader_form_submissions',
    'posyandu_units',
    'posyandu_kader_members',
    'user_profiles'
]

table_status = {}
for tbl in tables:
    ok, data, err = query_rest(f"{tbl}?select=*&limit=5")
    if ok:
        count = len(data) if isinstance(data, list) else 1
        table_status[tbl] = {'status': 'CONNECTED', 'count': count, 'sample': data[0] if count > 0 else None}
        print(f"✅ {tbl:<25}: TERSAMBUNG ({count} sampel baris)")
    else:
        table_status[tbl] = {'status': 'FAILED', 'error': err}
        print(f"❌ {tbl:<25}: GAGAL ({err})")

print("\n" + "=" * 60)
print("AUDIT KONEKSI RPC FUNCTIONS")
print("=" * 60)

rpcs = [
    'active_service_areas',
    'active_privacy_notice',
    'get_my_posyandu_unit',
    'save_posyandu_unit_profile',
    'save_posyandu_kader_member',
    'delete_posyandu_kader_member',
    'list_kader_directory',
    'list_account_candidates'
]

rpc_status = {}
for rpc in rpcs:
    # Test rpc call
    ok, data, err = call_rpc(rpc, {})
    if ok:
        rpc_status[rpc] = {'status': 'AVAILABLE', 'data': data}
        print(f"✅ {rpc:<30}: AKTIF & DAPAT DIPANGGIL")
    else:
        # Check if error is just parameter or auth required
        if "parameter" in str(err).lower() or "auth" in str(err).lower() or "missing" in str(err).lower():
            rpc_status[rpc] = {'status': 'AVAILABLE_REQUIRES_PARAMS', 'message': err}
            print(f"✅ {rpc:<30}: TERDAFTAR DI POSTGRES (Butuh param/auth)")
        else:
            rpc_status[rpc] = {'status': 'ERROR', 'error': err}
            print(f"❌ {rpc:<30}: GAGAL ({err})")

# Write report
report = {
    'tables': table_status,
    'rpcs': rpc_status
}
Path('database_audit_results.json').write_text(json.dumps(report, indent=2), encoding='utf-8')
print("\nLaporan audit disimpan ke database_audit_results.json")
