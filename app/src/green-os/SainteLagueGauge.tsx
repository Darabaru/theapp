import React from 'react';
import type { GreenSainteLagueDeficit } from './types';
import { ShieldAlert, TrendingUp, Award, Clock } from 'lucide-react';

interface Props {
  deficit: GreenSainteLagueDeficit;
}

export const SainteLagueGauge: React.FC<Props> = ({ deficit }) => {
  const currentSeat2Divisor = Math.round(deficit.current_verified_votes / 3);
  const thresholdSeat10 = deficit.threshold_seat_10_target; // 178.334 (PDIP kursi 2)
  const isWinningSeat2 = currentSeat2Divisor >= thresholdSeat10;
  const progressPercent = Math.min(
    100,
    Math.round((deficit.current_verified_votes / deficit.target_votes_total) * 100)
  );

  return (
    <div className="green-card sainte-lague-card">
      <div className="card-header">
        <div className="header-title">
          <Award className="icon-gold" size={22} />
          <div>
            <h3>Sainte-Laguë Quota Deficit Engine</h3>
            <span className="subtitle">Target 2 Kursi DPR RI PKB Dapil Banten III (2029)</span>
          </div>
        </div>
        <span className={`badge-status status-${deficit.status.toLowerCase()}`}>
          {deficit.status}
        </span>
      </div>

      <div className="gauge-grid">
        {/* Metrik Suara Total */}
        <div className="metric-box">
          <span className="metric-label">Target Suara Sah Partai</span>
          <span className="metric-value">{deficit.target_votes_total.toLocaleString('id-ID')}</span>
          <span className="metric-sub">Ambang batas aman 2 kursi</span>
        </div>

        {/* Suara Terkunci Saat Ini */}
        <div className="metric-box">
          <span className="metric-label">Suara Terkunci (P_vote ≥ 0.5)</span>
          <span className="metric-value text-green">{deficit.current_verified_votes.toLocaleString('id-ID')}</span>
          <span className="metric-sub">Baseline 2024: {deficit.baseline_votes_2024.toLocaleString('id-ID')}</span>
        </div>

        {/* Defisit Bersih */}
        <div className="metric-box">
          <span className="metric-label">Defisit Suara Bersih</span>
          <span className="metric-value text-amber">{deficit.deficit_remaining.toLocaleString('id-ID')}</span>
          <span className="metric-sub">Wajib dikonversi di lapangan</span>
        </div>

        {/* Kuota Harian */}
        <div className="metric-box">
          <span className="metric-label">Kuota Harian NIK Terkunci</span>
          <span className="metric-value text-blue">{deficit.daily_quota_required} NIK/Hari</span>
          <span className="metric-sub">Sisa Waktu: {deficit.days_to_election} Hari</span>
        </div>
      </div>

      {/* Bar Progress Konversi Suara */}
      <div className="progress-section">
        <div className="progress-label-row">
          <span>Progres Kuota Menuju 540.000 Suara</span>
          <strong>{progressPercent}%</strong>
        </div>
        <div className="progress-bar-track">
          <div
            className="progress-bar-fill"
            style={{ width: `${progressPercent}%` }}
          />
        </div>
      </div>

      {/* Perbandingan Nilai Pembagi Sainte-Laguë Kursi ke-10 */}
      <div className="comparison-box">
        <div className="comp-header">
          <TrendingUp size={18} />
          <strong>Simulasi Pembagi Kursi ke-10 (Sainte-Laguë ÷ 3):</strong>
        </div>
        <div className="comp-row">
          <div className="comp-item">
            <span>Nilai Pembagi PKB (Kursi ke-2):</span>
            <strong className={isWinningSeat2 ? 'text-green' : 'text-amber'}>
              {currentSeat2Divisor.toLocaleString('id-ID')} Suara
            </strong>
          </div>
          <div className="comp-divider">VS</div>
          <div className="comp-item">
            <span>Ambang Batas Kursi ke-10 (PDIP 2024):</span>
            <strong className="text-red">
              {thresholdSeat10.toLocaleString('id-ID')} Suara
            </strong>
          </div>
        </div>
        <p className="comp-note">
          {isWinningSeat2
            ? '✓ Ambang Batas Terlampaui: Kursi ke-2 PKB dalam posisi terkunci.'
            : `⚠ Defisit Pembagi: Butuh ${(thresholdSeat10 - currentSeat2Divisor).toLocaleString('id-ID')} suara pembagi lagi untuk menggusur kursi Marinus Gea (PDIP).`}
        </p>
      </div>
    </div>
  );
};
