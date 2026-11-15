import {Link} from 'react-router-dom';
import {CheckCircle2, AlertCircle} from 'lucide-react';
import './citizen-verification.css';

type VerificationStatus='pending'|'assigned'|'needs_correction'|'verified';
type Props={status:VerificationStatus;areaCode:string;caseId:string};

export function CitizenVerificationPanel({status,caseId}:Props){
  const verified=status==='verified';
  const assigned=status==='assigned';
  const correction=status==='needs_correction';

  return (
    <div className="citizen-verification-panel">
      <div className="citizen-steps-horizontal" aria-label="Tahapan verifikasi">
        <div className="citizen-step done">
          <span className="step-icon"><CheckCircle2 size={14}/></span>
          <span className="step-label">Data Terkirim</span>
        </div>
        <div className={`step-divider ${assigned || verified ? 'active' : ''}`} />
        <div className={`citizen-step ${assigned || verified ? 'done' : ''}`}>
          <span className="step-icon"><CheckCircle2 size={14}/></span>
          <span className="step-label">Penugasan Kader</span>
        </div>
        <div className={`step-divider ${verified ? 'active' : ''}`} />
        <div className={`citizen-step ${verified ? 'done' : ''}`}>
          <span className="step-icon"><CheckCircle2 size={14}/></span>
          <span className="step-label">Verifikasi QR</span>
        </div>
      </div>
      {correction ? (
        <div className="citizen-step-correction">
          <AlertCircle size={14} />
          <span>Data perlu perbaikan: </span>
          <Link to={`/warga/daftar?case=${encodeURIComponent(caseId)}`}>Perbaiki data identitas &rarr;</Link>
        </div>
      ) : null}
    </div>
  );
}
