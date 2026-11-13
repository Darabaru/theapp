import re

path = r"E:\darabaru\app\src\main.tsx"
with open(path, "r", encoding="utf-8") as f:
    code = f.read()

# 1. Update roleNav
old_roleNav = """const roleNav:{[K in Role]:{to:string,label:string,icon:LucideIcon}[]}={
 warga:[{to:'/warga',label:'Beranda',icon:Home},{to:'/warga/program',label:'Program',icon:Gift},{to:'/warga/klaim',label:'Klaim',icon:ClipboardList},{to:'/warga/notifikasi',label:'Notifikasi',icon:Bell},{to:'/warga/profil',label:'Profil',icon:UserRound}],
 dewan:[{to:'/dewan',label:'Dasbor',icon:Home},{to:'/dewan/program',label:'Program',icon:Gift},{to:'/dewan/program/baru',label:'Buat',icon:Plus},{to:'/dewan/hasil',label:'Hasil',icon:ChartNoAxesCombined},{to:'/dewan/akun',label:'Akun',icon:UserRound}],
 darabaru:[{to:'/darabaru',label:'Dasbor',icon:Home},{to:'/darabaru/program',label:'Program',icon:Gift},{to:'/darabaru/klaim',label:'Klaim',icon:ClipboardCheck},{to:'/darabaru/jadwal',label:'Jadwal',icon:CalendarDays},{to:'/darabaru/pengaturan',label:'Lainnya',icon:Menu}]
};"""

new_roleNav = """const roleNav:{[K in Role]:{to:string,label:string,icon:LucideIcon}[]}={
 warga:[{to:'/warga',label:'Beranda',icon:Home},{to:'/warga/program',label:'Program',icon:Gift},{to:'/warga/klaim',label:'Klaim',icon:ClipboardList},{to:'/warga/notifikasi',label:'Notifikasi',icon:Bell},{to:'/warga/profil',label:'Profil',icon:UserRound}],
 kader:[{to:'/kader',label:'Konsol',icon:Home},{to:'/kader/verifikasi',label:'Verifikasi',icon:ClipboardCheck},{to:'/kader/form',label:'Formulir',icon:ClipboardList},{to:'/kader/hub',label:'Stasiun Cetak',icon:Download},{to:'/kader/dompet',label:'Dompet DAUN',icon:Wallet}],
 dewan:[{to:'/dewan',label:'Dasbor',icon:Home},{to:'/dewan/program',label:'Program',icon:Gift},{to:'/dewan/program/baru',label:'Buat',icon:Plus},{to:'/dewan/hasil',label:'Hasil',icon:ChartNoAxesCombined},{to:'/dewan/akun',label:'Akun',icon:UserRound}],
 darabaru:[{to:'/darabaru',label:'Dasbor',icon:Home},{to:'/darabaru/program',label:'Program',icon:Gift},{to:'/darabaru/klaim',label:'Klaim',icon:ClipboardCheck},{to:'/darabaru/jadwal',label:'Jadwal',icon:CalendarDays},{to:'/darabaru/pengaturan',label:'Lainnya',icon:Menu}]
};"""

code = code.replace(old_roleNav, new_roleNav)

# 2. Update allLinks
old_allLinks = """const allLinks:{[K in Role]:{to:string,label:string,icon:LucideIcon}[]}={
 warga:[...roleNav.warga,{to:'/warga/bantuan',label:'Bantuan',icon:HelpCircle},{to:'/warga/masukan',label:'Masukan',icon:MessageSquare}],
 dewan:[...roleNav.dewan,{to:'/dewan/profil',label:'Profil publik',icon:UserRound},{to:'/dewan/notifikasi',label:'Notifikasi',icon:Bell},{to:'/dewan/kuota',label:'Kuota & sumber daya',icon:Boxes},{to:'/dewan/aktivitas',label:'Aktivitas',icon:History}],
 darabaru:[...roleNav.darabaru,{to:'/darabaru/rekonsiliasi',label:'Rekonsiliasi',icon:Boxes},{to:'/darabaru/keluhan',label:'Keluhan',icon:MessageSquare},{to:'/darabaru/laporan',label:'Laporan',icon:ChartNoAxesCombined},{to:'/darabaru/audit',label:'Audit',icon:History}]
};"""

