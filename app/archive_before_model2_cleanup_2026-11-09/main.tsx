import {useEffect,useState,type ReactNode} from 'react';
import {createRoot} from 'react-dom/client';
import {BrowserRouter,Link,NavLink,Navigate,Route,Routes,useLocation,useNavigate,useParams} from 'react-router-dom';
import {ArrowLeft,ArrowRight,Bell,Boxes,CalendarDays,CheckCircle2,ChevronRight,ClipboardCheck,ClipboardList,Gift,History,Home,Info,MapPin,MessageSquare,PackageCheck,Plus,RotateCcw,ShieldCheck,Truck,UserRound, AlertOctagon, Droplets, SlidersHorizontal, Wrench} from 'lucide-react';
import type {LucideIcon} from 'lucide-react';
import {config,repository,type Claim,type DemoState,type Method,type Program,type Role} from './data';
import './style.css';

const navItems:Record<Role,{to:string;label:string;icon:LucideIcon}[]>={
  warga:[{to:'/warga',label:'Beranda',icon:Home},{to:'/warga/program',label:'Program',icon:Gift},{to:'/warga/klaim',label:'Klaim',icon:ClipboardList}],
  dewan:[{to:'/dewan',label:'Beranda',icon:Home},{to:'/dewan/program',label:'Program',icon:Gift},{to:'/dewan/hasil',label:'Hasil',icon:Boxes}],
  darabaru:[{to:'/darabaru',label:'Beranda',icon:Home},{to:'/darabaru/klaim',label:'Klaim',icon:ClipboardCheck},{to:'/darabaru/pengantaran',label:'Penyaluran',icon:Truck},{to:'/darabaru/maintenance',label:'Ruang Mesin & Pipa',icon:Wrench}]
};
const roleOf=(path:string):Role=>path.startsWith('/dewan')?'dewan':path.startsWith('/darabaru')?'darabaru':'warga';
function useDemo(){const [d,setD]=useState(()=>repository.read());useEffect(()=>{const refresh=()=>setD(repository.read());window.addEventListener('demo-change',refresh);window.addEventListener('storage',refresh);return()=>{window.removeEventListener('demo-change',refresh);window.removeEventListener('storage',refresh)}},[]);return d}
function App(){
  const {pathname}=useLocation(),role=roleOf(pathname),go=useNavigate();
  useEffect(()=>{window.scrollTo(0,0);document.querySelector<HTMLElement>('main h1')?.focus({preventScroll:true})},[pathname]);
  useEffect(()=>{if('serviceWorker' in navigator){navigator.serviceWorker.register('/sw.js').catch(()=>{})}},[]);
  return <><a href="#main" className="skip">Lewati ke konten</a><div className={`app role-${role}`}>
    <aside className="sidebar"><Link to="/warga" className="brand"><img src="/assets/logo.png" alt="DaraBaru"/></Link><div className="side-label">PROTOTIPE PILOT</div><div className="role-switch" aria-label="Pilih ruang demo">{(['warga','dewan','darabaru'] as Role[]).map(x=><Link key={x} className={role===x?'selected':''} to={`/${x}`}>{x==='darabaru'?'DaraBaru':x==='dewan'?'Pengusul':'Warga'}</Link>)}</div><nav aria-label="Navigasi utama">{navItems[role].map(x=><NavLink key={x.to} to={x.to} end={x.to===`/${role}`} className={({isActive})=>isActive?'active':''}><x.icon size={19}/><span>{x.label}</span></NavLink>)}<NavLink to={`/${role}/bantuan`}><Info size={19}/>Bantuan</NavLink></nav><div className="side-foot"><span className="demo-pill">Data simulasi</span><p>{config.copy.offline}</p><button className="text-button" onClick={()=>{if(window.confirm('Reset data simulasi pada browser ini?')){repository.reset();go('/warga')}}}><RotateCcw size={16}/> Reset demo</button></div></aside>
    <div className="workspace"><header className="topbar"><Link to={`/${role}`} className="mobile-brand"><img src="/assets/logo.png" alt="DaraBaru"/></Link><div className="topbar-copy"><span className="eyebrow">PROTOTIPE PILOT</span><strong>{role==='warga'?'Ruang Warga':role==='dewan'?'Ruang Pengusul':'Operasional DaraBaru'}</strong></div><div className="topbar-actions"><label className="mobile-role"><span className="sr-only">Pilih ruang demo</span><select value={role} onChange={e=>go('/'+e.target.value)}><option value="warga">Warga</option><option value="dewan">Pengusul</option><option value="darabaru">DaraBaru</option></select></label><span className="demo-pill">Simulasi</span><span className="avatar">{role==='warga'?'W':role==='dewan'?'P':'D'}</span></div></header>
      <main id="main"><Routes><Route path="/" element={<Navigate to="/warga" replace/>}/><Route path="/warga/*" element={<Citizen/>}/><Route path="/dewan/*" element={<Dewan/>}/><Route path="/darabaru/*" element={<Operator/>}/><Route path="*" element={<Page title="Halaman tidak ditemukan"><Notice/></Page>}/></Routes></main><footer className="app-footer">{config.copy.demo} · {config.copy.offline}</footer></div>
    <nav className="bottom-nav" aria-label="Navigasi bawah">{navItems[role].map(x=><NavLink key={x.to} to={x.to} end={x.to===`/${role}`} className={({isActive})=>isActive?'active':''}><x.icon size={21}/><span>{x.label}</span></NavLink>)}</nav>
  </div></>
}
function Page({title,kicker,back,children}:{title:string;kicker?:string;back?:string;children:ReactNode}){return <div className="page"><div className="page-head">{back&&<Link to={back} className="back"><ArrowLeft size={17}/> Kembali</Link>}<span className="eyebrow blue">{kicker||'DARA BARU'}</span><h1 tabIndex={-1}>{title}</h1></div>{children}</div>}
function Notice(){return <div className="notice"><Info size={17}/><span>{config.copy.offline}</span></div>}
function Status({value}:{value:string}){return <span className={`status status-${value}`}>{(config.status as Record<string,string>)[value]||value}</span>}
function Empty({text}:{text:string}){return <div className="empty"><p>{text}</p></div>}
function Action({children,onClick,disabled=false,secondary=false}:{children:ReactNode;onClick:()=>void;disabled?:boolean;secondary?:boolean}){return <button type="button" className={`button ${secondary?'secondary':'primary'}`} onClick={onClick} disabled={disabled}>{children}</button>}
function ErrorText({value}:{value:string}){return value?<p className="error" role="alert">{value}</p>:null}
function ClaimCard({c,p,to}:{c:Claim;p?:Program;to:string}){return <Link to={to} className="list-card"><span className="list-icon"><ClipboardList size={20}/></span><span className="list-main"><strong>{p?.title||'Program'}</strong><small>{c.fulfillment?config.status[c.fulfillment.status]:config.status[c.status]}</small></span><ChevronRight size={17}/></Link>}
function ProgramCard({p,to}:{p:Program;to:string}){return <Link to={to} className="program-card"><span className="program-image" style={{backgroundImage:`url(${p.image})`}}/><span className="program-copy"><span className="program-meta"><small>PROGRAM SIMULASI</small><Status value={p.status}/></span><h3>{p.title}</h3><p>{p.subtitle}</p><span className="program-bottom"><MapPin size={15}/>{p.area}</span></span></Link>}
function run(setError:(x:string)=>void,fn:()=>void){try{fn();setError('')}catch(e){setError(e instanceof Error?e.message:'Tindakan gagal.')}}
function useClaim(d:DemoState){const {id}=useParams();return d.claims.find(c=>c.id===id)}
function useProgram(d:DemoState){const {id}=useParams();return d.programs.find(p=>p.id===id)}

