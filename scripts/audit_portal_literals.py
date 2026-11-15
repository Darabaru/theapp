"""Audit executable portal imports. Matches are for review; exit 1 on a regression."""
from pathlib import Path
import re
import sys

root = Path(__file__).resolve().parents[1] / "app"
imports = re.compile(r"""(?:\bfrom\s*|\bimport\s*\(?\s*)["'](\.[^"']+)["']""")
checks = {
    "known sample unit or person": r"kasih ibu rw 07|HOUSE-CIPONDOH07|astree\.kasihibu|kader-portrait\.png",
    "known sample account or bank number": r"russtan996@gmail\.com|0113705468101",
    "embedded Drive deployment": r"script\.google\.com/macros/s/[\w-]+",
    "demo import": r"""from\s+['"]\./(?:pilot|data|main)['"]""",
}
entry = re.search(r'<script type="module" src="([^"]+)"', (root / "index.html").read_text()).group(1)
pending = [root / entry.lstrip("/")]
seen = set()
findings = []
while pending:
    file = pending.pop().resolve()
    if file in seen:
        continue
    seen.add(file)
    source = file.read_text(encoding="utf-8-sig")
    for spec in imports.findall(source):
        base = file.parent / spec
        for candidate in (base, base.with_suffix(".tsx"), base.with_suffix(".ts"), base / "index.tsx", base / "index.ts"):
            if candidate.is_file() and candidate.suffix in {".ts", ".tsx", ".js", ".jsx"}:
                pending.append(candidate)
                break
    for i, line in enumerate(source.splitlines(), 1):
        for name, pattern in checks.items():
            if re.search(pattern, line, re.I):
                findings.append(f"{file.relative_to(root)}:{i} {name}")
print(f"{len(seen)} production modules; {len(findings)} known-pattern matches")
print("\n".join(findings))
sys.exit(bool(findings))
