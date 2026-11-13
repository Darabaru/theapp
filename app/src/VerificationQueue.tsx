import {useState} from 'react';
import {Link} from 'react-router-dom';
import {CheckCircle2, ClipboardCheck, ClipboardList, MapPin, QrCode, UsersRound, ArrowRight} from 'lucide-react';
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

  return (
    <section className="verification-page">
      <header className="verification-header">
        <div className="verification-header-main">
          <span className="verification-kicker">Tugas Lapangan</span>
          <h1 tabIndex={-1}>Verifikasi Warga</h1>
          <p>Ambil permintaan di wilayah tugas Anda, lalu temui warga untuk memindai QR identitas.</p>
        </div>

        {/* Modern KPI Capacity Card */}
        <aside className="verification-capacity-card" aria-label={`${active.length} dari 5 tugas sedang dikerjakan`}>
          <div className="verification-capacity-top">
            <div className="verification-capacity-icon">
              <ClipboardList size={18}/>
            </div>
            <span className={`verification-capacity-badge ${remaining > 0 ? 'available' : 'full'}`}>
              {remaining > 0 ? `${remaining} Kuota Tersedia` : 'Kuota Penuh'}
            </span>
          </div>

          <div className="verification-capacity-stat">
            <div className="verification-capacity-numbers">
              <span className="verification-capacity-current">{active.length}</span>
              <span className="verification-capacity-total">/ 5</span>
            </div>
            <span className="verification-capacity-label">Tugas Berjalan</span>
          </div>

          <div className="verification-capacity-track" aria-hidden="true">
            {Array.from({length: 5}, (_, index) => (
              <div
                key={index}
                className={`verification-capacity-segment ${index < Math.min(active.length, 5) ? 'active' : ''}`}
              />
            ))}
          </div>

          <p className="verification-capacity-hint">
            Maksimal 5 tugas aktif bersamaan
            {remaining === 0 ? ' · Selesaikan tugas untuk membuka kuota' : ''}
          </p>
        </aside>
      </header>

      {/* Modern Segmented Tab Switcher */}
      <div className="verification-tabs" role="group" aria-label="Daftar verifikasi">
        <button
          type="button"
          className={tab === 'available' ? 'selected' : ''}
          aria-pressed={tab === 'available'}
          onClick={() => setTab('available')}
        >
          Tersedia
        </button>
        <button
          type="button"
          className={tab === 'mine' ? 'selected' : ''}
          aria-pressed={tab === 'mine'}
          onClick={() => setTab('mine')}
        >
          Tugas saya
          <span className="verification-tab-count">{active.length}</span>
        </button>
      </div>

      {tab === 'available' ? (
        <section aria-label="Permintaan tersedia" className="verification-empty-card">
          <div className="verification-empty-icon">
            <UsersRound size={28}/>
          </div>
          <h2>Antrean Bersama Belum Aktif</h2>
          <p>
            Permintaan warga per kelurahan dan tombol ambil tugas akan tampil di sini setelah pencocokan wilayah dan posyandu tersambung.
          </p>
          <div className="verification-preview-note">
            <strong>Rancangan Alur Kader</strong>
            <span>Kader pertama yang menerima akan tercatat sebagai penanggung jawab. Maksimal lima tugas yang belum selesai per kader.</span>
          </div>
        </section>
      ) : (
        <section aria-label="Tugas saya" className="verification-work">
          {active.length === 0 ? (
            <div className="verification-empty-card">
              <div className="verification-empty-icon">
                <ClipboardCheck size={28}/>
              </div>
              <h2>Belum Ada Tugas Berjalan</h2>
              <p>Tugas yang sudah Anda ambil akan muncul di sini bersama nama warga dan wilayah kunjungan.</p>
              <button className="verification-text-action" type="button" onClick={() => setTab('available')}>
                Lihat antrean tersedia <ArrowRight size={15}/>
              </button>
            </div>
          ) : (
            <div className="verification-task-list">
              {active.map(task => (
                <article className="verification-task" key={task.id}>
                  <div className="verification-task-top">
                    <span className="verification-task-state">Perlu Kunjungan</span>
                    <span className="verification-task-area">
                      <MapPin size={14}/> {task.area_code}
                    </span>
                  </div>
                  <h2>{task.full_name || 'Warga Terdaftar'}</h2>
                  {task.visit_address ? (
                    <p>{task.visit_address}</p>
                  ) : (
                    <p className="verification-task-address-empty">Alamat kunjungan dapat dilihat pada data warga saat QR dipindai.</p>
                  )}
                  <div className="verification-task-actions">
                    <button type="button" className="verification-scan-btn" onClick={onScan}>
                      <QrCode size={18}/> Pindai QR Warga
                    </button>
                    <Link to={`/formulir?task=${encodeURIComponent(task.id)}`} className="verification-form-link">
                      Buka formulir <ArrowRight size={15}/>
                    </Link>
                  </div>
                </article>
              ))}
            </div>
          )}

          {completed.length > 0 ? (
            <details className="verification-completed">
              <summary>
                <CheckCircle2 size={18}/>
                <span>Selesai diverifikasi ({completed.length})</span>
              </summary>
              <ul>
                {completed.map(task => (
                  <li key={task.id}>
                    <strong>{task.full_name || 'Warga terdaftar'}</strong>
                    <span>{task.area_code}</span>
                  </li>
                ))}
              </ul>
            </details>
          ) : null}
        </section>
      )}
    </section>
  );
}