function Citizen(){const d=useDemo();return <Routes><Route index element={<CitizenHome d={d}/>}/><Route path="program" element={<ProgramList d={d}/>}/><Route path="program/:id" element={<CitizenProgram d={d}/>}/><Route path="klaim" element={<CitizenClaims d={d}/>}/><Route path="klaim/:id" element={<CitizenClaim d={d}/>}/><Route path="bantuan" element={<Help/>}/></Routes>}
function CitizenHome({d}:{d:DemoState}){return <div className="home-page citizen-home"><div className="hero citizen-hero"><div className="hero-content"><span className="hero-kicker">LAYANAN WARGA · SIMULASI</span><h1 tabIndex={-1}>Bantuan yang jelas, sampai diterima.</h1><p>Ajukan klaim, pilih cara penyerahan, dan pantau setiap tahapnya.</p></div></div><div className="content"><div className="quick-grid"><Link to="/warga/program" className="quick-card"><Gift/>Lihat program</Link><Link to="/warga/klaim" className="quick-card"><ClipboardList/>Pantau klaim</Link><Link to="/warga/bantuan" className="quick-card"><MessageSquare/>Bantuan</Link></div><h2>Program yang tersedia</h2><div className="cards-grid">{d.programs.filter(p=>p.status==='published').map(p=><ProgramCard key={p.id} p={p} to={'/warga/program/'+p.id}/>)}</div><Notice/></div></div>}
function ProgramList({d}:{d:DemoState}){return <Page title="Program untuk warga" kicker="MANFAAT TERSEDIA"><p>Periksa syarat, kuota, dan pilihan penyerahan sebelum mengajukan.</p><div className="cards-grid">{d.programs.filter(p=>p.status==='published').map(p=><ProgramCard key={p.id} p={p} to={'/warga/program/'+p.id}/>)}</div></Page>}
function CitizenProgram({d}:{d:DemoState}){const p=useProgram(d),go=useNavigate(),[note,setNote]=useState(''),[error,setError]=useState('');if(!p)return <Page title="Program tidak ditemukan"><Notice/></Page>;const existing=d.claims.find(c=>c.programId===p.id&&c.citizen===config.citizen.name),used=d.claims.filter(c=>c.programId===p.id&&c.status==='approved').length;return <Page title={p.title} back="/warga/program" kicker="DETAIL PROGRAM"><div className="detail-grid"><div className="card detail-block"><h2>Manfaat</h2><p>{p.benefit}</p><div className="info-row"><span>Syarat</span><strong>{p.eligibility}</strong></div><div className="info-row"><span>Wilayah</span><strong>{p.area}</strong></div><div className="info-row"><span>Kuota tersedia</span><strong>{Math.max(0,p.quota-used)} dari {p.quota}</strong></div><div className="info-row"><span>Sumber dukungan</span><strong>{p.source}</strong></div><div className="info-row"><span>Cara penyerahan</span><strong>{p.methods.map(m=>config.methods[m]).join(' · ')}</strong></div></div><div className="card form-card"><ShieldCheck size={28}/><h2>Ajukan klaim</h2><p>Keputusan dibuat petugas berdasarkan kriteria program. Pilihan pengantaran tidak mengubah kelayakan.</p>{existing?<Link className="button primary" to={'/warga/klaim/'+existing.id}>Lihat klaim <ArrowRight size={17}/></Link>:<><label>Catatan tambahan (opsional)<textarea maxLength={500} value={note} onChange={e=>setNote(e.target.value)} placeholder="Gunakan data contoh saja"/></label><Action disabled={p.status!=='published'||used>=p.quota} onClick={()=>run(setError,()=>{repository.createClaim(p.id,note);go('/warga/klaim')})}>Ajukan klaim <ArrowRight size={17}/></Action></>}<ErrorText value={error}/></div></div><Notice/></Page>}
function CitizenClaims({d}:{d:DemoState}){const mine=d.claims.filter(c=>c.citizen===config.citizen.name);return <Page title="Klaim saya" kicker="PANTAU PENGAJUAN"><div className="stack">{mine.map(c=><ClaimCard key={c.id} c={c} p={d.programs.find(p=>p.id===c.programId)} to={'/warga/klaim/'+c.id}/>)}</div>{!mine.length&&<Empty text="Belum ada klaim. Pilih program untuk memulai."/>}<Notice/></Page>}
function CitizenClaim({d}:{d:DemoState}){const c=useClaim(d),[error,setError]=useState(''),[message,setMessage]=useState('');if(!c)return <Page title="Klaim tidak ditemukan"><Notice/></Page>;const p=d.programs.find(x=>x.id===c.programId)!;return <Page title="Status klaim" back="/warga/klaim" kicker="HAK BANTUAN & PENYERAHAN"><div className="detail-grid"><div className="card detail-block"><h2>{p.title}</h2><Status value={c.status}/><p>{c.reason}</p>{c.status==='approved'&&<p className="notice"><ShieldCheck size={17}/> Klaim disetujui. Penundaan pengantaran tidak mengubah hak atas bantuan ini.</p>}{c.fulfillment&&<><div className="info-row"><span>Cara</span><strong>{config.methods[c.fulfillment.method]}</strong></div><div className="info-row"><span>Status penyerahan</span><strong>{config.status[c.fulfillment.status]}</strong></div>{c.fulfillment.scheduledDate&&<div className="info-row"><span>Jadwal</span><strong>{c.fulfillment.scheduledDate}</strong></div>}{c.fulfillment.officer&&<div className="info-row"><span>Petugas contoh</span><strong>{c.fulfillment.officer}</strong></div>}</>}</div><div className="card form-card"><h2>Langkah Anda</h2>{c.status==='approved'&&!c.fulfillment&&<><p>Pilih sesuai kebutuhan Anda. Bantuan pengantaran memerlukan ketersediaan petugas.</p><div className="stack">{p.methods.map(m=><Action key={m} onClick={()=>run(setError,()=>repository.chooseMethod(c.id,m))}>{config.methods[m]}</Action>)}</div></>}{c.fulfillment?.status==='delivery_queued'&&<><p>Anda dapat menunggu jadwal berikutnya atau mengambil di titik layanan melalui perwakilan yang Anda tunjuk.</p><Action secondary onClick={()=>run(setError,()=>repository.switchToPickup(c.id))}>Pilih pengambilan</Action></>}{c.fulfillment?.status==='handed_over'&&<Action onClick={()=>run(setError,()=>repository.confirm(c.id))}>Saya sudah menerima bantuan <CheckCircle2 size={17}/></Action>}{c.fulfillment?.status==='confirmed'&&<p>Penerimaan sudah dikonfirmasi. Terima kasih.</p>}{c.status==='rejected'&&<p>Anda dapat menyampaikan keluhan untuk ditinjau petugas.</p>}<label>Keluhan atau kendala<textarea value={message} maxLength={1000} onChange={e=>setMessage(e.target.value)} placeholder="Jelaskan masalah dengan data contoh"/></label><Action secondary disabled={!message.trim()} onClick={()=>run(setError,()=>{repository.addComplaint(c.id,message);setMessage('')})}>Kirim keluhan</Action><ErrorText value={error}/></div></div><Notice/></Page>}
function Help(){return <Page title="Bantuan penggunaan" kicker="PANDUAN"><div className="card detail-block"><h2>Bagaimana alurnya?</h2><ol><li>Pilih program dan ajukan klaim.</li><li>Petugas DaraBaru memeriksa kriteria yang diumumkan.</li><li>Jika disetujui, pilih ambil di titik layanan atau minta pengantaran.</li><li>Pengantaran dapat masuk antrean ketika kapasitas penuh. Hak bantuan tetap tercatat.</li><li>Konfirmasi penerimaan atau kirim keluhan jika ada kendala.</li></ol><p>Semua tindakan pada halaman ini adalah simulasi lokal tanpa akun atau penyaluran barang nyata.</p></div></Page>}

