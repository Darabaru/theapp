import {Link} from 'react-router-dom';
import {CheckCircle2, QrCode, UserRound} from 'lucide-react';
import './citizen-verification.css';

type VerificationStatus='pending'|'assigned'|'needs_correction'|'verified';
type Props={status:VerificationStatus;areaCode:string;caseId:string};

export function CitizenVerificationPanel({status,areaCode,caseId}:Props){
  const verified=status==='verified';
  const assigned=status==='assigned';
  const correction=status==='needs_correction';
  return <section className="citizen-verification" aria-labelledby={`verification-title-${caseId}`}>
    <div className="citizen-verification-head">
      <div><p>Verifikasi identitas</p><h3 id={`verification-title-${caseId}`}>{verified?'Identitas sudah dikonfirmasi':correction?'Perbaiki data identitas':assigned?'Siapkan QR saat bertemu kader':'Menunggu kader mengambil tugas'}</h3></div>
      <span className={`citizen-verification-state ${status}`}>{verified?'Terverifikasi':correction?'Perlu perbaikan':assigned?'Dalam kunjungan':'Menunggu'}</span>
    </div>
    <div className="citizen-verification-steps" aria-label="Tahapan verifikasi">
      <span className="done"><CheckCircle2 size={17}/> Data dikirim</span>
      <span className={assigned||verified?'done':''}><CheckCircle2 size={17}/> Kader mengambil</span>
      <span className={verified?'done':''}><CheckCircle2 size={17}/> QR dipindai</span>
    </div>
    {!verified&&!correction?<div className="citizen-verification-officer">
      <span className="citizen-verification-avatar"><UserRound size={23}/></span>
      <div><strong>{assigned?'Kader penanggung jawab':'Belum ada kader penanggung jawab'}</strong><small>Wilayah {areaCode.replace(/[-_]/g,' ')} · Nama, foto, dan posyandu akan tampil setelah data penugasan tersedia.</small></div>
    </div>:null}
    {assigned?<p className="citizen-verification-help"><QrCode size={18}/> Saat kader datang, tunjukkan QR di bawah. Pastikan identitas kader sesuai sebelum pemindaian.</p>:null}
    {status==='pending'?<p className="citizen-verification-help">Permintaan Anda menunggu kader di wilayah yang sama. QR akan dipakai saat kunjungan tatap muka.</p>:null}
    {correction?<Link className="citizen-verification-fix" to={`/warga/daftar?case=${encodeURIComponent(caseId)}`}>Perbaiki data identitas</Link>:null}
  </section>;
}