new_allLinks = """const allLinks:{[K in Role]:{to:string,label:string,icon:LucideIcon}[]}={
 warga:[...roleNav.warga,{to:'/warga/bantuan',label:'Bantuan',icon:HelpCircle},{to:'/warga/masukan',label:'Masukan',icon:MessageSquare}],
 kader:[...roleNav.kader,{to:'/kader/warga',label:'Daftar Warga Binaan',icon:Users},{to:'/kader/panduan',label:'SOP Kemenkes/Kemensos',icon:HelpCircle}],
 dewan:[...roleNav.dewan,{to:'/dewan/profil',label:'Profil publik',icon:UserRound},{to:'/dewan/notifikasi',label:'Notifikasi',icon:Bell},{to:'/dewan/kuota',label:'Kuota & sumber daya',icon:Boxes},{to:'/dewan/aktivitas',label:'Aktivitas',icon:History}],
 darabaru:[...roleNav.darabaru,{to:'/darabaru/rekonsiliasi',label:'Rekonsiliasi',icon:Boxes},{to:'/darabaru/keluhan',label:'Keluhan',icon:MessageSquare},{to:'/darabaru/laporan',label:'Laporan',icon:ChartNoAxesCombined},{to:'/darabaru/audit',label:'Audit',icon:History}]
};"""

code = code.replace(old_allLinks, new_allLinks)

# 3. Update roleFromPath
old_rfp = "function roleFromPath(path:string):Role{return path.startsWith('/dewan')?'dewan':path.startsWith('/darabaru')?'darabaru':'warga'}"
new_rfp = "function roleFromPath(path:string):Role{return path.startsWith('/kader')?'kader':path.startsWith('/dewan')?'dewan':path.startsWith('/darabaru')?'darabaru':'warga'}"
code = code.replace(old_rfp, new_rfp)

# 4. Update displayName
old_dn = "const displayName=role==='warga'?config.citizen.name:role==='dewan'?config.dewan.name:config.operator.name;"
new_dn = "const displayName=role==='warga'?config.citizen.name:role==='kader'?config.kader.name:role==='dewan'?config.dewan.name:config.operator.name;"
code = code.replace(old_dn, new_dn)

# 5. Update role-switch in sidebar
old_rs = """<div className="role-switch" aria-label="Pilih pengalaman"><Link className={role==='warga'?'selected':''} to="/warga">Warga</Link><Link className={role==='dewan'?'selected':''} to="/dewan">Dewan</Link><Link className={role==='darabaru'?'selected':''} to="/darabaru">DaraBaru</Link></div>"""
new_rs = """<div className="role-switch" aria-label="Pilih pengalaman"><Link className={role==='warga'?'selected':''} to="/warga">Warga</Link><Link className={role==='kader'?'selected':''} to="/kader">Kader</Link><Link className={role==='dewan'?'selected':''} to="/dewan">Dewan</Link><Link className={role==='darabaru'?'selected':''} to="/darabaru">DaraBaru</Link></div>"""
code = code.replace(old_rs, new_rs)

# 6. Update select mobile
old_sel = """<select aria-label="Pilih ruang demo" value={role} onChange={e=>nav(`/${e.target.value}`)}><option value="warga">Warga</option><option value="dewan">Dewan</option><option value="darabaru">DaraBaru</option></select>"""
new_sel = """<select aria-label="Pilih ruang demo" value={role} onChange={e=>nav(`/${e.target.value}`)}><option value="warga">Warga</option><option value="kader">Kader</option><option value="dewan">Dewan</option><option value="darabaru">DaraBaru</option></select>"""
code = code.replace(old_sel, new_sel)

# 7. Update brand tagline and eyebrow
old_tag = "{role==='warga'?'Satu Pintu Layanan Warga':role==='dewan'?'Program untuk warga':'Operasional DaraBaru'}"
new_tag = "{role==='warga'?'Satu Pintu Layanan Warga':role==='kader'?'Konsol Lapangan Kader':role==='dewan'?'Program untuk warga':'Operasional DaraBaru'}"
code = code.replace(old_tag, new_tag)

old_eye = "{role==='warga'?'Ruang Warga':role==='dewan'?'Ruang Pengusul':'Ruang Operasional'}"
new_eye = "{role==='warga'?'Ruang Warga':role==='kader'?'Konsol Kader Lapangan':role==='dewan'?'Ruang Pengusul':'Ruang Operasional'}"
code = code.replace(old_eye, new_eye)