function Dewan(){const d=useDemo();return <Routes><Route index element={<DewanHome d={d}/>}/><Route path="program" element={<DewanPrograms d={d}/>}/><Route path="program/baru" element={<ProgramForm/>}/><Route path="hasil" element={<DewanResults d={d}/>}/><Route path="bantuan" element={<Help/>}/></Routes>}
function DewanHome({d}:{d:DemoState}){return <Page title="Ruang pengusul" kicker="DATA AGREGAT"><p>Usulkan program dengan manfaat, kriteria, kuota, dan sumber dukungan yang jelas. DaraBaru memeriksa sebelum ditayangkan.</p><div className="quick-grid"><Link className="quick-card" to="/dewan/program"><Gift/>Program</Link><Link className="quick-card" to="/dewan/program/baru"><Plus/>Ajukan program</Link><Link className="quick-card" to="/dewan/hasil"><Boxes/>Hasil agregat</Link></div><h2>Program contoh</h2><div className="cards-grid">{d.programs.map(p=><ProgramCard key={p.id} p={p} to="/dewan/program"/>)}</div><Notice/></Page>}
function DewanPrograms({d}:{d:DemoState}){return <Page title="Program usulan" kicker="PENGUSUL"><Link className="button primary" to="/dewan/program/baru"><Plus size={17}/> Program baru</Link><div className="cards-grid model-gap">{d.programs.map(p=><ProgramCard key={p.id} p={p} to="/dewan/hasil"/>)}</div><Notice/></Page>}
function ProgramForm(){const go=useNavigate(),[title,setTitle]=useState(''),[benefit,setBenefit]=useState(''),[eligibility,setEligibility]=useState(''),[source,setSource]=useState(''),[quota,setQuota]=useState(20),[delivery,setDelivery]=useState(false),[error,setError]=useState('');return <Page title="Usulkan program" back="/dewan/program" kicker="DRAF UNTUK PEMERIKSAAN"><div className="narrow card form-card"><label>Nama program<input value={title} onChange={e=>setTitle(e.target.value)} maxLength={120}/></label><label>Manfaat<textarea value={benefit} onChange={e=>setBenefit(e.target.value)} maxLength={500}/></label><label>Kriteria penerima<textarea value={eligibility} onChange={e=>setEligibility(e.target.value)} maxLength={500}/></label><label>Sumber dukungan<textarea value={source} onChange={e=>setSource(e.target.value)} maxLength={500}/></label><label>Kuota<input type="number" min="1" max="1000" value={quota} onChange={e=>setQuota(Number(e.target.value))}/></label><label className="check"><input type="checkbox" checked={delivery} onChange={e=>setDelivery(e.target.checked)}/> Sediakan bantuan pengantaran DaraBaru</label><Action onClick={()=>run(setError,()=>{repository.createProgram({title:title.trim(),subtitle:benefit.trim().slice(0,90),benefit:benefit.trim(),eligibility:eligibility.trim(),area:config.citizen.area,quota,source:source.trim(),owner:config.dewan.name,methods:delivery?['pickup','delivery']:['pickup'],start:'2026-11-01',end:'2026-12-31'});go('/dewan/program')})}>Kirim untuk pemeriksaan <ArrowRight size={17}/></Action><ErrorText value={error}/></div><Notice/></Page>}
function DewanResults({d}:{d:DemoState}){return <Page title="Hasil program" kicker="RINGKASAN AGREGAT"><p>Halaman ini hanya menampilkan jumlah. Data dan keluhan warga per orang tidak dibagikan ke pengusul.</p><div className="stack">{d.programs.map(p=><div className="card detail-block" key={p.id}><h2>{p.title}</h2><div className="info-row"><span>Klaim disetujui</span><strong>{d.claims.filter(c=>c.programId===p.id&&c.status==='approved').length}</strong></div><div className="info-row"><span>Penyerahan dikonfirmasi</span><strong>{d.claims.filter(c=>c.programId===p.id&&c.fulfillment?.status==='confirmed').length}</strong></div></div>)}</div><Notice/></Page>}

