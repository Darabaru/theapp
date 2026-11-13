import os
for root, dirs, files in os.walk('app/src'):
    for f in files:
        if f.endswith(('.tsx', '.ts', '.css', '.html')):
            p = os.path.join(root, f)
            with open(p, 'r', encoding='utf-8', errors='ignore') as fp:
                c = fp.read()
                for needle in ['Atur formulir', 'Mandat petugas', 'kelurahan']:
                    if needle.lower() in c.lower():
                        print(f'Found "{needle}" in {p}')
