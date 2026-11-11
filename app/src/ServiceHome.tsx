import {Link} from 'react-router-dom';
import {ArrowRight, BookOpen, CalendarDays, ChevronRight, ClipboardCheck, ClipboardList, Clock3, HeartPulse, MapPin, ShieldCheck, UsersRound, type LucideIcon} from 'lucide-react';
import './service-home.css';

type Shortcut = {label:string; to:string; icon:LucideIcon};
type Visit = {id:string; name:string; form:string; due:string};
function Shortcuts({items}:{items:Shortcut[]}) {
  return <nav aria-label="Akses cepat" className="service-shortcuts">{items.map(({label,to,icon:Icon})=>
    <Link key={to} to={to}><Icon size={22}/><span>{label}</span></Link>)}</nav>;
}
function SectionHead({title,to}:{title:string;to:string}) {
  return <header className="service-section"><h2>{title}</h2><Link to={to}>Lihat semua <ChevronRight size={14}/></Link></header>;
}
export function ServiceHome({visits}:{visits?:Visit[]}) {
  const kader=visits!==undefined;
  const shortcuts:Shortcut[]=kader?[
    {label:'Tugas saya',to:'/kader/tugas',icon:ClipboardCheck},
    {label:'Formulir',to:'/kader/formulir',icon:ClipboardList},
    {label:'Kunjungan',to:'/kader/formulir/kunjungan',icon:UsersRound}
  ]:[
    {label:'Pendaftaran',to:'/warga/daftar',icon:ClipboardList},
    {label:'Verifikasi',to:'/warga/status',icon:ShieldCheck},
    {label:'Program',to:'/warga/program',icon:BookOpen}
  ];
  const Icon=kader?ClipboardCheck:UsersRound;
  return <div className="service-home">
    <header className="service-sky"><div><h1 tabIndex={-1}>{kader?'Halo, Kader!':'Halo, Warga!'}</h1><p>{kader?'Ruang kerja Kader Posyandu':'Bersama Untuk Warga'}</p></div></header>
    <div className="service-layout"><div>
      <section className="service-feature"><div className="service-symbol"><Icon size={32}/></div><div><small>Pilot pendaftaran · Simulasi</small><h2>{kader?visits.length+' tugas terbuka':'Pendaftaran warga'}</h2><p>{kader?'Periksa jadwal dan catat hasil kunjungan.':'Daftarkan diri atau anak melalui wali.'}</p><Link to={kader?'/kader/tugas':'/warga/daftar'}>{kader?'Buka tugas':'Mulai daftar'} <ArrowRight size={14}/></Link></div></section>
      <Shortcuts items={shortcuts}/>
      {kader?<section className="service-panel"><SectionHead title="Prioritas kunjungan" to="/kader/tugas"/>{visits.slice(0,3).map(v=><Link className="service-row" key={v.id} to={'/kader/tugas/'+v.id}><CalendarDays/><span><b>{v.name}</b><small>{v.form}</small></span><em>{v.due}</em></Link>)}{!visits.length&&<p>Semua catatan tugas sudah terkirim.</p>}</section>:
      <section className="service-panel"><SectionHead title="Program & Informasi" to="/warga/program"/><Link className="service-program" to="/warga/program"><span>Pratinjau program</span><strong>Kebutuhan keluarga</strong><span>Lihat program <ArrowRight size={14}/></span></Link></section>}
    </div><aside><section className="service-panel"><h2>{kader?'Formulir Posyandu':'Layanan warga'}</h2>{(kader?[
      {label:'Kunjungan & pendaftaran',to:'/kader/formulir/kunjungan',icon:MapPin},
      {label:'Pertumbuhan balita',to:'/kader/formulir/pertumbuhan',icon:HeartPulse},
      {label:'Pendataan ibu hamil',to:'/kader/formulir/kehamilan',icon:UsersRound}
    ]:shortcuts).map(({label,to,icon:RowIcon})=><Link key={to} className="service-row" to={to}><RowIcon/><b>{label}</b><ChevronRight size={16}/></Link>)}</section>
    <section className="service-hours"><Clock3/><div><small>Jam layanan posko</small><strong>08.00 – 17.00 WIB</strong></div></section>
    <section className="service-panel"><h2>Pengumuman</h2><div className="service-row"><CalendarDays/><span><b>Pilot tujuh hari</b><small>Pendaftaran dan kunjungan kader menggunakan data contoh.</small></span></div></section></aside></div>
  </div>;
}