function Operator(){const d=useDemo();return <Routes><Route index element={<OperatorHome d={d}/>}/><Route path="program" element={<OperatorPrograms d={d}/>}/><Route path="klaim" element={<OperatorClaims d={d}/>}/><Route path="klaim/:id" element={<ClaimReview d={d}/>}/><Route path="pengantaran" element={<DeliveryList d={d}/>}/><Route path="pengantaran/:id" element={<DeliveryDetail d={d}/>}/><Route path="keluhan" element={<Complaints d={d}/>}/><Route path="maintenance" element={<MaintenanceCockpit d={d}/>}/><Route path="audit" element={<Audit d={d}/>}/><Route path="bantuan" element={<Help/>}/></Routes>}
function OperatorHome({d}:{d:DemoState}){return <Page title="Operasional DaraBaru" kicker="PILOT TIGA PIHAK"><div className="quick-grid"><Link className="quick-card" to="/darabaru/program"><Gift/>Pemeriksaan program</Link><Link className="quick-card" to="/darabaru/klaim"><ClipboardCheck/>Antrean klaim <strong>{d.claims.filter(c=>c.status==='submitted').length}</strong></Link><Link className="quick-card" to="/darabaru/pengantaran"><Truck/>Penyaluran</Link><Link className="quick-card" to="/darabaru/keluhan"><MessageSquare/>Keluhan</Link><Link className="quick-card" to="/darabaru/maintenance"><Wrench/>Ruang Mesin <strong>{d.valves?.isPaused ? 'TERKUNCI' : 'NORMAL'}</strong></Link><Link className="quick-card" to="/darabaru/audit"><History/>Jejak tindakan</Link></div><Notice/></Page>}
function OperatorPrograms({d}:{d:DemoState}){const [error,setError]=useState('');return <Page title="Pemeriksaan program" kicker="SUMBER DAYA & KRITERIA"><div className="stack">{d.programs.map(p=><div className="card detail-block" key={p.id}><h2>{p.title}</h2><Status value={p.status}/><p>{p.benefit}</p><div className="info-row"><span>Syarat</span><strong>{p.eligibility}</strong></div><div className="info-row"><span>Sumber</span><strong>{p.source}</strong></div>{p.status==='review'&&<div className="model-actions"><Action onClick={()=>run(setError,()=>repository.decideProgram(p.id,true))}>Setujui contoh</Action><Action secondary onClick={()=>run(setError,()=>repository.decideProgram(p.id,false))}>Kembalikan</Action></div>}</div>)}</div><ErrorText value={error}/><Notice/></Page>}
function OperatorClaims({d}:{d:DemoState}){return <Page title="Antrean klaim" kicker="KEPUTUSAN MANUSIA"><div className="stack">{d.claims.map(c=><ClaimCard key={c.id} c={c} p={d.programs.find(p=>p.id===c.programId)} to={'/darabaru/klaim/'+c.id}/>)}</div>{!d.claims.length&&<Empty text="Belum ada pengajuan."/>}<Notice/></Page>}
function ClaimReview({d}:{d:DemoState}){const c=useClaim(d),[reason,setReason]=useState(''),[error,setError]=useState('');if(!c)return <Page title="Klaim tidak ditemukan"><Notice/></Page>;const p=d.programs.find(x=>x.id===c.programId)!;return <Page title="Periksa klaim" back="/darabaru/klaim" kicker="KEPUTUSAN PETUGAS"><div className="detail-grid"><div className="card detail-block"><h2>{p.title}</h2><Status value={c.status}/><div className="info-row"><span>Warga</span><strong>{c.citizen}</strong></div><div className="info-row"><span>Kriteria</span><strong>{p.eligibility}</strong></div><div className="info-row"><span>Catatan</span><strong>{c.note||'Tidak ada'}</strong></div></div><div className="card form-card"><h2>Keputusan</h2><p>Periksa kriteria yang diumumkan. Catat alasan faktual. Pengantaran dipilih setelah persetujuan.</p><label>Alasan keputusan<textarea value={reason} maxLength={500} onChange={e=>setReason(e.target.value)}/></label><div className="model-actions"><Action disabled={c.status!=='submitted'} onClick={()=>run(setError,()=>repository.decideClaim(c.id,true,reason))}>Setujui</Action><Action secondary disabled={c.status!=='submitted'} onClick={()=>run(setError,()=>repository.decideClaim(c.id,false,reason))}>Tolak</Action></div><ErrorText value={error}/></div></div><Notice/></Page>}
function DeliveryList({d}:{d:DemoState}){const items=d.claims.filter(c=>c.fulfillment);return <Page title="Penyaluran bantuan" kicker="MODEL 2 · BANTUAN PENGANTARAN"><p>Kapasitas simulasi: maksimal 10 tugas pengantaran per tanggal. Permintaan yang menunggu tetap mempertahankan klaim disetujui.</p><div className="stack">{items.map(c=><ClaimCard key={c.id} c={c} p={d.programs.find(p=>p.id===c.programId)} to={'/darabaru/pengantaran/'+c.id}/>)}</div>{!items.length&&<Empty text="Belum ada pilihan penyerahan."/>}<Notice/></Page>}
function DeliveryDetail({d}:{d:DemoState}){const c=useClaim(d),[date,setDate]=useState(''),[officer,setOfficer]=useState<string>(config.operator.name),[reason,setReason]=useState(''),[error,setError]=useState('');if(!c||!c.fulfillment)return <Page title="Penyaluran tidak ditemukan"><Notice/></Page>;const f=c.fulfillment,p=d.programs.find(x=>x.id===c.programId)!;return <Page title="Tindak lanjut penyaluran" back="/darabaru/pengantaran" kicker="TUGAS PETUGAS"><div className="detail-grid"><div className="card detail-block"><h2>{p.title}</h2><Status value={f.status}/><div className="info-row"><span>Klaim</span><strong>{config.status[c.status]}</strong></div><div className="info-row"><span>Cara</span><strong>{config.methods[f.method]}</strong></div>{f.scheduledDate&&<div className="info-row"><span>Jadwal</span><strong>{f.scheduledDate}</strong></div>}{f.officer&&<div className="info-row"><span>Petugas</span><strong>{f.officer}</strong></div>}<p>Hak bantuan tetap tercatat saat permintaan masuk antrean atau perlu jadwal ulang.</p></div><div className="card form-card"><h2>Tindakan</h2>{f.method==='delivery'&&['delivery_requested','delivery_queued','delivery_failed_reattempt'].includes(f.status)&&<><label>Tanggal tugas<input type="date" value={date} onChange={e=>setDate(e.target.value)}/></label><label>Nama petugas contoh<input value={officer} maxLength={100} onChange={e=>setOfficer(e.target.value)}/></label><Action onClick={()=>run(setError,()=>repository.planDelivery(c.id,date,officer))}>Tetapkan pengantaran <CalendarDays size={17}/></Action></>}{['delivery_requested','delivery_failed_reattempt'].includes(f.status)&&<><label>Alasan antrean<textarea value={reason} maxLength={200} onChange={e=>setReason(e.target.value)}/></label><Action secondary onClick={()=>run(setError,()=>repository.queueDelivery(c.id,reason))}>Masukkan antrean</Action></>}{f.status==='delivery_assigned'&&<Action onClick={()=>run(setError,()=>repository.dispatch(c.id))}>Mulai perjalanan <Truck size={17}/></Action>}{f.status==='dispatched'&&<><Action onClick={()=>run(setError,()=>repository.handOver(c.id))}>Catat serah terima <PackageCheck size={17}/></Action><label>Catatan kendala<textarea value={reason} maxLength={200} onChange={e=>setReason(e.target.value)}/></label><Action secondary onClick={()=>run(setError,()=>repository.failAttempt(c.id,reason))}>Catat gagal antar</Action></>}{f.status==='pickup_scheduled'&&<Action onClick={()=>run(setError,()=>repository.handOver(c.id))}>Catat serah terima di titik layanan</Action>}{f.status==='handed_over'&&<p>Menunggu konfirmasi warga. Jika ada sengketa, catat melalui keluhan.</p>}{f.status==='confirmed'&&<p>Penerimaan telah dikonfirmasi warga.</p>}<ErrorText value={error}/></div></div><div className="card detail-block"><h2>Riwayat tindakan</h2>{d.events.filter(e=>e.claimId===c.id).map(e=><div className="info-row" key={e.id}><span>{new Date(e.at).toLocaleString('id-ID')}</span><strong>{e.text} · {e.actor}</strong></div>)}</div><Notice/></Page>}
function Complaints({d}:{d:DemoState}){const [error,setError]=useState('');return <Page title="Keluhan warga" kicker="TINDAK LANJUT"><div className="stack">{d.complaints.map(c=><div className="card detail-block" key={c.id}><Status value={c.status}/><p>{c.message}</p><small>{new Date(c.created).toLocaleString('id-ID')}</small>{c.status==='open'&&<div><Action secondary onClick={()=>run(setError,()=>repository.resolveComplaint(c.id))}>Tandai selesai</Action></div>}</div>)}</div>{!d.complaints.length&&<Empty text="Belum ada keluhan."/>}<ErrorText value={error}/></Page>}
function Audit({d}:{d:DemoState}){return <Page title="Jejak tindakan" kicker="SIMULASI LOKAL"><div className="card detail-block">{d.events.map(e=><div className="info-row" key={e.id}><span>{new Date(e.at).toLocaleString('id-ID')}</span><strong>{e.text} · {e.actor}</strong></div>)}{!d.events.length&&<Empty text="Belum ada tindakan."/>}</div><Notice/></Page>}


