"""Smoke test portal live. Hanya baca data, tidak mencetak identitas atau token."""
import re
from pathlib import Path
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
config = dict(line.split("=", 1) for line in (root / ".env").read_text(encoding="utf-8-sig").splitlines() if "=" in line)
failures = []
def check(name, action):
    try:
        action()
        print("PASS", name, flush=True)
    except Exception as exc:
        failures.append(name)
        print("FAIL", name, type(exc).__name__, re.sub(r"[^ ]+@[^ ]+", "[email]", (str(exc).splitlines() or [""])[0])[:160], flush=True)

def visit(path):
    page.goto(base + path, wait_until="domcontentloaded")
    page.wait_for_timeout(900)
    assert urlsplit(page.url).path.rstrip("/") == path.rstrip("/")
    assert page.locator("main").inner_text().strip()
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth + 1")

with sync_playwright() as pw:
    browser = pw.chromium.launch(channel="msedge")
    for portal in ["warga", "kader", "staff"]:
        base = f"https://{portal}.darabaru.online"
        context = browser.new_context(viewport={"width":1440 if portal=="staff" else 390,"height":850})
        page = context.new_page()
        page.set_default_timeout(6500)
        errors = []
        page.on("pageerror", lambda exc: errors.append(type(exc).__name__))
        page.goto(base + "/masuk")
        if portal == "warga":
            def signup():
                page.get_by_role("button",name="Buat akun",exact=True).first.click()
                assert page.locator("input[type=email]").is_visible()
                assert page.locator("input[type=password]").is_visible()
                page.locator("button[type=submit]").click()
                assert page.locator("input:invalid").count()
                page.reload()
            check("register: buka dan validasi isian wajib",signup)
        def login():
            page.locator("input[type=email]").fill(config["ADMIN_EMAIL"])
            page.locator("input[type=password]").fill(config["ADMIN_INITIAL_PASSWORD"])
            page.locator("button[type=submit]").click()
            page.wait_for_url(lambda url: urlsplit(url).path != "/masuk")
        check(portal+" login", login)
        paths={"warga":["/warga","/warga/daftar","/warga/keluarga","/warga/program","/warga/status","/warga/qr","/akun","/privasi"],"kader":["/","/formulir","/posyandu","/akun"],"staff":["/admin"]}[portal]
        for path in paths:
            check(portal+path,lambda:visit(path))
            if path=="/warga/qr":
                def switch():
                    page.get_by_role("button",name="QR saya").click()
                    assert page.get_by_role("button",name="QR saya").get_attribute("aria-pressed")=="true"
                    page.get_by_role("button",name="Pindai",exact=True).click()
                    page.get_by_text("Kamera belum tersedia",exact=True).wait_for()
                check("QR: switch dan kamera tidak tersedia",switch)
            if path=="/formulir":
                page.locator('a[href*="/formulir/"]').first.wait_for()
                links=page.locator('a[href*="/formulir/"]').evaluate_all("(xs)=>xs.map(x=>x.pathname)")
                print("Jumlah tautan formulir",len(set(links)),flush=True)
                if len(set(links)) != 7:
                    failures.append("katalog tujuh formulir")
                for link in sorted(set(links)):
                    def form():
                        visit(link)
                        field = page.locator("input[type=text]:visible, textarea:visible").first
                        field.fill("QA sementara")
                        assert field.input_value() == "QA sementara"
                    check(link,form)
        if errors: failures.append(portal+" JavaScript")
        print(portal,"pageerror",len(errors),flush=True)
        context.close()
    browser.close()
raise SystemExit(bool(failures))

