import React from 'react';
import type { GreenCompetitorProfile } from './types';
import { Crosshair, ShieldCheck, AlertOctagon } from 'lucide-react';

interface Props {
  competitors: GreenCompetitorProfile[];
}

export const CompetitorIntelligenceMatrix: React.FC<Props> = ({ competitors }) => {
  return (
    <div className="green-card competitor-card">
      <div className="card-header">
        <div className="header-title">
          <Crosshair className="icon-red" size={22} />
          <div>
            <h3>Competitor Vulnerability & Counter-Doctrine Matrix</h3>
            <span className="subtitle">
              Peta Anatomi 10 Kursi DPR RI Banten III & Target Penggusuran 2029
            </span>
          </div>
        </div>
      </div>

      <div className="competitor-grid">
        {competitors.map(c => {
          const vulnPercent = Math.round(c.vulnerability_score * 100);
          return (
            <div
              key={c.competitor_id}
              className={`comp-card ${c.is_target_seat ? 'target-highlight' : ''}`}
            >
              <div className="comp-card-top">
                <div>
                  <span className="party-badge">{c.party_name}</span>
                  <h4>{c.name}</h4>
                  <span className="sub-seat">
                    Kursi ke-{c.seat_rank_2024} (Sainte-Laguë ÷ {c.seat_divisor_sainte_lague})
                  </span>
                </div>
                {c.is_target_seat && (
                  <span className="target-tag">
                    <AlertOctagon size={14} /> Target Rampasan
                  </span>
                )}
              </div>

              <div className="comp-stats-row">
                <div>
                  <small>Suara Sah 2024</small>
                  <strong>{c.historical_votes_2024.toLocaleString('id-ID')}</strong>
                </div>
                <div>
                  <small>Nilai Pembagi</small>
                  <strong>{c.effective_sainte_lague_votes.toLocaleString('id-ID')}</strong>
                </div>
                <div>
                  <small>Tingkat Kerentanan</small>
                  <strong className={vulnPercent >= 80 ? 'text-red' : 'text-blue'}>
                    {vulnPercent}%
                  </strong>
                </div>
              </div>

              <div className="comp-body">
                <div className="note-block">
                  <strong>Kelemahan Fatal / Celah Serangan:</strong>
                  <p>{c.weakness_notes}</p>
                </div>
                <div className="doctrine-block">
                  <strong>Doktrin Penetrasi Green OS:</strong>
                  <p>{c.counter_doctrine}</p>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