function MaintenanceCockpit({d}:{d:DemoState}){
  const [error,setError]=useState(''),
        [pauseReason,setPauseReason]=useState(d.valves?.pauseReason||''),
        [capInput,setCapInput]=useState(d.valves?.dailyDeliveryCapPerRt||5),
        [jetAmount,setJetAmount]=useState(5),
        [jetProgram,setJetProgram]=useState(d.programs[0]?.id||''),
        [jetReason,setJetReason]=useState(''),
        [isolateRtInput,setIsolateRtInput]=useState('RT 01/RW 03'),
        [flushHours,setFlushHours]=useState(72),
        [successMsg,setSuccessMsg]=useState('');

  const handleAction=(fn:()=>void,msg:string)=>{
    run(setError,()=>{
      fn();
      setSuccessMsg(msg);
      setTimeout(()=>setSuccessMsg(''),4000);
    });
  };

  const rtOptions=['RT 01/RW 03','RT 02/RW 03','RT 03/RW 03','RT 04/RW 03'];

  return (
    <Page title="Ruang Kendali & Maintenance Pipa" kicker="PENGATUR KATUP, JET PUMP & LOG BENGKEL">
      <p style={{marginBottom:'1rem',color:'#4b5563'}}>
        Fasilitas teknis darurat untuk mengontrol tekanan aliran bantuan, mengisolasi kendala per-RT,
        dan memompa cadangan buffer logistik tanpa menghentikan seluruh sistem pilot.
      </p>

      {successMsg&&<div style={{background:'#ecfdf5',color:'#065f46',padding:'0.75rem 1rem',borderRadius:'8px',marginBottom:'1rem',border:'1px solid #a7f3d0',display:'flex',alignItems:'center',gap:'8px'}}>
        <CheckCircle2 size={18}/> <strong>Berhasil:</strong> {successMsg}
      </div>}

      {d.valves?.isPaused&&<div style={{background:'#fef2f2',color:'#991b1b',padding:'0.75rem 1rem',borderRadius:'8px',marginBottom:'1rem',border:'1px solid #fecaca',display:'flex',alignItems:'center',gap:'8px'}}>
        <AlertOctagon size={20}/> <strong>PERHATIAN: KERAN UTAMA SEDANG DITUTUP.</strong> Seluruh pengajuan klaim dan penetapan pengantaran baru ditahan sementara. Alasan: {d.valves.pauseReason}
      </div>}

      <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit, minmax(320px, 1fr))',gap:'1rem',marginBottom:'1.5rem'}}>

        {/* CARD 1: KERAN UTAMA (CIRCUIT BREAKER) */}
        <div className="card detail-block" style={{borderLeft:d.valves?.isPaused?'4px solid #ef4444':'4px solid #10b981'}}>
          <div style={{display:'flex',justifyContent:'space-between',alignItems:'center'}}>
            <h3>Keran Utama (Circuit Breaker)</h3>
            <span style={{padding:'2px 8px',borderRadius:'12px',fontSize:'12px',fontWeight:'bold',background:d.valves?.isPaused?'#fee2e2':'#d1fae5',color:d.valves?.isPaused?'#991b1b':'#065f46'}}>
              {d.valves?.isPaused?'TERKUNCI / STOP':'MENGALIR NORMAL'}
            </span>
          </div>
          <p style={{fontSize:'13px',color:'#6b7280',margin:'0.5rem 0'}}>
            Tutup aliran pipa secara darurat bila terjadi kegaduhan di lapangan atau indikasi anomali data massal.
          </p>
          {d.valves?.isPaused?(
            <div>
              <p style={{fontSize:'13px',color:'#b91c1c',marginBottom:'0.5rem'}}>Alasan: <em>{d.valves.pauseReason}</em></p>
              <Action onClick={()=>handleAction(()=>repository.toggleCircuitBreaker(false,''),'Keran utama berhasil dibuka kembali. Aliran normal.')}>
                Buka Keran Utama (Resume)
              </Action>
            </div>
          ):(
            <div>
              <label style={{fontSize:'13px',display:'block',marginBottom:'4px'}}>Alasan Penutupan Sementara:
                <input
                  type="text"
                  placeholder="Contoh: Verifikasi fisik stok logistik posko"
                  value={pauseReason}
                  onChange={e=>setPauseReason(e.target.value)}
                  style={{width:'100%',padding:'6px 8px',marginTop:'4px',borderRadius:'6px',border:'1px solid #d1d5db'}}
                />
              </label>
              <Action secondary onClick={()=>handleAction(()=>repository.toggleCircuitBreaker(true,pauseReason),'Keran utama ditutup sementara.')}>
                Tutup Keran Darurat (Pause)
              </Action>
            </div>
          )}
        </div>

        {/* CARD 2: PENGATUR TEKANAN (DAILY CAP) */}
        <div className="card detail-block" style={{borderLeft:'4px solid #3b82f6'}}>
          <div style={{display:'flex',justifyContent:'space-between',alignItems:'center'}}>
            <h3>Keran Tekanan (Throttle Cap)</h3>
            <span style={{padding:'2px 8px',borderRadius:'12px',fontSize:'12px',fontWeight:'bold',background:'#dbeafe',color:'#1e40af'}}>
              {d.valves?.dailyDeliveryCapPerRt||5} Paket / Hari / RT
            </span>
          </div>
          <p style={{fontSize:'13px',color:'#6b7280',margin:'0.5rem 0'}}>
            Membatasi beban fisik kader pengantar per-RT agar tidak overload atau melampaui kemampuan jalan kaki.
          </p>
          <div style={{display:'flex',alignItems:'center',gap:'8px',margin:'0.75rem 0'}}>
            <input
              type="number"
              min="1"
              max="20"
              value={capInput}
              onChange={e=>setCapInput(Number(e.target.value))}
              style={{width:'80px',padding:'6px 8px',borderRadius:'6px',border:'1px solid #d1d5db'}}
            />
            <span style={{fontSize:'13px'}}>paket/hari/RT</span>
          </div>
          <div style={{display:'flex',gap:'6px',marginBottom:'0.5rem'}}>
            {[3,5,8,10].map(v=>(
              <button key={v} type="button" className="button secondary" style={{padding:'4px 8px',fontSize:'12px'}} onClick={()=>{setCapInput(v);handleAction(()=>repository.setDailyDeliveryCap(v),`Kapasitas disetel ke ${v} paket/hari/RT`);}}>
                Set {v}
              </button>
            ))}
          </div>
          <Action onClick={()=>handleAction(()=>repository.setDailyDeliveryCap(capInput),`Kapasitas disetel ke ${capInput} paket/hari/RT`)}>
            Simpan Tekanan Keran
          </Action>
        </div>

        {/* CARD 3: MOTOR JET PUMP (EMERGENCY BUFFER STOCK) */}
        <div className="card detail-block" style={{borderLeft:'4px solid #f59e0b'}}>
          <div style={{display:'flex',justifyContent:'space-between',alignItems:'center'}}>
            <h3>Motor Jet Pump (Cadangan Darurat)</h3>
            <span style={{padding:'2px 8px',borderRadius:'12px',fontSize:'12px',fontWeight:'bold',background:'#fef3c7',color:'#92400e'}}>
              {d.valves?.emergencyBufferStock||0} Paket Tersedia
            </span>
          </div>
          <p style={{fontSize:'13px',color:'#6b7280',margin:'0.5rem 0'}}>
            Suntikkan stok cadangan posko/LPM saat sumur pasokan dewan/donatur terlambat atau kering untuk kasus darurat.
          </p>
          <div style={{display:'grid',gap:'8px',margin:'0.5rem 0'}}>
            <label style={{fontSize:'12px'}}>Target Program:
              <select value={jetProgram} onChange={e=>setJetProgram(e.target.value)} style={{width:'100%',padding:'6px',borderRadius:'6px',border:'1px solid #d1d5db'}}>
                {d.programs.map(p=>(
                  <option key={p.id} value={p.id}>{p.title} (Sisa kuota: {p.quota - p.claimed})</option>
                ))}
              </select>
            </label>
            <div style={{display:'flex',gap:'8px',alignItems:'center'}}>
              <label style={{fontSize:'12px',flex:1}}>Jumlah Suntikan:
                <input
                  type="number"
                  min="1"
                  max={d.valves?.emergencyBufferStock||15}
                  value={jetAmount}
                  onChange={e=>setJetAmount(Number(e.target.value))}
                  style={{width:'100%',padding:'6px',borderRadius:'6px',border:'1px solid #d1d5db'}}
                />
              </label>
              <label style={{fontSize:'12px',flex:2}}>Alasan Intervensi:
                <input
                  type="text"
                  placeholder="Kekurangan paket darurat lansia"
                  value={jetReason}
                  onChange={e=>setJetReason(e.target.value)}
                  style={{width:'100%',padding:'6px',borderRadius:'6px',border:'1px solid #d1d5db'}}
                />
              </label>
            </div>
          </div>
          <Action
            disabled={(d.valves?.emergencyBufferStock||0)<=0}
            onClick={()=>handleAction(()=>repository.activateJetPump(jetAmount,jetProgram,jetReason),`Jet Pump diaktifkan! ${jetAmount} paket cadangan disuntikkan.`)}
          >
            Aktifkan Jet Pump Pompa Stok
          </Action>
        </div>

        {/* CARD 4: FLUSH PIPELINE & PURGE DEAD VOUCHERS */}
        <div className="card detail-block" style={{borderLeft:'4px solid #8b5cf6'}}>
          <div style={{display:'flex',justifyContent:'space-between',alignItems:'center'}}>
            <h3>Kuras Pipa (Flush Expired Vouchers)</h3>
            <Droplets size={20} color="#8b5cf6"/>
          </div>
          <p style={{fontSize:'13px',color:'#6b7280',margin:'0.5rem 0'}}>
            Kuras antrean pengajuan/voucher yang menggantung lebih dari ambang batas waktu agar kuota tidak tersumbat.
          </p>
          <div style={{display:'flex',alignItems:'center',gap:'8px',margin:'0.75rem 0'}}>
            <label style={{fontSize:'13px'}}>Ambang batas usia voucher:
              <select value={flushHours} onChange={e=>setFlushHours(Number(e.target.value))} style={{marginLeft:'8px',padding:'4px 8px',borderRadius:'6px',border:'1px solid #d1d5db'}}>
                <option value={24}>24 Jam</option>
                <option value={48}>48 Jam</option>
                <option value={72}>72 Jam (Standar Pilot)</option>
              </select>
            </label>
          </div>
          <Action secondary onClick={()=>handleAction(()=>repository.flushExpiredVouchers(flushHours),`Pipa dikuras. Pengajuan kedaluwarsa > ${flushHours} jam dikembalikan.`)}>
            Jalankan Pengurasan Pipa (Flush)
          </Action>
        </div>

        {/* CARD 5: KATUP SEKAT RT (ZONE ISOLATION) */}
        <div className="card detail-block" style={{borderLeft:'4px solid #ec4899'}}>
          <div style={{display:'flex',justifyContent:'space-between',alignItems:'center'}}>
            <h3>Katup Sekat Wilayah (Isolasi RT)</h3>
            <SlidersHorizontal size={20} color="#ec4899"/>
          </div>
          <p style={{fontSize:'13px',color:'#6b7280',margin:'0.5rem 0'}}>
            Karantina RT tertentu jika ada kendala lokal (misal: banjir, sengketa alamat) tanpa mematikan RT lainnya.
          </p>
          <div style={{display:'flex',gap:'8px',margin:'0.5rem 0'}}>
            <select value={isolateRtInput} onChange={e=>setIsolateRtInput(e.target.value)} style={{flex:1,padding:'6px',borderRadius:'6px',border:'1px solid #d1d5db'}}>
              {rtOptions.map(rt=>(
                <option key={rt} value={rt}>{rt} {d.valves?.isolatedRts?.includes(rt)?'(Sedang Diisolasi)':''}</option>
              ))}
            </select>
            {d.valves?.isolatedRts?.includes(isolateRtInput)?(
              <Action onClick={()=>handleAction(()=>repository.toggleIsolateRt(isolateRtInput,false),`Katup RT ${isolateRtInput} dibuka normal.`)}>
                Buka Sekat
              </Action>
            ):(
              <Action secondary onClick={()=>handleAction(()=>repository.toggleIsolateRt(isolateRtInput,true,'Kendala operasional lapangan lokal'),`RT ${isolateRtInput} diisolasi sementara.`)}>
                Isolasi RT Ini
              </Action>
            )}
          </div>
          {d.valves?.isolatedRts&&d.valves.isolatedRts.length>0?(
            <div style={{marginTop:'0.5rem',fontSize:'12px',color:'#b91c1c'}}>
              <strong>RT yang sedang diisolasi:</strong> {d.valves.isolatedRts.join(', ')}
            </div>
          ):(
            <div style={{marginTop:'0.5rem',fontSize:'12px',color:'#059669'}}>
              Semua katup RT terbuka normal.
            </div>
          )}
        </div>

      </div>

      <ErrorText value={error}/>

      {/* AUDIT TRAIL / LOG BENGKEL */}
      <div className="card detail-block" style={{marginTop:'1.5rem'}}>
        <h2>Log Tindakan Bengkel & Perawatan Mesin (Maintenance Logs)</h2>
        <p style={{fontSize:'13px',color:'#6b7280',marginBottom:'0.75rem'}}>
          Setiap perputaran keran, pengaturan throttle cap, dan pemompaan jet pump dicatat permanen demi akuntabilitas audit tiga pihak.
        </p>
        <div className="stack" style={{maxHeight:'320px',overflowY:'auto'}}>
          {d.valves?.maintenanceLogs&&d.valves.maintenanceLogs.length>0?(
            d.valves.maintenanceLogs.map(log=>(
              <div className="info-row" key={log.id} style={{padding:'8px 0',borderBottom:'1px solid #f3f4f6'}}>
                <div>
                  <span style={{fontWeight:'bold',color:'#1f2937'}}>[{log.action}]</span> {log.notes}
                  <br/>
                  <small style={{color:'#6b7280'}}>{new Date(log.timestamp).toLocaleString('id-ID')} — Oleh: {log.actor}</small>
                </div>
              </div>
            ))
          ):(
            <Empty text="Belum ada catatan pemeliharaan mesin."/>
          )}
        </div>
      </div>

      <Notice/>
    </Page>
  );
}

createRoot(document.getElementById('root')!).render(<BrowserRouter><App/></BrowserRouter>);


