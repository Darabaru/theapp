"""
Check and update Supabase auth redirect URLs
"""
import urllib.request, urllib.error, json

ref = "zmahplgjxqdjohkpbjau"
access_token = "sbp_fc87b2cfca2a438910cf73420093e517dca5f791"

req = urllib.request.Request(
    f"https://api.supabase.com/v1/projects/{ref}/config/auth",
    headers={
        "Authorization": f"Bearer {access_token}",
        "Content-Type": "application/json",
        "User-Agent": "Mozilla/5.0",
    },
    method="GET"
)

try:
    with urllib.request.urlopen(req) as res:
        config = json.loads(res.read().decode())
        print("Current site_url:", config.get("site_url"))
        print("Current uri_allow_list:", config.get("uri_allow_list"))

        # Update redirect URLs to include all subdomains
        existing_uris = config.get("uri_allow_list") or ""
        uris_list = [u.strip() for u in existing_uris.split(",") if u.strip()]
        new_uris = [
            "https://darabaru.online/**",
            "https://warga.darabaru.online/**",
            "https://kader.darabaru.online/**",
            "https://staff.darabaru.online/**",
            "https://darabaru.pages.dev/**",
            "http://localhost:5173/**",
        ]
        for u in new_uris:
            if u not in uris_list:
                uris_list.append(u)

        patch_body = {
            "uri_allow_list": ",".join(uris_list)
        }
        patch_req = urllib.request.Request(
            f"https://api.supabase.com/v1/projects/{ref}/config/auth",
            data=json.dumps(patch_body).encode(),
            headers={
                "Authorization": f"Bearer {access_token}",
                "Content-Type": "application/json",
                "User-Agent": "Mozilla/5.0",
            },
            method="PATCH"
        )
        with urllib.request.urlopen(patch_req) as p_res:
            res_body = p_res.read().decode()
            print("Successfully updated uri_allow_list!")
            print(res_body[:200])

except urllib.error.HTTPError as e:
    print(f"Error {e.code}: {e.read().decode()}")
