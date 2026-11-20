import React, { useState } from 'react';
import type { GreenTerritoryScoring, ZoneCategory } from './types';
import { MapPin, Target, Users, AlertTriangle } from 'lucide-react';

interface Props {
  territories: GreenTerritoryScoring[];
}

export const TerritoryHeatmap: React.FC<Props> = ({ territories }) => {
  const [filterCity, setFilterCity] = useState<string>('ALL');
  const [filterZone, setFilterZone] = useState<string>('ALL');

  const filtered = territories.filter(t => {
    if (filterCity !== 'ALL' && t.city_name !== filterCity) return false;
    if (filterZone !== 'ALL' && t.zone_category !== filterZone) return false;
    return true;
  });

  const getZoneBadge = (zone: ZoneCategory) => {
    switch (zone) {
      case 'HIJAU_SERANG':
        return <span className="zone-pill zone-green">Hijau (Serang)</span>;
      case 'KUNING_INFILTRASI':
        return <span className="zone-pill zone-yellow">Kuning (Infiltrasi)</span>;
      case 'MERAH_ABAIKAN':
        return <span className="zone-pill zone-red">Merah (Bertahan)</span>;
    }
  };

  return (
    <div className="green-card territory-card">
      <div className="card-header">
        <div className="header-title">
          <Target className="icon-green" size={22} />
          <div>
            <h3>Geotargeting & Opportunity Scoring Engine</h3>
            <span className="subtitle">
              Prioritas Wilayah Berbasis Formula O_i (DPT x Swing x [0.6 NU + 0.4 (1 - Rival)])
            </span>
          </div>
        </div>

        {/* Filter controls */}
        <div className="filter-controls">
          <select value={filterCity} onChange={e => setFilterCity(e.target.value)}>
            <option value="ALL">Semua Kota / Kabupaten</option>
            <option value="Kabupaten Tangerang">Kabupaten Tangerang</option>
            <option value="Kota Tangerang">Kota Tangerang</option>
            <option value="Kota Tangerang Selatan">Kota Tangerang Selatan</option>
          </select>

          <select value={filterZone} onChange={e => setFilterZone(e.target.value)}>
            <option value="ALL">Semua Zona</option>
            <option value="HIJAU_SERANG">Zona Hijau (Serang)</option>
            <option value="KUNING_INFILTRASI">Zona Kuning (Infiltrasi)</option>
            <option value="MERAH_ABAIKAN">Zona Merah (Abaikan)</option>
          </select>
        </div>
      </div>

      {/* Tabel Scoring Wilayah */}
      <div className="table-wrapper">
        <table className="territory-table">
          <thead>
            <tr>
              <th>Wilayah / Kelurahan</th>
              <th>DPT / TPS</th>
              <th>Kultural NU</th>
              <th>Benteng Rival</th>
              <th>Skor O_i</th>
              <th>Zona Serangan</th>
              <th>Target Kuota Suara</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map(t => (
              <tr key={t.kelurahan_id}>
                <td>
                  <strong>{t.kelurahan_name}</strong>
                  <span className="cell-sub">
                    {t.kecamatan_name}, {t.city_name}
                  </span>
                </td>
                <td>
                  <span>{t.total_dpt.toLocaleString('id-ID')} DPT</span>
                  <span className="cell-sub">{t.total_tps} TPS</span>
                </td>
                <td>
                  <div className="mini-progress-container">
                    <span>{Math.round(t.nu_affinity_score * 100)}%</span>
                    <div className="mini-bar-track">
                      <div
                        className="mini-bar-fill bar-green"
                        style={{ width: `${t.nu_affinity_score * 100}%` }}
                      />
                    </div>
                  </div>
                </td>
                <td>
                  <div className="mini-progress-container">
                    <span>{Math.round(t.rival_fortress_score * 100)}%</span>
                    <div className="mini-bar-track">
                      <div
                        className="mini-bar-fill bar-red"
                        style={{ width: `${t.rival_fortress_score * 100}%` }}
                      />
                    </div>
                  </div>
                </td>
                <td>
                  <strong className="score-badge">{t.opportunity_score}</strong>
                </td>
                <td>{getZoneBadge(t.zone_category)}</td>
                <td>
                  <strong className="text-green">
                    {t.target_vote_quota.toLocaleString('id-ID')} Suara
                  </strong>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
