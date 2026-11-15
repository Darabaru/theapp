with open('app/src/live.tsx', 'r', encoding='utf-8') as f:
    text = f.read()

# Add useScrollParallax above Shell
parallax_hook = '''function useScrollParallax() {
  const [hidden, setHidden] = useState(false);
  const prevY = useRef(0);

  useEffect(() => {
    let ticking = false;
    const onScroll = () => {
      if (!ticking) {
        window.requestAnimationFrame(() => {
          const y = window.pageYOffset || document.documentElement.scrollTop || 0;
          const diff = y - prevY.current;

          // Parallax auto-hide: when scrolling down past 35px, hide topbar
          if (diff > 8 && y > 35) {
            setHidden(true);
          } else if (diff < -8 || y <= 15) {
            // When scrolling up or near the top, reveal topbar
            setHidden(false);
          }
          prevY.current = Math.max(0, y);
          ticking = false;
        });
        ticking = true;
      }
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return hidden;
}
'''

assert 'function Shell(' in text, 'Shell function not found'
text = text.replace('function Shell(', parallax_hook + '\nfunction Shell(', 1)

# Inside Shell, add const isHeaderHidden = useScrollParallax();
shell_start = 'const isAuthPage = location.pathname === \'/masuk\';'
shell_start_new = 'const isAuthPage = location.pathname === \'/masuk\';\n  const isHeaderHidden = useScrollParallax();'
assert shell_start in text, 'shell_start not found'
text = text.replace(shell_start, shell_start_new, 1)

# Replace <header className="pilot-topbar">...</header>
old_header_start = '{!isAuthPage ? (\n        <header className="pilot-topbar">'
old_header_end = '</header>\n      ) : null}'

start_idx = text.find(old_header_start)
assert start_idx != -1, 'old_header_start not found'
end_idx = text.find(old_header_end, start_idx)
assert end_idx != -1, 'old_header_end not found'
old_header = text[start_idx:end_idx + len(old_header_end)]

new_header = '''{!isAuthPage ? (
        <header className={`pilot-topbar${isHeaderHidden ? ' topbar-hidden' : ''}`}>
          <div className="topbar-left" style={{display:'flex', alignItems:'center'}}>
            {session ? (
              <KaderAccountMenu session={session}/>
            ) : (
              <Link to="/masuk" className="topbar-avatar-btn" aria-label="Masuk ke Akun">
                <UserRound size={20} color="#475569"/>
              </Link>
            )}
          </div>

          <div className="topbar-right" style={{display:'flex', alignItems:'center', gap:'10px', marginLeft:'auto'}}>
            {session ? (
              <TopbarNotifications tasks={tasks} session={session} portal={portal}/>
            ) : null}

            {session && isKader ? (
              <RoleModeSwitcher
                session={session}
                currentPortal={portal === 'kader' ? 'kader' : portal === 'staff' ? 'staff' : 'warga'}
                isKader={!!isKader}
                isAdmin={!!isAdmin}
                iconOnly={true}
              />
            ) : null}

            {!session ? (
              <Link className="top-auth-btn" to="/masuk"><LogIn size={16}/> Masuk</Link>
            ) : null}
          </div>
        </header>
      ) : null}'''

text = text.replace(old_header, new_header, 1)

# Replace KaderNotifications with TopbarNotifications and KaderAccountMenu
old_kader_notif_start = 'function KaderNotifications({tasks}:{tasks:Task[]}) {'
kader_notif_idx = text.find(old_kader_notif_start)
assert kader_notif_idx != -1, 'kader_notif_idx not found'

# find end of KaderAccountMenu
old_menu_start = 'function KaderAccountMenu({session}:{session:Session}) {'
menu_idx = text.find(old_menu_start)
assert menu_idx != -1, 'menu_idx not found'
menu_end_str = '</dialog>\n  </>;\n}'
menu_end_idx = text.find(menu_end_str, menu_idx)
assert menu_end_idx != -1, 'menu_end_idx not found'

old_notif_and_menu = text[kader_notif_idx:menu_end_idx + len(menu_end_str)]