# 8. Update Routes
old_routes = """<Route path="/" element={<Navigate to="/warga" replace/>}/><Route path="/warga/*" element={<Citizen/>}/><Route path="/dewan/*" element={<Dewan/>}/><Route path="/darabaru/*" element={<Operator/>}/><Route path="*" element={<NotFound/>}/>"""
new_routes = """<Route path="/" element={<Navigate to="/warga" replace/>}/><Route path="/warga/*" element={<Citizen/>}/><Route path="/kader/*" element={<Kader/>}/><Route path="/dewan/*" element={<Dewan/>}/><Route path="/darabaru/*" element={<Operator/>}/><Route path="*" element={<NotFound/>}/>"""
code = code.replace(old_routes, new_routes)

# 9. Append Kader component before createRoot
kader_component = """
// ============================================================================
// KONSOL KADER LAPANGAN (IBU MAYANTI - BLOK D CIPONDOH INDAH)
// ============================================================================
function Kader(){
  return (
    <Routes>
      <Route index element={<KaderHome/>}/>
      <Route path="verifikasi" element={<KaderVerify/>}/>
      <Route path="form" element={<KaderForms/>}/>
      <Route path="hub" element={<KaderPrintHub/>}/>
      <Route path="warga" element={<KaderWarga/>}/>
      <Route path="dompet" element={<KaderDompet/>}/>
      <Route path="panduan" element={<KaderGuide/>}/>
    </Routes>
  );
}

function KaderHome(){
  const [balance, setBalance] = useState(config.kader.daunBalance);
  return (
    <div className="home-page kader-home">
      <div className="hero operator-hero" style={{background:'linear-gradient(135deg, #0F766E, #115E59)'}}>
        <div className="hero-content">
          <span className="hero-kicker" style={{background:'rgba(255,255,255,0.2)', color:'#fff'}}>KONSOL KADER LAPANGAN · RW 06</span>
          <p className="hero-title" style={{color:'#fff'}}>Halo, {config.kader.name}!</p>
          <p style={{color:'#CCFBF1'}}>{config.kader.role} — {config.kader.area}</p>
          <div style={{marginTop:12, display:'flex', gap:8, flexWrap:'wrap'}}>
            <Link className="button light" to="/kader/verifikasi"><ClipboardCheck size={16}/> Verifikasi Warga (+5 DAUN)</Link>
            <Link className="button secondary" style={{background:'rgba(255,255,255,0.15)', color:'#fff', border:'none'}} to="/kader/form"><ClipboardList size={16}/> 12 Form Resmi</Link>
          </div>
        </div>
      </div>

      <div className="operator-id-card">
        <span className="operator-id-icon" style={{background:'#0D9488', color:'#fff'}}><ShieldCheck size={32}/></span>
        <div>
          <small>ID KADER RESMI · FORMENGINE DARABARU</small>
          <h2>{config.kader.name}</h2>
          <span><MapPin size={14}/> {config.kader.area} · Kode Rujukan: <strong>{config.kader.code}</strong></span>
        </div>
      </div>

      <div className="content">
        <Section title="Ringkasan Kinerja Lapangan">
          <div className="stats-grid">
            <Stat label="Saldo Dompet" value={`${balance} DAUN 🍃`} icon={Wallet} detail="Setara Rp 45.000 (Tukar Beras 5kg)"/>
            <Stat label="Keluarga Terdata" value="18 KK" icon={Users} detail="Blok D RT 01 - 04"/>
            <Stat label="Menunggu Verifikasi" value="4 KK" icon={ClipboardList} detail="Survei door-to-door"/>
            <Stat label="Stasiun Cetak Hub" value="ONLINE" icon={Download} detail="Kertas & Tinta Gratis Siap"/>
          </div>
        </Section>

        <Section title="Menu Utama Kader Lapangan">
          <div className="quick-grid">
            <CardLink to="/kader/verifikasi" icon={ClipboardCheck} title="Verifikasi Warga" description="Dapatkan +5 DAUN per KK lolos" tone="green"/>
            <CardLink to="/kader/form" icon={ClipboardList} title="12 Formulir Resmi" description="Kemensos, Posyandu ILP, SPM" tone="blue"/>
            <CardLink to="/kader/hub" icon={Download} title="Stasiun Cetak Hub" description="Cetak dokumen fisik ber-watermark gratis" tone="purple"/>
            <CardLink to="/kader/dompet" icon={Wallet} title="Tukar Sembako" description="Tukar DAUN ke Beras di Warung RW" tone="amber"/>
          </div>
        </Section>

        <Section title="Warga Siap Verifikasi (Blok D)">
          <div className="stack">
            <div className="list-card">
              <span className="list-icon" style={{color:'#D97706'}}><Users size={20}/></span>
              <span className="list-main">
                <strong>Ahmad Subagja (KK: 3671041205800001)</strong>
                <small>RT 01 / RW 06 · Kategori: Usulan Bansos DTKS</small>
              </span>
              <Link className="button primary" style={{padding:'6px 12px', fontSize:13}} to="/kader/verifikasi">Verifikasi <ArrowRight size={14}/></Link>
            </div>
            <div className="list-card">
              <span className="list-icon" style={{color:'#D97706'}}><Users size={20}/></span>
              <span className="list-main">
                <strong>Pak Joko Widodo (KK: 3671041205800003)</strong>
                <small>RT 03 / RW 06 · Kategori: Balita Risiko Stunting (TPK)</small>
              </span>
              <Link className="button primary" style={{padding:'6px 12px', fontSize:13}} to="/kader/verifikasi">Verifikasi <ArrowRight size={14}/></Link>
            </div>
          </div>
        </Section>
      </div>
    </div>
  );
}

function KaderVerify(){
  const [verifiedList, setVerifiedList] = useState<Record<string, boolean>>({
    '3671041205800002': true, // Bu Siti Rohmah
    '3671041205800004': true  // Ibu Aminah
  });
  const [successMsg, setSuccessMsg] = useState('');

  const warga = [
    { nik: '3671041205800001', name: 'Ahmad Subagja', alamat: 'Blok D No. 12, RT 01/RW 06', cat: 'Bansos DTKS Pangan' },
    { nik: '3671041205800002', name: 'Bu Siti Rohmah', alamat: 'Blok D No. 24, RT 02/RW 06', cat: 'Posyandu Ibu Hamil & Balita' },
    { nik: '3671041205800003', name: 'Pak Joko Widodo', alamat: 'Blok D No. 05, RT 03/RW 06', cat: 'TPK Stunting & Rumah Sehat STBM' },
    { nik: '3671041205800004', name: 'Ibu Aminah', alamat: 'Blok D No. 18, RT 04/RW 06', cat: 'SPM Beasiswa Pendidikan' },
  ];

  const handleVerify = (nik: string, name: string) => {
    setVerifiedList(prev => ({...prev, [nik]: true}));
    setSuccessMsg(`Berhasil! ${name} telah diverifikasi. +5 DAUN ditambahkan ke dompet Mayanti.`);
    setTimeout(() => setSuccessMsg(''), 4000);
  };

  return (
    <Page title="Verifikasi Warga Lapangan" kicker="SURVEI GROUND TRUTH BLOK D" back="/kader">
      {successMsg && (
        <div style={{background:'#ECFDF5', border:'1px solid #10B981', color:'#065F46', padding:12, borderRadius:8, marginBottom:16, display:'flex', alignItems:'center', gap:8}}>
          <CheckCircle2 size={18}/> <strong>{successMsg}</strong>
        </div>
      )}
      <p style={{marginBottom:16, color:'#475569', fontSize:14}}>
        Cocokkan KTP fisik dan foto kondisi rumah warga. Menekan tombol verifikasi akan mengaktifkan kupon sembako warga dan menyuntikkan <strong>+5 DAUN</strong> ke dompet Anda.
      </p>

      <div className="stack">
        {warga.map((w) => {
          const isDone = !!verifiedList[w.nik];
          return (
            <div className="card detail-block" key={w.nik} style={{display:'flex', justifyContent:'space-between', alignItems:'center', gap:12}}>
              <div>
                <div style={{display:'flex', alignItems:'center', gap:8, marginBottom:4}}>
                  <strong style={{fontSize:16}}>{w.name}</strong>
                  <span className={`status ${isDone ? 'status-confirmed' : 'status-submitted'}`}>
                    {isDone ? 'TERVERIFIKASI' : 'PERLU VERIFIKASI'}
                  </span>
                </div>
                <div style={{color:'#64748B', fontSize:13}}>NIK: {w.nik} · {w.alamat}</div>
                <small style={{color:'#0F766E', fontWeight:600}}>{w.cat}</small>
              </div>

              <div>
                {isDone ? (
                  <span style={{color:'#059669', fontSize:13, fontWeight:600, display:'flex', alignItems:'center', gap:4}}>
                    <CheckCircle2 size={16}/> Kupon Beras Aktif
                  </span>
                ) : (
                  <button 
                    className="button primary" 
                    type="button"
                    style={{padding:'8px 14px', fontSize:13}}
                    onClick={() => handleVerify(w.nik, w.name)}
                  >
                    Verifikasi (+5 DAUN)
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </Page>
  );
}

function KaderForms(){
  const forms = [
    { id: '1', title: '01. Formulir Pendataan Bansos DTKS', instansi: 'Kemensos RI / Dinsos Kota Tangerang', doc: 'PDF & DOCX Ber-Watermark DARABARU' },
    { id: '2', title: '02. Instrumen 6 SPM Pendidikan Kota Tangerang', instansi: 'Dinas Pendidikan & Kelurahan Cipondoh Indah', doc: 'Daftar Isian Siswa + Foto Rumah' },
    { id: '3', title: '03. Monitoring 5 Pilar STBM Rumah Sehat', instansi: 'Dinas Kesehatan Kota Tangerang', doc: 'Pemeriksaan Jamban Sehat & Saluran Got SPAL' },
    { id: '4', title: '04. Formulir Kunjungan Rumah Kader Posyandu ILP', instansi: 'Kemenkes RI / Puskesmas Cipondoh', doc: 'Integrasi Layanan Primer Siklus Hidup' },
  ];

  return (
    <Page title="12 Formulir Resmi Kader" kicker="FORMENGINE TERSTANDAR NASIONAL & TANGERANG" back="/kader">
      <p style={{marginBottom:16, color:'#475569', fontSize:14}}>
        Seluruh formulir telah dilengkapi <strong>Watermark Transparan 'DARABARU'</strong> di tengah halaman dan running footer <strong>'Diolah oleh DaraBaru'</strong>. Siap dicetak langsung di DaraBaru Hub Blok D tanpa biaya kertas.
      </p>

      <div className="stack">
        {forms.map(f => (
          <div className="card detail-block" key={f.id}>
            <div className="space-between">
              <h3>{f.title}</h3>
              <span className="status status-published">SIAP CETAK</span>
            </div>
            <p style={{fontSize:13, color:'#64748B', margin:'4px 0 8px'}}>{f.instansi} · {f.doc}</p>
            <div style={{display:'flex', gap:8, flexWrap:'wrap'}}>
              <button className="button secondary" type="button" onClick={() => alert(`Mengunduh formulir resmi: ${f.title}\\nFormat resmi ber-watermark DARABARU siap cetak!`)}>
                <Download size={15}/> Unduh Dokumen Resmi
              </button>
              <Link className="button primary" to="/kader/hub">
                Cetak di Hub Blok D <ArrowRight size={15}/>
              </Link>
            </div>
          </div>
        ))}
      </div>
    </Page>
  );
}

function KaderPrintHub(){
  const [printSuccess, setPrintSuccess] = useState(false);

  const handlePrintTest = () => {
    setPrintSuccess(true);
    setTimeout(() => setPrintSuccess(false), 5000);
  };

  return (
    <Page title="Stasiun Cetak Mandiri DaraBaru Hub" kicker="FASILITAS SUBSIDI CETAK GRATIS KADER BLOK D" back="/kader">
      <div className="card detail-block" style={{borderLeft:'4px solid #0D9488', marginBottom:16}}>
        <div style={{display:'flex', alignItems:'center', gap:8, color:'#0F766E'}}>
          <ShieldCheck size={24}/>
          <strong>STATUS STASIUN: ONLINE & BEBAS BIAYA KERTAS</strong>
        </div>
        <p style={{fontSize:13, color:'#475569', marginTop:6}}>
          Kader tidak perlu lagi mengeluarkan uang pribadi untuk fotokopi formulir. Cukup datang ke Rumah DaraBaru Hub Blok D Cipondoh Indah untuk mencetak berkas resmi yang rapi ber-watermark.
        </p>
      </div>

      {printSuccess && (
        <div style={{background:'#ECFDF5', border:'1px solid #10B981', color:'#065F46', padding:12, borderRadius:8, marginBottom:16}}>
          <strong>Print Job Terkirim!</strong> Printer LaserJet di DaraBaru Hub sedang mencetak 4 berkas verifikasi ber-watermark DARABARU. Silakan ambil di nampan printer.
        </div>
      )}

      <div className="stats-grid three" style={{marginBottom:16}}>
        <Stat label="Kertas A4 Tersedia" value="450 Lembar" icon={ClipboardList} detail="Disubsidi LPM Cipondoh Indah"/>
        <Stat label="Toner LaserJet" value="94%" icon={CheckCircle2} detail="Hitam Pekat Standar Arsip"/>
        <Stat label="Watermark Proteksi" value="AKTIF" icon={ShieldCheck} detail="DARABARU 68pt Alpha 0.18"/>
      </div>

      <div className="card form-card">
        <h3>Kirim Antrean Cetak Cepat</h3>
        <p style={{fontSize:13, color:'#64748B'}}>Pilih berkas yang ingin langsung dicetak di stasiun Hub:</p>
        <div style={{display:'flex', flexDirection:'column', gap:8, margin:'12px 0'}}>
          <label style={{display:'flex', alignItems:'center', gap:8, fontSize:14}}>
            <input type="checkbox" defaultChecked /> 1 Bundel Formulir Bansos DTKS (Keluarga Prasejahtera)
          </label>
          <label style={{display:'flex', alignItems:'center', gap:8, fontSize:14}}>
            <input type="checkbox" defaultChecked /> 1 Bundel Formulir SPM Pendidikan + Lembar Foto Rumah
          </label>
          <label style={{display:'flex', alignItems:'center', gap:8, fontSize:14}}>
            <input type="checkbox" defaultChecked /> Rekapitulasi Kunjungan Rumah Posyandu ILP RW 06
          </label>
        </div>
        <Action onClick={handlePrintTest}>
          <Download size={16}/> Cetak di DaraBaru Hub Sekarang
        </Action>
      </div>
    </Page>
  );
}

function KaderWarga(){
  const wargaList = [
    { no: 1, nama: 'Ahmad Subagja', rt: '01/06', stunting: 'Normal', bansos: 'Prioritas 1 DTKS', daun: '5 DAUN' },
    { no: 2, nama: 'Bu Siti Rohmah', rt: '02/06', stunting: 'Ibu Hamil KEK', bansos: 'Penerima Sembako', daun: '12 DAUN' },
    { no: 3, nama: 'Pak Joko Widodo', rt: '03/06', stunting: 'Balita Risiko Stunting', bansos: 'Usulan Baru', daun: '5 DAUN' },
    { no: 4, nama: 'Ibu Aminah', rt: '04/06', stunting: 'Lansia Risti', bansos: 'Penerima BPNT', daun: '8 DAUN' },
  ];

  return (
    <Page title="Daftar Warga Binaan Blok D" kicker="MONITORING TERITORIAL KADER RW 06" back="/kader">
      <div className="card detail-block">
        <div className="space-between">
          <h2>18 Kepala Keluarga Terdaftar</h2>
          <span className="status status-confirmed">BLOK D RW 06</span>
        </div>
        <div className="stack" style={{marginTop:12}}>
          {wargaList.map(w => (
            <div key={w.no} className="list-card" style={{display:'flex', justifyContent:'space-between'}}>
              <div>
                <strong>{w.nama}</strong>
                <div style={{fontSize:13, color:'#64748B'}}>RT {w.rt} · {w.bansos}</div>
                <small style={{color:'#0F766E'}}>Kesehatan: {w.stunting}</small>
              </div>
              <div style={{textAlign:'right'}}>
                <span className="status status-published">{w.daun}</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </Page>
  );
}

function KaderDompet(){
  return (
    <Page title="Dompet Poin DAUN" kicker="INSENTIF VERIFIKATOR LAPANGAN" back="/kader">
      <div className="card detail-block" style={{background:'linear-gradient(135deg, #0D9488, #115E59)', color:'#fff', marginBottom:16}}>
        <small style={{color:'#CCFBF1'}}>SALDO REWARD AKTIF</small>
        <h1 style={{fontSize:36, margin:'8px 0', color:'#fff'}}>45 DAUN 🍃</h1>
        <p style={{color:'#E0F2FE', fontSize:13}}>Nilai Ekuivalen: <strong>Rp 45.000</strong> (Bebas Potongan Tunai)</p>
        <div style={{marginTop:12, padding:8, background:'rgba(255,255,255,0.15)', borderRadius:6, fontSize:12}}>
          Kode Referral: <strong>MAYANTI-RW06</strong> (Bagikan ke warga, dapatkan +2 DAUN jika mereka mengajak tetangga)
        </div>
      </div>

      <Section title="Katalog Penukaran Sembako (Warung Mitra RW 06)">
        <div className="stack">
          <div className="card detail-block" style={{display:'flex', justifyContent:'space-between', alignItems:'center'}}>
            <div>
              <h3>Beras Premium 5 Kilogram</h3>
              <p style={{fontSize:13, color:'#64748B'}}>Sponsor: Program Sembako H. Rojak / Fraksi Golkar</p>
              <strong style={{color:'#0F766E'}}>Harga: 35 DAUN</strong>
            </div>
            <button className="button primary" style={{padding:'6px 14px'}} onClick={()=>alert('Kupon tebus beras 5kg aktif! Silakan tunjukkan layar ini ke Warung Bu Siti RW 06.')}>
              Tukar Beras
            </button>
          </div>
          <div className="card detail-block" style={{display:'flex', justifyContent:'space-between', alignItems:'center'}}>
            <div>
              <h3>Minyak Goreng Kemasan 1 Liter</h3>
              <p style={{fontSize:13, color:'#64748B'}}>Tersedia di Warung Kelontong Blok D</p>
              <strong style={{color:'#0F766E'}}>Harga: 12 DAUN</strong>
            </div>
            <button className="button primary" style={{padding:'6px 14px'}} onClick={()=>alert('Kupon tebus minyak 1L aktif! Silakan ambil di Warung Bu Siti RW 06.')}>
              Tukar Minyak
            </button>
          </div>
        </div>
      </Section>

      <Section title="Riwayat Poin Masuk">
        <div className="stack">
          <div className="list-card">
            <span className="list-icon" style={{color:'#10B981'}}><CheckCircle2 size={20}/></span>
            <span className="list-main">
              <strong>Verifikasi Sukses: Bu Siti Rohmah</strong>
              <small>Door-to-door validasi KTP & Rumah</small>
            </span>
            <strong style={{color:'#059669'}}>+5 DAUN</strong>
          </div>
          <div className="list-card">
            <span className="list-icon" style={{color:'#10B981'}}><CheckCircle2 size={20}/></span>
            <span className="list-main">
              <strong>Verifikasi Sukses: Ibu Aminah</strong>
              <small>Door-to-door validasi KTP & Rumah</small>
            </span>
            <strong style={{color:'#059669'}}>+5 DAUN</strong>
          </div>
        </div>
      </Section>
    </Page>
  );
}

function KaderGuide(){
  return (
    <Page title="SOP Panduan Resmi Lapangan" kicker="STANDAR KEMENSOS, KEMENKES & PEMKOT TANGERANG" back="/kader">
      <div className="stack">
        <div className="card detail-block">
          <h3>1. Kunjungan Rumah Posyandu ILP</h3>
          <p style={{fontSize:13, color:'#475569', marginTop:4}}>
            Gunakan Buku Catatan Kunjungan Rumah. Catat balita berisiko stunting (timbang berat & ukur tinggi badan). Tanyakan kepemilikan jamban sehat keluarga.
          </p>
        </div>
        <div className="card detail-block">
          <h3>2. Pendataan Bansos DTKS</h3>
          <p style={{fontSize:13, color:'#475569', marginTop:4}}>
            Periksa luas lantai per orang (&lt; 8 m²), jenis dinding, dan sumber penerangan. Pastikan NIK dan No. KK difoto jelas untuk kelengkapan berkas Kasi Kemas Kelurahan.
          </p>
        </div>
      </div>
    </Page>
  );
}
"""

# Insert before createRoot
createRoot_str = "createRoot(document.getElementById('root')!).render(<BrowserRouter><App/></BrowserRouter>);"
code = code.replace(createRoot_str, kader_component + "\n" + createRoot_str)

with open(path, "w", encoding="utf-8") as f:
    f.write(code)

print("KADER ROLE & COMPONENTS SUCCESSFULLY INSERTED INTO MAIN.TSX!")
