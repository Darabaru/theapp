import {useState} from 'react';
import {Link} from 'react-router-dom';
import {CheckCircle2, ClipboardCheck, MapPin, QrCode, UsersRound} from 'lucide-react';
import './verification-queue.css';

export type VerificationTask = {
  id:string;
  kind:string;
  full_name:string|null;
  area_code:string;
  visit_address:string|null;
  due_on:string;
  status:'assigned'|'completed';
};

type Props = {tasks:VerificationTask[];onScan:()=>void};

export function VerificationQueue({tasks,onScan}:Props){
  const [tab,setTab]=useState<'available'|'mine'>('mine');
  const visits=tasks.filter(task=>task.kind==='visit');
  const active=visits.filter(task=>task.status==='assigned');
  const completed=visits.filter(task=>task.status==='completed');
  const remaining=Math.max(0,5-active.length);

  return <section className="verification-page">
    <header className="verification-header">
      <div>
        <p className="verification-kicker">Tugas lapangan</p>
        <h1 tabIndex={-1}>Verifikasi Warga</h1>
        <p>Ambil permintaan di wilayah tugas Anda, lalu temui warga untuk memindai QR identitas.</p>
      </div>
      <div className="verification-capacity" aria-label={`${active.length} dari 5 tugas sedang dikerjakan`}>
        <strong>{active.length}<span>/5</span></strong>
        <span>Tugas berjalan</span>
        <div className="verification-capacity-slots" aria-hidden="true">{Array.from({length:5},(_,index)=><i key={index} className={index<Math.min(active.length,5)?'filled':''}/>)}</div>
        <small>Batas rancangan: 5 tugas aktif{remaining===0?' · selesaikan tugas lebih dulu':''}</small>
      </div>
    </header>

    <div className="verification-tabs" role="group" aria-label="Daftar verifikasi">
      <button type="button" aria-pressed={tab==='available'} onClick={()=>setTab('available')}>Tersedia</button>
      <button type="button" aria-pressed={tab==='mine'} onClick={()=>setTab('mine')}>Tugas saya <span>{active.length}</span></button>
    </div>

    {tab==='available'?<section aria-label="Permintaan tersedia" className="verification-empty">
      <div className="verification-empty-icon"><UsersRound size={28}/></div>
      <h2>Antrean bersama belum aktif</h2>
      <p>Permintaan warga per kelurahan dan tombol ambil tugas akan tampil di sini setelah pencocokan wilayah dan posyandu tersambung.</p>
      <div className="verification-preview-note"><strong>Rancangan aturan</strong><span>Kader pertama yang menerima akan tercatat sebagai penanggung jawab. Maksimal lima tugas yang belum selesai per kader.</span></div>
    </section>:<section aria-label="Tugas saya" className="verification-work">
      {active.length===0?<div className="verification-empty">
        <div className="verification-empty-icon"><ClipboardCheck size={28}/></div>
        <h2>Belum ada tugas berjalan</h2>
        <p>Tugas yang sudah Anda ambil akan muncul di sini bersama nama warga dan wilayah kunjungan.</p>
        <button className="verification-text-action" type="button" onClick={()=>setTab('available')}>Lihat antrean tersedia</button>
      </div>:<div className="verification-task-list">{active.map(task=><article className="verification-task" key={task.id}>
        <div className="verification-task-top"><span className="verification-task-state">Perlu kunjungan</span><span className="verification-task-area"><MapPin size={14}/>{task.area_code}</span></div>
        <h2>{task.full_name||'Warga terdaftar'}</h2>
        {task.visit_address?<p>{task.visit_address}</p>:<p>Alamat kunjungan lihat pada data warga saat QR dipindai.</p>}
        <div className="verification-task-actions"><button type="button" onClick={onScan}><QrCode size={18}/> Pindai QR warga</button><Link to={`/formulir?task=${encodeURIComponent(task.id)}`}>Buka formulir</Link></div>
      </article>)}</div>}
      {completed.length>0?<details className="verification-completed"><summary><CheckCircle2 size={18}/> Selesai diverifikasi ({completed.length})</summary><ul>{completed.map(task=><li key={task.id}><strong>{task.full_name||'Warga terdaftar'}</strong><span>{task.area_code}</span></li>)}</ul></details>:null}
    </section>}
  </section>;
}