new_notif_and_menu = '''function TopbarNotifications({tasks, session, portal}:{tasks:Task[]; session:Session; portal:string}) {
  const dialog=useRef<HTMLDialogElement>(null);
  const pending=tasks.filter(task=>task.status==='assigned');
  const count = portal === 'kader' ? pending.length : 0;

  return <>
    <button
      type="button"
      className="topbar-icon-btn topbar-notification-btn"
      aria-label={'Notifikasi' + (count > 0 ? `, ${count} tugas aktif` : '')}
      aria-haspopup="dialog"
      onClick={()=>dialog.current?.showModal()}
    >
      <Bell size={19} strokeWidth={2.2}/>
      {count > 0 && <span className="topbar-badge">{count}</span>}
    </button>
    <dialog ref={dialog} className="header-dialog" aria-labelledby="notifications-title">
      <header><h2 id="notifications-title">Notifikasi</h2><button type="button" aria-label="Tutup notifikasi" onClick={()=>dialog.current?.close()}><X size={20}/></button></header>
      <div className="header-dialog-body">
        {portal === 'kader' ? (
          pending.length===0?<p>Belum ada tugas aktif untuk Anda.</p>:pending.map(task=>
            <Link key={task.id} to="/verifikasi" onClick={()=>dialog.current?.close()}>
              <ClipboardCheck size={20}/><span><strong>{task.full_name || 'Kunjungan warga'}</strong><small>{task.due_on ? new Date(task.due_on).toLocaleDateString('id-ID') : 'Jadwal belum ditentukan'} · Buka tugas</small></span><ArrowRight size={16}/>
            </Link>)
        ) : (
          <div style={{padding:'8px 4px'}}>
            <p style={{fontSize:'0.88rem', color:'#475569', margin:'0 0 10px'}}>
              Pemberitahuan dan jadwal kegiatan warga aktif.
            </p>
            <Link to="/warga/status" onClick={()=>dialog.current?.close()} style={{display:'flex', alignItems:'center', gap:'8px', padding:'10px 12px', background:'#f8fafc', borderRadius:'10px', textDecoration:'none', color:'#0284c7', fontWeight:600, fontSize:'0.85rem'}}>
              <ShieldCheck size={18}/><span>Pantau status pendaftaran &amp; bantuan</span><ArrowRight size={15} style={{marginLeft:'auto'}}/>
            </Link>
          </div>
        )}
      </div>
    </dialog>
  </>;
}

function KaderAccountMenu({session}:{session:Session}) {
  const menu=useRef<HTMLDialogElement>(null);
  const [message,setMessage]=useState('');
  const [busy,setBusy]=useState(false);
  const name=session.user.user_metadata?.display_name || session.user.email || 'Akun saya';
  const photo=session.user.user_metadata?.avatar_url || localStorage.getItem('darabaru_avatar_'+session.user.id);
  async function logout(){
    if(!client || busy)return;
    setBusy(true);
    try {
      const {error}=await client.auth.signOut();
      if(error)throw error;
      window.location.replace('/masuk');
    }catch{setMessage('Gagal keluar. Coba lagi.');setBusy(false)}
  }
  return <>
    <button type="button" className="topbar-avatar-btn" aria-haspopup="dialog" onClick={()=>menu.current?.showModal()} aria-label={'Menu akun ' + name}>
      {photo ? (
        <img src={photo} alt={name} className="topbar-avatar-img"/>
      ) : (
        <div className="topbar-avatar-placeholder">
          {(name[0] || 'U').toUpperCase()}
        </div>
      )}
    </button>
    <dialog ref={menu} id="kader-account-menu" className="header-dialog" aria-labelledby="account-dialog-title">
      <header><h2 id="account-dialog-title">Akun Saya</h2><button type="button" aria-label="Tutup akun" onClick={()=>menu.current?.close()}><X size={20}/></button></header>
      <div className="header-dialog-body">
        <div style={{display:'flex', alignItems:'center', gap:'12px', padding:'6px 0 14px', borderBottom:'1px solid #e2e8f0', marginBottom:'10px'}}>
          <div className="topbar-avatar-btn" style={{width:'46px', height:'46px'}}>
            {photo ? <img src={photo} alt={name} className="topbar-avatar-img"/> : <div className="topbar-avatar-placeholder" style={{fontSize:'1.1rem'}}>{(name[0] || 'U').toUpperCase()}</div>}
          </div>
          <div style={{minWidth:0, flex:1}}>
            <strong style={{display:'block', fontSize:'0.95rem', color:'#0f172a', overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap'}}>{name}</strong>
            <small style={{display:'block', color:'#64748b', fontSize:'0.78rem', overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap'}}>{session.user.email}</small>
          </div>
        </div>
        <Link to="/akun" onClick={()=>menu.current?.close()} style={{display:'flex', alignItems:'center', gap:'10px', padding:'10px 12px', borderRadius:'10px', textDecoration:'none', color:'#1e293b', fontWeight:600, fontSize:'0.88rem'}}>
          <UserRound size={18} color="#0284c7"/>
          <span>Profil &amp; Pengaturan Foto</span>
        </Link>
        <button type="button" disabled={busy} onClick={()=>void logout()} style={{display:'flex', alignItems:'center', gap:'10px', padding:'10px 12px', borderRadius:'10px', border:'none', background:'transparent', color:'#ef4444', fontWeight:600, fontSize:'0.88rem', cursor:'pointer', width:'100%', textAlign:'left'}}>
          <LogOut size={18}/>
          <span>{busy ? 'Sedang keluar…' : 'Keluar dari Akun'}</span>
        </button>
        {message && <p role="alert" style={{color:'#ef4444', fontSize:'0.8rem', margin:'8px 0 0'}}>{message}</p>}
      </div>
    </dialog>
  </>;
}'''

text = text.replace(old_notif_and_menu, new_notif_and_menu, 1)

with open('app/src/live.tsx', 'w', encoding='utf-8', newline='') as f:
    f.write(text)
print('live.tsx topbar updated successfully')
