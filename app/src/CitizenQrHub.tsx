import {ArrowRight, HeartPulse, QrCode, ShieldCheck, ShoppingBasket} from 'lucide-react';
import {Link} from 'react-router-dom';
import './citizen-qr.css';

type Case = {status:'pending'|'assigned'|'needs_correction'|'verified';identity_confirmed_at:string|null};
type Claim = {status:string};

export function CitizenQrHub({registrations,claims}:{registrations:Case[];claims:Claim[]}){
  const identity=registrations.find(item=>item.status==='assigned'&&!item.identity_confirmed_at);
  const approvedClaim=claims.some(item=>['approved','reserved','ready'].includes(item.status));
  return <main className="citizen-qr-page">
    <header className="citizen-qr-heading"><span>QR WARGA DARABARU</span><h1>Pilih QR sesuai keperluan</h1><p>Setiap QR punya tujuan berbeda. Tunjukkan hanya saat petugas yang berwenang memintanya.</p></header>
    <div className="citizen-qr-options">
      <Link className="citizen-qr-option" to="/warga/status"><span className="citizen-qr-icon"><ShieldCheck size={27}/></span><span><strong>Verifikasi identitas</strong><small>Tunjukkan kepada pendamping yang ditugaskan saat pertemuan dan pemeriksaan KTP.</small><em>{identity?'QR tersedia · berlaku 10 menit':'Lihat status pendaftaran'}</em></span><ArrowRight size={20}/></Link>
      <Link className="citizen-qr-option" to="/warga/keluarga"><span className="citizen-qr-icon"><HeartPulse size={27}/></span><span><strong>Kehadiran Posyandu</strong><small>QR per anggota keluarga untuk pencatatan kunjungan di Posyandu.</small><em>Buka daftar anggota keluarga</em></span><ArrowRight size={20}/></Link>
      {approvedClaim?<Link className="citizen-qr-option" to="/warga/status"><span className="citizen-qr-icon"><ShoppingBasket size={27}/></span><span><strong>Pengambilan bantuan</strong><small>QR penebusan belum tersedia. Periksa status klaim dan petunjuk penyerahan bantuan.</small><em>Lihat status klaim</em></span><ArrowRight size={20}/></Link>
      :<div className="citizen-qr-option citizen-qr-disabled"><span className="citizen-qr-icon"><ShoppingBasket size={27}/></span><span><strong>Pengambilan bantuan</strong><small>QR penebusan akan tampil setelah klaim bantuan disetujui dan siap diambil.</small><em>Belum ada QR yang dapat digunakan</em></span><QrCode size={20}/></div>}
    </div>
  </main>;
}
