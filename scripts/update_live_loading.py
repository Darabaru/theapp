with open('app/src/live.tsx', 'r', encoding='utf-8') as f:
    text = f.read()

target1 = 'if(!authReady) return <div className="live-loading">Memuat layanan…</div>;'
target2 = '{loading && data.areas.length === 0 ? <p className="live-loading">Memuat data…</p> : ('

rep1 = 'if(!authReady) return <div className="live-loading"><div className="family-spinner"/></div>;'
rep2 = '{loading && data.areas.length === 0 ? null : ('

assert target1 in text, 'target1 not found'
assert target2 in text, 'target2 not found'
text = text.replace(target1, rep1, 1)
text = text.replace(target2, rep2, 1)

with open('app/src/live.tsx', 'w', encoding='utf-8', newline='') as f:
    f.write(text)
print('live.tsx loading states replaced successfully')
