"""
Add CNAME DNS records for warga, kader, staff subdomains in Cloudflare
and register them as custom domains on Cloudflare Pages project
"""
import urllib.request, urllib.error, json

CLOUDFLARE_API_TOKEN = "cfat_Tf3XzTitJyh22L2g4A1IPRHPwGqkEcfN2HYT5PFPd0f4dcd8"
CLOUDFLARE_ACCOUNT_ID = "beccdef5d2d8fce3218bd4520ce60aba"
ZONE_ID = None  # will be fetched
PAGES_PROJECT = "darabaru"
DOMAIN = "darabaru.online"
SUBDOMAINS = ["warga", "kader", "staff"]

def cf_request(method, path, body=None):
    url = f"https://api.cloudflare.com/client/v4{path}"
    data = json.dumps(body).encode() if body else None
    req = urllib.request.Request(
        url, data=data,
        headers={
            "Authorization": f"Bearer {CLOUDFLARE_API_TOKEN}",
            "Content-Type": "application/json",
            "User-Agent": "Mozilla/5.0",
        },
        method=method
    )
    with urllib.request.urlopen(req) as res:
        return json.loads(res.read().decode())

# 1. Get Zone ID
print("1. Fetching Zone ID...")
zones = cf_request("GET", f"/zones?name={DOMAIN}")
ZONE_ID = zones["result"][0]["id"]
print(f"   Zone ID: {ZONE_ID}")

# 2. Add CNAME DNS records
print("\n2. Adding CNAME DNS records...")
# First check existing records
existing = cf_request("GET", f"/zones/{ZONE_ID}/dns_records?type=CNAME")
existing_names = {r["name"] for r in existing.get("result", [])}

for sub in SUBDOMAINS:
    fqdn = f"{sub}.{DOMAIN}"
    if fqdn in existing_names:
        print(f"   SKIP {fqdn} — already exists")
        continue
    result = cf_request("POST", f"/zones/{ZONE_ID}/dns_records", {
        "type": "CNAME",
        "name": sub,
        "content": "darabaru.pages.dev",
        "ttl": 1,  # auto
        "proxied": True
    })
    if result.get("success"):
        print(f"   OK   {fqdn} -> darabaru.pages.dev (proxied)")
    else:
        print(f"   ERR  {fqdn}: {result.get('errors')}")

# 3. Add custom domains to Cloudflare Pages
print("\n3. Adding custom domains to Pages project...")
for sub in SUBDOMAINS:
    hostname = f"{sub}.{DOMAIN}"
    try:
        result = cf_request(
            "POST",
            f"/accounts/{CLOUDFLARE_ACCOUNT_ID}/pages/projects/{PAGES_PROJECT}/domains",
            {"name": hostname}
        )
        if result.get("success"):
            print(f"   OK   {hostname} added to Pages")
        else:
            errs = result.get("errors", [])
            if any("already" in str(e).lower() for e in errs):
                print(f"   SKIP {hostname} — already a custom domain")
            else:
                print(f"   ERR  {hostname}: {errs}")
    except urllib.error.HTTPError as e:
        body = e.read().decode()
        if "already" in body.lower() or "409" in str(e.code):
            print(f"   SKIP {hostname} — already a custom domain")
        else:
            print(f"   ERR  {hostname} ({e.code}): {body[:200]}")

print("\nDone!")
