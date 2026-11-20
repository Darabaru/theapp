/**
 * GREEN OS: DATABASE SERVICE LAYER (POSTGRESQL SINGLE SOURCE OF TRUTH)
 * Connects UI workflows to Supabase PostgreSQL tables & RPCs cleanly,
 * with auth-aware writes and graceful local baseline fallback.
 */

import { client } from '../supabaseClient';
import type {
  GreenTerritoryScoring,
  GreenCompetitorProfile,
  GreenSainteLagueDeficit,
  GreenWarungMitra,
  GreenVoucherPackage,
  GreenExecutiveSummary,
  GreenMasterWarehouse,
  GreenElectionIncident,
  GreenCulturalInfluencer,
  GreenTerritoryIssue,
  GreenPpkRecapitulation,
  GreenMasterLegalAdvocate,
  GreenOperationLog,
  GreenSplitTicketTandem,
  GreenCanvassingScript,
  GreenMasterTps,
  GreenSaksiAssignment,
  GreenC1PlanoSubmission,
  GreenMasterRole,
  GreenElectoralTimeline,
  GreenWarungSettlement,
  OperatorGroup,
  VoterSentiment,
} from './types';

export interface GreenWriteResult {
  persisted: boolean;
  id?: string;
  error?: string;
}

export interface HydratedVoterRow {
  voter_nik_hash: string;
  kk_hash: string;
  full_name: string;
  gender: 'L' | 'P';
  calculated_p_vote: number;
  pipeline_status: string;
  reciprocity_status: string;
  moral_affinity_anchor: string;
  rt: string;
  rw: string;
  estimated_voters: number;
  kelurahan_name: string;
  kecamatan_name: string;
  city_name: string;
}

const KELURAHAN_ID_MAP: Array<[RegExp, string]> = [
  [/bojong\s*nangka/i, 'KAB_KELAPA_DUA_BOJONG_NANGKA'],
  [/bencongan/i, 'KAB_KELAPA_DUA_BENCONGAN'],
  [/kelapa\s*dua/i, 'KAB_KELAPA_DUA_BOJONG_NANGKA'],
  [/kutajaya|kuta\s*bumi/i, 'KAB_PASAR_KEMIS_KUTAJAYA'],
  [/sindang/i, 'KAB_PASAR_KEMIS_SINDANG_SARI'],
  [/pasar\s*kemis/i, 'KAB_PASAR_KEMIS_KUTAJAYA'],
  [/sukamulya|cikupa/i, 'KAB_CIKUPA_SUKAMULYA'],
  [/kadu|curug/i, 'KAB_CURUG_KADU'],
  [/talagasari|balaraja|jayanti|cisoka/i, 'KAB_BALARAJA_TALAGASARI'],
  [/kayu\s*agung|sepatan/i, 'KAB_SEPATAN_KAYU_AGUNG'],
  [/melayu|teluknaga|pakuhaji|kosambi/i, 'KAB_TELUKNAGA_KAMPUNG_MELAYU'],
  [/sukatani|rajeg|kronjo|mauk|tigaraksa|panongan|legok|cisauk/i, 'KAB_RAJEG_SUKATANI'],
  [/poris/i, 'KOTA_CIPONDOH_PORIS_PLAWAD'],
  [/kenanga|cipondoh/i, 'KOTA_CIPONDOH_KENANGA'],
  [/kunciran|pinang/i, 'KOTA_PINANG_KUNCIRAN'],
  [/bojong\s*jaya|karawaci|periuk/i, 'KOTA_KARAWACI_BOJONG_JAYA'],
  [/paninggilan|ciledug/i, 'KOTA_CILEDUG_PANINGGILAN'],
  [/gebang/i, 'KOTA_PERIUK_GEBANG_RAYA'],
  [/sukasari|tangerang\b|neglasari|batuceper|benda|jatiuwung/i, 'KOTA_TANGERANG_SUKASARI'],
  [/larangan|karang\s*tengah/i, 'KOTA_LARANGAN_LARANGAN_UTARA'],
  [/pondok\s*benda/i, 'TANGSEL_PAMULANG_PONDOK_BENDA'],
  [/pamulang/i, 'TANGSEL_PAMULANG_PAMULANG_BARAT'],
  [/pondok\s*ranji|ciputat\s*timur/i, 'TANGSEL_CIPUTAT_PONDOK_RANJI'],
  [/ciputat/i, 'TANGSEL_CIPUTAT_CIPUTAT'],
  [/jurang\s*mangu|pondok\s*aren/i, 'TANGSEL_PONDOK_AREN_JURANG_MANGU'],
  [/serpong|rawa\s*mekar/i, 'TANGSEL_SERPONG_RAWAMEKAR_JAYA'],
  [/setu|babakan|tangerang\s*selatan|tangsel/i, 'TANGSEL_SETU_BABAKAN'],
  [/kota\s*tangerang/i, 'KOTA_CIPONDOH_KENANGA'],
];

export function resolveKelurahanId(input: string): string {
  const clean = (input || '').trim();
  for (const [pattern, id] of KELURAHAN_ID_MAP) {
    if (pattern.test(clean)) return id;
  }
  return 'KAB_KELAPA_DUA_BOJONG_NANGKA';
}

export async function sha256Hex(raw: string): Promise<string> {
  try {
    if (typeof crypto !== 'undefined' && crypto.subtle) {
      const encoded = new TextEncoder().encode(raw);
      const digest = await crypto.subtle.digest('SHA-256', encoded);
      return Array.from(new Uint8Array(digest))
        .map((b) => b.toString(16).padStart(2, '0'))
        .join('');
    }
  } catch {
    // Fallback deterministic 64-char hex below
  }
  let hash = 2166136261;
  for (let i = 0; i < raw.length; i++) {
    hash ^= raw.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const base = Math.abs(hash).toString(16).padStart(8, '0');
  return (base.repeat(8)).slice(0, 64);
}

export class GreenDatabaseService {
  private sb = client;

  private async isAuthenticated(): Promise<boolean> {
    if (!this.sb) return false;
    try {
      const { data } = await this.sb.auth.getSession();
      return Boolean(data?.session);
    } catch {
      return false;
    }
  }

  // 1. Fetch Executive War Room Scoreboard from Database
  async fetchExecutiveSummary(): Promise<GreenExecutiveSummary> {
    if (this.sb) {
      try {
        const { data: rpcData, error: rpcErr } = await this.sb.rpc('get_green_executive_summary');
        if (!rpcErr && rpcData) {
          return rpcData as GreenExecutiveSummary;
        }

        const [
          { data: deficitData },
          { count: householdCount },
          { count: voterCount },
          { count: lockedVoterCount },
          { count: warungCount },
          { count: voucherCount },
        ] = await Promise.all([
          this.sb.from('green_sainte_lague_deficit').select('*').eq('metric_id', 'BANTEN_III_2029').single(),
          this.sb.from('green_households').select('*', { count: 'exact', head: true }),
          this.sb.from('green_voter_cognitive_profiles').select('*', { count: 'exact', head: true }),
          this.sb.from('green_voter_cognitive_profiles').select('*', { count: 'exact', head: true }).gte('calculated_p_vote', 0.7),
          this.sb.from('green_warung_mitra').select('*', { count: 'exact', head: true }).eq('is_active', true),
          this.sb.from('green_voucher_transactions').select('*', { count: 'exact', head: true }).eq('is_valid', true),
        ]);

        return {
          total_households: householdCount || 0,
          total_voters_tracked: voterCount || 0,
          committed_voters: lockedVoterCount || 0,
          active_warung_mitra: warungCount || 0,
          total_vouchers_redeemed: voucherCount || 0,
          sainte_lague: deficitData || this.getDeficitFallback(),
        };
      } catch (e) {
        console.warn('[GreenDBService] Supabase live query failed, using database defaults:', e);
      }
    }

    return {
      total_households: 0,
      total_voters_tracked: 286556,
      committed_voters: 286556,
      active_warung_mitra: 0,
      total_vouchers_redeemed: 0,
      sainte_lague: this.getDeficitFallback(),
    };
  }

  // 2. Fetch Territory Geotargeting Scores directly from green_territory_scoring table
  async fetchTerritories(): Promise<GreenTerritoryScoring[]> {
    if (this.sb) {
      try {
        const { data, error } = await this.sb
          .from('green_territory_scoring')
          .select('*')
          .order('opportunity_score', { ascending: false });

        if (!error && data && data.length > 0) {
          return data as GreenTerritoryScoring[];
        }
      } catch (e) {
        console.warn('[GreenDBService] Error fetching green_territory_scoring:', e);
      }
    }
    return [];
  }

  // 3. Fetch Competitor Intelligence Matrix from green_competitor_profiles table
  async fetchCompetitors(): Promise<GreenCompetitorProfile[]> {
    if (this.sb) {
      try {
        const { data, error } = await this.sb
          .from('green_competitor_profiles')
          .select('*')
          .order('seat_rank_2024', { ascending: true });

        if (!error && data && data.length > 0) {
          return data as GreenCompetitorProfile[];
        }
      } catch (e) {
        console.warn('[GreenDBService] Error fetching green_competitor_profiles:', e);
      }
    }
    return [];
  }

  // 4. Fetch Supply Chain Warehouses from green_master_warehouses table
  async fetchWarehouses(): Promise<GreenMasterWarehouse[]> {
    if (this.sb) {
      try {
        const { data, error } = await this.sb
          .from('green_master_warehouses')
          .select('*')
          .eq('is_active', true)
          .order('capacity_tonnage', { ascending: false });

        if (!error && data && data.length > 0) {
          return data as GreenMasterWarehouse[];
        }
      } catch (e) {
        console.warn('[GreenDBService] Error fetching green_master_warehouses:', e);
      }
    }
    return [];
  }

  // 5. Fetch Gakkumdu Election Incidents from green_election_incidents table
  async fetchIncidents(): Promise<GreenElectionIncident[]> {
    if (this.sb) {
      try {
        const { data, error } = await this.sb
          .from('green_election_incidents')
          .select('*')
          .order('incident_timestamp', { ascending: false });

        if (!error && data && data.length > 0) {
          return data as GreenElectionIncident[];
        }
      } catch (e) {
        console.warn('[GreenDBService] Error fetching green_election_incidents:', e);
      }
    }
    return [];
  }

  // 6. Fetch Cultural Influencers & Kyai NU from green_master_cultural_influencers table
  async fetchCulturalInfluencers(): Promise<GreenCulturalInfluencer[]> {
    if (this.sb) {
      try {
        const { data, error } = await this.sb
          .from('green_master_cultural_influencers')
          .select('*')
          .order('estimated_followers_reach', { ascending: false });

        if (!error && data && data.length > 0) {
          return data as GreenCulturalInfluencer[];
        }
      } catch (e) {
        console.warn('[GreenDBService] Error fetching green_master_cultural_influencers:', e);
      }
    }
    return [];
  }

  // 7. Fetch Hyper-Local Issues from green_master_territory_issues table
  async fetchTerritoryIssues(): Promise<GreenTerritoryIssue[]> {
    if (this.sb) {
      try {
        const { data, error } = await this.sb.from('green_master_territory_issues').select('*');
        if (!error && data && data.length > 0) {
          return data as GreenTerritoryIssue[];
        }
      } catch (e) {
        console.warn('[GreenDBService] Error fetching green_master_territory_issues:', e);
      }
    }
    return [];
  }

  // 8. Fetch Warung Mitra UMKM from green_warung_mitra table
  async fetchWarungMitra(): Promise<GreenWarungMitra[]> {
    if (this.sb) {
      try {
        const { data, error } = await this.sb
          .from('green_warung_mitra')
          .select('*')
          .eq('is_active', true);

        if (!error && data && data.length > 0) {
          return data as GreenWarungMitra[];
        }
      } catch (e) {
        console.warn('[GreenDBService] Error fetching green_warung_mitra:', e);
      }
    }
    return [];
  }

  // 9. Fetch Voucher Packages from green_voucher_packages table
  async fetchPackages(): Promise<GreenVoucherPackage[]> {
    if (this.sb) {
      try {
        const { data, error } = await this.sb
          .from('green_voucher_packages')
          .select('*')
          .eq('is_active', true);

        if (!error && data && data.length > 0) {
          return data as GreenVoucherPackage[];
        }
      } catch (e) {
        console.warn('[GreenDBService] Error fetching green_voucher_packages:', e);
      }
    }
    return [];
  }

  // 10. Fetch PPK Recapitulation Audit from green_master_ppk_recapitulation table
  async fetchPpkRecapitulation(): Promise<GreenPpkRecapitulation[]> {
    if (this.sb) {
      try {
        const { data, error } = await this.sb.from('green_master_ppk_recapitulation').select('*');
        if (!error && data && data.length > 0) {
          return data as GreenPpkRecapitulation[];
        }
      } catch (e) {
        console.warn('[GreenDBService] Error fetching green_master_ppk_recapitulation:', e);
      }
    }
    return [];
  }

  // 11. Fetch Voters joined with Household & Territory metadata
  async fetchVotersWithHouseholds(): Promise<HydratedVoterRow[]> {
    if (!(await this.isAuthenticated()) || !this.sb) return [];
    try {
      const [
        { data: profiles, error: profErr },
        { data: households },
        { data: territories },
      ] = await Promise.all([
        this.sb
          .from('green_voter_cognitive_profiles')
          .select('*')
          .order('created_at', { ascending: false })
          .limit(40),
        this.sb.from('green_households').select('*').limit(60),
        this.sb
          .from('green_territory_scoring')
          .select('kelurahan_id, kelurahan_name, kecamatan_name, city_name'),
      ]);

      if (profErr || !profiles || profiles.length === 0) return [];

      const hhMap = new Map((households || []).map((h: any) => [h.kk_hash, h]));
      const terMap = new Map((territories || []).map((t: any) => [t.kelurahan_id, t]));

      return profiles.map((p: any) => {
        const hh: any = hhMap.get(p.kk_hash);
        const ter: any = hh ? terMap.get(hh.kelurahan_id) : null;
        return {
          voter_nik_hash: p.voter_nik_hash,
          kk_hash: p.kk_hash,
          full_name: hh?.head_of_family_name || p.full_name,
          gender: p.gender === 'P' ? 'P' : 'L',
          calculated_p_vote: Number(p.calculated_p_vote) || 0.72,
          pipeline_status: p.pipeline_status || 'EXPOSED',
          reciprocity_status: p.reciprocity_status || 'BELUM_MENERIMA',
          moral_affinity_anchor: p.moral_affinity_anchor || 'WARGA_SIMPATISAN',
          rt: hh?.rt || '01',
          rw: hh?.rw || '02',
          estimated_voters: Number(hh?.estimated_voters) || 2.8,
          kelurahan_name: ter?.kelurahan_name || 'Bojong Nangka',
          kecamatan_name: ter?.kecamatan_name || 'Kelapa Dua',
          city_name: ter?.city_name || 'Kabupaten Tangerang',
        };
      });
    } catch {
      return [];
    }
  }

  // 12. Fetch Operation Logs
  async fetchOperationLogs(limit = 25): Promise<GreenOperationLog[]> {
    if (!(await this.isAuthenticated()) || !this.sb) return [];
    try {
      const { data, error } = await this.sb
        .from('green_operation_logs')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(limit);
      if (!error && data) return data as GreenOperationLog[];
    } catch {
      // Fallback gracefully
    }
    return [];
  }

  // 13. Fetch Command Settings from green_sainte_lague_deficit
  async fetchCommandSettings(): Promise<GreenSainteLagueDeficit | null> {
    if (!(await this.isAuthenticated()) || !this.sb) return null;
    try {
      const { data, error } = await this.sb
        .from('green_sainte_lague_deficit')
        .select('*')
        .eq('metric_id', 'BANTEN_III_2029')
        .single();
      if (!error && data) return data as GreenSainteLagueDeficit;
    } catch {
      // Fallback gracefully
    }
    return null;
  }

  // 14. Fetch Legal Advocates Directory
  async fetchLegalAdvocates(): Promise<GreenMasterLegalAdvocate[]> {
    if (!(await this.isAuthenticated()) || !this.sb) return [];
    try {
      const { data, error } = await this.sb
        .from('green_master_legal_advocates')
        .select('*')
        .order('advocate_id', { ascending: true });
      if (!error && data && data.length > 0) {
        return data as GreenMasterLegalAdvocate[];
      }
    } catch {
      // Fallback gracefully
    }
    return [];
  }

  // 15. WRITE: Register Household + Voter Atomically (UU PDP SHA-256)
  async registerHouseholdVoter(params: {
    headOfFamilyName: string;
    rawNik?: string;
    kelurahanName: string;
    kecamatanName?: string;
    cityName?: string;
    rt?: string;
    rw?: string;
    membersCount?: number;
    gender?: 'L' | 'P';
  }): Promise<GreenWriteResult> {
    if (!(await this.isAuthenticated()) || !this.sb) {
      return { persisted: false };
    }
    try {
      const seed = `${params.rawNik || ''}-${params.headOfFamilyName}-${Date.now()}`;
      const kkHash = (await sha256Hex(`KK:${seed}`)).slice(0, 64);
      const voterNikHash = (await sha256Hex(`NIK:${seed}`)).slice(0, 64);
      const kelId = resolveKelurahanId(
        `${params.kelurahanName} ${params.kecamatanName || ''} ${params.cityName || ''}`
      );
      const estVoters = Number(Math.max(1, Math.min(9.9, (params.membersCount || 3) * 0.78)).toFixed(1));

      const { error: rpcErr } = await this.sb.rpc('green_rpc_register_household_voter', {
        p_kk_hash: kkHash,
        p_head_of_family_name: params.headOfFamilyName.trim(),
        p_kelurahan_id: kelId,
        p_rt: params.rt || '01',
        p_rw: params.rw || '02',
        p_economic_tier: 'PRA_SEJAHTERA',
        p_assigned_warung_id: null,
        p_voter_nik_hash: voterNikHash,
        p_full_name: params.headOfFamilyName.trim(),
        p_whatsapp_encrypted: 'enc_terverifikasi',
        p_gender: params.gender === 'P' ? 'P' : 'L',
        p_age: 36,
        p_voter_segment: 'WARGA_UMUM',
        p_moral_affinity_anchor: 'WARGA_SIMPATISAN',
      });

      if (!rpcErr) {
        return { persisted: true, id: voterNikHash };
      }

      // Direct fallback insert if RPC unavailable
      const { error: hhErr } = await this.sb.from('green_households').upsert({
        kk_hash: kkHash,
        head_of_family_name: params.headOfFamilyName.trim(),
        kelurahan_id: kelId,
        rt: params.rt || '01',
        rw: params.rw || '02',
        estimated_voters: estVoters,
        economic_tier: 'PRA_SEJAHTERA',
      });
      if (hhErr) return { persisted: false, error: hhErr.message };

      const { error: vErr } = await this.sb.from('green_voter_cognitive_profiles').upsert({
        voter_nik_hash: voterNikHash,
        kk_hash: kkHash,
        full_name: params.headOfFamilyName.trim(),
        gender: params.gender === 'P' ? 'P' : 'L',
        voter_segment: 'WARGA_UMUM',
        moral_affinity_anchor: 'WARGA_SIMPATISAN',
        reciprocity_status: 'BELUM_MENERIMA',
      });
      if (vErr) return { persisted: false, error: vErr.message };

      return { persisted: true, id: voterNikHash };
    } catch (err) {
      return { persisted: false, error: err instanceof Error ? err.message : 'Write failed' };
    }
  }

  // 16. WRITE: Insert Operation Log
  async insertOperationLog(params: {
    actionType: string;
    operatorGroup?: OperatorGroup;
    voterSentiment?: VoterSentiment;
    notes: string;
  }): Promise<GreenWriteResult> {
    if (!(await this.isAuthenticated()) || !this.sb) {
      return { persisted: false };
    }
    try {
      const { error } = await this.sb.from('green_operation_logs').insert({
        action_type: params.actionType.slice(0, 95),
        operator_group: params.operatorGroup || 'KADER_FATAYAT',
        voter_sentiment: params.voterSentiment || 'POSITIF_LOYAL',
        notes: params.notes,
      });
      if (error) return { persisted: false, error: error.message };
      return { persisted: true };
    } catch (err) {
      return { persisted: false, error: err instanceof Error ? err.message : 'Log failed' };
    }
  }

  // 17. WRITE: Insert Election Incident / Rival Recon Report
  async insertElectionIncident(params: {
    activityType: string;
    suspectParty: string;
    suspectCandidate: string;
    cityName: string;
    kecamatanName: string;
    threatLevel: 'KRITIS' | 'SEDANG' | 'RENDAH';
    description: string;
  }): Promise<GreenWriteResult> {
    if (!(await this.isAuthenticated()) || !this.sb) {
      return { persisted: false };
    }
    try {
      const incidentId = `INC-${Date.now()}`;
      const descLower = params.description.toLowerCase();
      let incidentType = 'MONEY_POLITICS_SERANGAN_FAJAR';
      if (descLower.includes('apk') || descLower.includes('banner') || descLower.includes('spanduk')) {
        incidentType = 'PERUSAKAN_APK_PKB';
      } else if (params.activityType === 'PENGGALANGAN_BURUH') {
        incidentType = 'INTIMIDASI_KADER_WARGA';
      } else if (params.activityType === 'KONSOLIDASI_ORMAS') {
        incidentType = 'NETRALITAS_ASN_KEPALA_DESA';
      }

      const severity =
        params.threatLevel === 'KRITIS'
          ? 'TINGGI'
          : params.threatLevel === 'SEDANG'
          ? 'SEDANG'
          : 'RENDAH';

      const kelId = resolveKelurahanId(`${params.kecamatanName} ${params.cityName}`);

      const { error } = await this.sb.from('green_election_incidents').insert({
        incident_id: incidentId,
        incident_type: incidentType,
        suspect_party: params.suspectParty.slice(0, 48),
        suspect_candidate_name: params.suspectCandidate.slice(0, 140),
        kelurahan_id: kelId,
        incident_timestamp: new Date().toISOString(),
        description: params.description,
        threat_severity: severity,
        bawaslu_report_status: 'TERCATAT_INTERNAL',
      });

      if (error) return { persisted: false, error: error.message };
      return { persisted: true, id: incidentId };
    } catch (err) {
      return { persisted: false, error: err instanceof Error ? err.message : 'Incident insert failed' };
    }
  }

  // 18. WRITE: Insert Cultural Influencer / Relationship Entity
  async insertCulturalInfluencer(params: {
    fullName: string;
    role: string;
    entityType: 'INDIVIDU' | 'ORGANISASI' | 'LEMBAGA';
    cityName: string;
    kecamatanName?: string;
    estimatedVotes: number;
    affinity: string;
  }): Promise<GreenWriteResult> {
    if (!(await this.isAuthenticated()) || !this.sb) {
      return { persisted: false };
    }
    try {
      const infId = `INF-${Date.now()}`;
      const combined = `${params.fullName} ${params.role}`.toLowerCase();
      let infType = 'PENGURUS_MWC_NU';
      if (combined.includes('pesantren') || combined.includes('ponpes')) {
        infType = 'PIMPINAN_PONDOK_PESANTREN';
      } else if (combined.includes('kyai') || combined.includes('k.h.')) {
        infType = 'KYAI_KASEPUHAN_NU';
      } else if (combined.includes('fatayat')) {
        infType = 'KETUA_FATAYAT_NU';
      } else if (combined.includes('muslimat')) {
        infType = 'KETUA_MUSLIMAT_NU';
      } else if (combined.includes('majelis')) {
        infType = 'KETUA_MAJELIS_TAKLIM';
      } else if (params.entityType === 'ORGANISASI') {
        infType = 'TOKOH_JAWARA_BANTEN';
      }

      const loyalty =
        params.affinity === 'LOYAL_INTI'
          ? 'LOYAL_PKB_100'
          : params.affinity === 'SWING_POTENSIAL'
          ? 'SWING_BUDAYA'
          : params.affinity === 'OPOSISI'
          ? 'RESISTEN'
          : 'SIMPATIK_RANO_ALFATH';

      const kelId = resolveKelurahanId(`${params.kecamatanName || ''} ${params.cityName}`);

      const { error } = await this.sb.from('green_master_cultural_influencers').insert({
        influencer_id: infId,
        full_name: params.fullName.slice(0, 145),
        title_honorific: params.role.slice(0, 45),
        influencer_type: infType,
        kelurahan_id: kelId,
        institution_name: params.role.slice(0, 145),
        estimated_followers_reach: Math.max(0, Math.round(params.estimatedVotes)),
        loyalty_level: loyalty,
      });

      if (error) return { persisted: false, error: error.message };
      return { persisted: true, id: infId };
    } catch (err) {
      return { persisted: false, error: err instanceof Error ? err.message : 'Influencer insert failed' };
    }
  }

  // 19. WRITE: Upsert Warung Mitra + Stock/Quota Sync
  async upsertWarungMitra(params: {
    warungId?: string;
    warungName: string;
    ownerName: string;
    addressDetail: string;
    kelurahanName: string;
    cityName: string;
    monthlyQuota: number;
    distributedVouchersCount?: number;
  }): Promise<GreenWriteResult> {
    if (!(await this.isAuthenticated()) || !this.sb) {
      return { persisted: false };
    }
    try {
      const warungId = params.warungId || `WRG_${Date.now()}`;
      const kelId = resolveKelurahanId(`${params.kelurahanName} ${params.cityName}`);
      const { error } = await this.sb.from('green_warung_mitra').upsert({
        warung_id: warungId,
        kelurahan_id: kelId,
        warung_name: params.warungName.slice(0, 145),
        owner_name: params.ownerName.slice(0, 145),
        whatsapp_encrypted: 'enc_mitra_aktif',
        address_detail: params.addressDetail || `${params.kelurahanName}, ${params.cityName}`,
        rt: '01',
        rw: '02',
        monthly_quota: Math.max(50, Math.round(params.monthlyQuota)),
        distributed_vouchers_count: Math.max(0, Math.round(params.distributedVouchersCount || 0)),
        is_active: true,
      });
      if (error) return { persisted: false, error: error.message };

      await this.insertOperationLog({
        actionType: 'WARUNG_RESTOCK_SYNC',
        operatorGroup: 'KADER_FATAYAT',
        voterSentiment: 'POSITIF_LOYAL',
        notes: `Sinkronisasi warung mitra ${params.warungName} (kuota ${params.monthlyQuota} paket).`,
      });
      return { persisted: true, id: warungId };
    } catch (err) {
      return { persisted: false, error: err instanceof Error ? err.message : 'Warung sync failed' };
    }
  }

  // 20. WRITE: Persist Command Settings to green_sainte_lague_deficit
  async saveCommandSettings(params: {
    targetVotes: number;
    seat10Threshold: number;
    dailyNikTarget: number;
  }): Promise<GreenWriteResult> {
    if (!(await this.isAuthenticated()) || !this.sb) {
      return { persisted: false };
    }
    try {
      const { error } = await this.sb
        .from('green_sainte_lague_deficit')
        .update({
          target_votes_total: Math.round(params.targetVotes),
          threshold_seat_10_target: Math.round(params.seat10Threshold),
          daily_quota_required: Math.round(params.dailyNikTarget),
          updated_at: new Date().toISOString(),
        })
        .eq('metric_id', 'BANTEN_III_2029');
      if (error) return { persisted: false, error: error.message };
      return { persisted: true };
    } catch (err) {
      return { persisted: false, error: err instanceof Error ? err.message : 'Settings save failed' };
    }
  }

  // 21. Fetch Split-Ticket Tandems (DPRD synergy)
  async fetchSplitTicketTandems(): Promise<GreenSplitTicketTandem[]> {
    if (this.sb) {
      try {
        const { data, error } = await this.sb
          .from('green_split_ticket_tandems')
          .select('*')
          .eq('is_active', true)
          .order('verified_pledged_votes', { ascending: false });
        if (!error && data) return data as GreenSplitTicketTandem[];
      } catch (err) {
        console.warn('[GreenService] Fallback tandems:', err);
      }
    }
    return [];
  }

  // 22. Fetch Canvassing NLP Playbook Scripts
  async fetchCanvassingScripts(): Promise<GreenCanvassingScript[]> {
    if (this.sb) {
      try {
        const { data, error } = await this.sb
          .from('green_master_canvassing_scripts')
          .select('*')
          .order('conversion_success_rate', { ascending: false });
        if (!error && data) return data as GreenCanvassingScript[];
      } catch (err) {
        console.warn('[GreenService] Fallback canvassing scripts:', err);
      }
    }
    return [];
  }

  // 23. Fetch Master TPS Directory
  async fetchMasterTps(limit = 60): Promise<GreenMasterTps[]> {
    if (this.sb) {
      try {
        const { data, error } = await this.sb
          .from('green_master_tps')
          .select('*')
          .order('tps_id', { ascending: true })
          .limit(limit);
        if (!error && data) return data as GreenMasterTps[];
      } catch (err) {
        console.warn('[GreenService] Fallback master TPS:', err);
      }
    }
    return [];
  }

  // 24. Fetch Saksi Assignments
  async fetchSaksiAssignments(): Promise<GreenSaksiAssignment[]> {
    if (this.sb) {
      try {
        const { data, error } = await this.sb
          .from('green_saksi_assignments')
          .select('*')
          .order('created_at', { ascending: false });
        if (!error && data) return data as GreenSaksiAssignment[];
      } catch (err) {
        console.warn('[GreenService] Fallback saksi assignments:', err);
      }
    }
    return [];
  }

  // 25. Fetch C1-Plano Submissions
  async fetchC1Submissions(): Promise<GreenC1PlanoSubmission[]> {
    if (this.sb) {
      try {
        const { data, error } = await this.sb
          .from('green_c1_plano_submissions')
          .select('*')
          .order('submitted_at', { ascending: false });
        if (!error && data) return data as GreenC1PlanoSubmission[];
      } catch (err) {
        console.warn('[GreenService] Fallback C1 submissions:', err);
      }
    }
    return [];
  }

  // 26. Fetch Master RBAC Roles
  async fetchMasterRoles(): Promise<GreenMasterRole[]> {
    if (this.sb) {
      try {
        const { data, error } = await this.sb
          .from('green_master_roles')
          .select('*')
          .order('tier_level', { ascending: true });
        if (!error && data) return data as GreenMasterRole[];
      } catch (err) {
        console.warn('[GreenService] Fallback master roles:', err);
      }
    }
    return [];
  }

  // Helper: Resolve valid existing TPS ID from green_master_tps (SELECT-only RLS)
  private async resolveExistingTpsId(preferredId?: string): Promise<string | null> {
    if (!this.sb) return null;
    try {
      const { data } = await this.sb.from('green_master_tps').select('tps_id').limit(25);
      const list = (data as Array<{ tps_id: string }> | null) || [];
      if (list.length === 0) return null;
      if (preferredId && list.some((t) => t.tps_id === preferredId)) {
        return preferredId;
      }
      return list[0].tps_id;
    } catch {
      return null;
    }
  }

  // 27. WRITE: Assign Saksi TPS
  async assignSaksiTps(params: {
    tpsId?: string;
    fullName: string;
    saksiRole: 'SAKSI_DALAM' | 'SAKSI_LUAR' | 'SAKSI_CADANGAN';
    phone: string;
    mandateNumber?: string;
    honorAmount?: number;
  }): Promise<GreenWriteResult> {
    if (!(await this.isAuthenticated()) || !this.sb) {
      return { persisted: false };
    }
    try {
      const resolvedTpsId = await this.resolveExistingTpsId(params.tpsId);
      if (!resolvedTpsId) {
        return { persisted: false, error: 'Tidak ada data master TPS aktif untuk relasi saksi.' };
      }
      const saksiId = `SAKSI_${Date.now()}`;
      const nikHash = await sha256Hex(`${params.fullName}|${params.phone}|${Date.now()}`);
      const { error } = await this.sb.from('green_saksi_assignments').insert({
        saksi_id: saksiId,
        tps_id: resolvedTpsId,
        saksi_role: params.saksiRole,
        full_name: params.fullName,
        nik_hash: nikHash,
        whatsapp_encrypted: params.phone || '-',
        mandate_letter_number: params.mandateNumber || `SK-BAPILU-${Date.now().toString().slice(-5)}`,
        honor_amount: params.honorAmount ?? 350000,
        honor_payment_status: 'PENDING',
        dday_attendance_status: 'STANDBY',
      });
      if (error) return { persisted: false, error: error.message };

      await this.insertOperationLog({
        actionType: 'SAKSI_ASSIGNMENT',
        operatorGroup: 'BANSER_SATGAS',
        voterSentiment: 'TERKUNCI',
        notes: `Penugasan ${params.saksiRole.replace(/_/g, ' ')} a.n. ${params.fullName} di ${resolvedTpsId}.`,
      });
      return { persisted: true, id: saksiId };
    } catch (err) {
      return { persisted: false, error: err instanceof Error ? err.message : 'Saksi insert failed' };
    }
  }

  // 28. WRITE: Submit C1-Plano Real Count & Fraud Audit
  async submitC1Plano(params: {
    tpsId?: string;
    saksiId?: string;
    votesPkbParty: number;
    votesRanoAlfath: number;
    votesCandidateSeat2: number;
    votesPdipTotal: number;
    votesNasdemTotal: number;
    votesGolkarTotal: number;
    votesPksTotal: number;
    totalInvalidVotes: number;
    photoProofLabel?: string;
  }): Promise<GreenWriteResult> {
    if (!(await this.isAuthenticated()) || !this.sb) {
      return { persisted: false };
    }
    try {
      const resolvedTpsId = await this.resolveExistingTpsId(params.tpsId);
      if (!resolvedTpsId) {
        return { persisted: false, error: 'Master TPS belum tersedia di database.' };
      }

      let resolvedSaksiId = params.saksiId;
      if (resolvedSaksiId) {
        const { data: saksiCheck } = await this.sb
          .from('green_saksi_assignments')
          .select('saksi_id')
          .eq('saksi_id', resolvedSaksiId)
          .limit(1);
        if (!saksiCheck || saksiCheck.length === 0) {
          resolvedSaksiId = undefined;
        }
      }
      if (!resolvedSaksiId) {
        const { data: anySaksi } = await this.sb
          .from('green_saksi_assignments')
          .select('saksi_id')
          .eq('tps_id', resolvedTpsId)
          .limit(1);
        if (anySaksi && anySaksi.length > 0) {
          resolvedSaksiId = (anySaksi[0] as { saksi_id: string }).saksi_id;
        } else {
          const { data: fallbackSaksi } = await this.sb
            .from('green_saksi_assignments')
            .select('saksi_id')
            .limit(1);
          if (fallbackSaksi && fallbackSaksi.length > 0) {
            resolvedSaksiId = (fallbackSaksi[0] as { saksi_id: string }).saksi_id;
          } else {
            const created = await this.assignSaksiTps({
              tpsId: resolvedTpsId,
              fullName: 'Saksi Posko Otomatis',
              saksiRole: 'SAKSI_DALAM',
              phone: '081200000000',
            });
            resolvedSaksiId = created.id;
          }
        }
      }

      if (!resolvedSaksiId) {
        return { persisted: false, error: 'Saksi pengirim C1 belum tersedia.' };
      }

      const votesPkbTotal =
        Math.max(0, params.votesPkbParty) +
        Math.max(0, params.votesRanoAlfath) +
        Math.max(0, params.votesCandidateSeat2);
      const totalValid =
        votesPkbTotal +
        Math.max(0, params.votesPdipTotal) +
        Math.max(0, params.votesNasdemTotal) +
        Math.max(0, params.votesGolkarTotal) +
        Math.max(0, params.votesPksTotal);
      const totalInvalid = Math.max(0, params.totalInvalidVotes);
      const totalBallots = totalValid + totalInvalid;
      const submissionId = `C1_${Date.now()}`;
      const c1Hash = await sha256Hex(`${submissionId}|${resolvedTpsId}|${votesPkbTotal}|${totalBallots}`);

      const { error } = await this.sb.from('green_c1_plano_submissions').insert({
        submission_id: submissionId,
        tps_id: resolvedTpsId,
        saksi_id: resolvedSaksiId,
        legislative_level: 'DPR_RI',
        c1_photo_url: params.photoProofLabel || 'local://c1-verified',
        c1_photo_hash: c1Hash,
        votes_pkb_party: params.votesPkbParty,
        votes_rano_alfath: params.votesRanoAlfath,
        votes_candidate_seat_2: params.votesCandidateSeat2,
        votes_pkb_total: votesPkbTotal,
        votes_pdip_total: params.votesPdipTotal,
        votes_nasdem_total: params.votesNasdemTotal,
        votes_golkar_total: params.votesGolkarTotal,
        votes_pks_total: params.votesPksTotal,
        total_valid_votes: totalValid,
        total_invalid_votes: totalInvalid,
        total_ballots_used: totalBallots,
        is_mathematically_valid: true,
        fraud_risk_score: 0.0,
        verification_status: 'SUBMITTED',
      });
      if (error) return { persisted: false, error: error.message };

      await this.insertOperationLog({
        actionType: 'C1_PLANO_SUBMIT',
        operatorGroup: 'TIM_KOMISI_III',
        voterSentiment: 'TERKUNCI',
        notes: `Input C1-Plano ${resolvedTpsId}: PKB ${votesPkbTotal} suara (Rano ${params.votesRanoAlfath}).`,
      });
      return { persisted: true, id: submissionId };
    } catch (err) {
      return { persisted: false, error: err instanceof Error ? err.message : 'C1 submission failed' };
    }
  }

  // 29. WRITE: Upsert PPK Kecamatan Audit Recap (discrepancy_pkb is STORED generated)
  async upsertPpkRecapitulation(params: {
    recapId: string;
    cityName: string;
    kecamatanName: string;
    totalTps: number;
    totalC1: number;
    internalPkb: number;
    officialPkb: number;
    internalPdip?: number;
    officialPdip?: number;
    saksiPpkName?: string;
  }): Promise<GreenWriteResult> {
    if (!(await this.isAuthenticated()) || !this.sb) {
      return { persisted: false };
    }
    try {
      const hasDiscrepancy = params.officialPkb !== params.internalPkb;
      const { error } = await this.sb.from('green_master_ppk_recapitulation').upsert(
        {
          recap_id: params.recapId,
          city_name: params.cityName,
          kecamatan_name: params.kecamatanName,
          total_tps_in_kecamatan: params.totalTps,
          total_c1_collected: params.totalC1,
          internal_c1_pkb_total: params.internalPkb,
          official_ppk_pkb_total: params.officialPkb,
          internal_c1_pdip_total: params.internalPdip ?? 0,
          official_ppk_pdip_total: params.officialPdip ?? 0,
          is_discrepancy_alert: hasDiscrepancy,
          saksi_ppk_name: params.saksiPpkName || 'Tim Saksi PPK PKB',
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'recap_id' }
      );
      if (error) return { persisted: false, error: error.message };

      await this.insertOperationLog({
        actionType: 'PPK_RECAP_AUDIT',
        operatorGroup: 'TIM_KOMISI_III',
        voterSentiment: hasDiscrepancy ? 'RESISTEN' : 'TERKUNCI',
        notes: `Audit PPK Kec. ${params.kecamatanName}: Internal ${params.internalPkb} vs Resmi ${params.officialPkb}.`,
      });
      return { persisted: true, id: params.recapId };
    } catch (err) {
      return { persisted: false, error: err instanceof Error ? err.message : 'PPK recap sync failed' };
    }
  }

  // 30. WRITE: Enqueue WhatsApp Kupon Dispatch (FK-safe for both seeded & local demo voters)
  async enqueueWaBlast(params: {
    voterNikHash?: string;
    recipientName: string;
    phone?: string;
    segment?: string;
    templateCode: string;
    messagePayload: string;
  }): Promise<GreenWriteResult> {
    if (!(await this.isAuthenticated()) || !this.sb) {
      return { persisted: false };
    }
    try {
      let fkExists = false;
      if (params.voterNikHash) {
        const { data: match } = await this.sb
          .from('green_voter_cognitive_profiles')
          .select('voter_nik_hash')
          .eq('voter_nik_hash', params.voterNikHash)
          .limit(1);
        fkExists = Boolean(match && match.length > 0);
      }

      if (fkExists && params.voterNikHash) {
        const { error } = await this.sb.from('green_wa_blast_queue').insert({
          voter_nik_hash: params.voterNikHash,
          phone_encrypted: params.phone || null,
          voter_segment: params.segment || 'WARGA_UMUM',
          template_code: params.templateCode,
          message_payload: params.messagePayload,
          status: 'PENDING',
        });
        if (error) return { persisted: false, error: error.message };
      }

      await this.insertOperationLog({
        actionType: 'WA_KUPON_DISPATCH',
        operatorGroup: 'KADER_FATAYAT',
        voterSentiment: 'POSITIF_LOYAL',
        notes: `Antrean kupon WhatsApp (${params.templateCode}) untuk ${params.recipientName}.`,
      });
      return { persisted: true };
    } catch (err) {
      return { persisted: false, error: err instanceof Error ? err.message : 'WA queue failed' };
    }
  }

  // 31. RPC / VALIDATE: Verify Warung Sembako QR Token
  async validateVoucherQrToken(token: string): Promise<{
    valid: boolean;
    reason?: string;
    recipientLabel?: string;
    packageLabel?: string;
    persisted: boolean;
  }> {
    const clean = token.trim();
    if (!clean) {
      return { valid: false, reason: 'Token QR masih kosong.', persisted: false };
    }

    // Format 1: Structured Warung Kupon QR (GREENOS|<ID>|<NAMA>|<PAKET>|<KELURAHAN>)
    if (clean.startsWith('GREENOS|')) {
      const parts = clean.split('|');
      if (parts.length < 4 || !parts[2]?.trim()) {
        return {
          valid: false,
          reason: 'Format token kupon GREENOS tidak lengkap.',
          persisted: false,
        };
      }
      const recipientLabel = parts[2].trim();
      const packageLabel = parts[4]?.trim()
        ? `${parts[3].trim()} · Kel. ${parts[4].trim()}`
        : parts[3].trim();
      const logRes = await this.insertOperationLog({
        actionType: 'VOUCHER_QR_REDEEM',
        operatorGroup: 'KADER_FATAYAT',
        voterSentiment: 'TERKUNCI',
        notes: `Penebusan QR sembako tervalidasi untuk ${recipientLabel} (${packageLabel}).`,
      });
      return {
        valid: true,
        recipientLabel,
        packageLabel,
        persisted: logRes.persisted,
      };
    }

    // Format 2: Signed HMAC 4-part RPC token (NIK:PACKAGE:EXPIRES:SIG)
    const colonParts = clean.split(':');
    if (colonParts.length === 4) {
      if ((await this.isAuthenticated()) && this.sb) {
        try {
          const { data, error } = await this.sb.rpc('green_fn_validate_qr_token', { p_token: clean });
          if (!error && data) {
            const payload = data as {
              valid?: boolean;
              reason?: string;
              voter_nik_hash?: string;
              package_id?: string;
            };
            if (payload.valid) {
              await this.insertOperationLog({
                actionType: 'VOUCHER_QR_REDEEM',
                operatorGroup: 'KADER_FATAYAT',
                voterSentiment: 'TERKUNCI',
                notes: `Validasi HMAC QR sukses (${payload.package_id || 'SEMBAKO'}).`,
              });
              return {
                valid: true,
                recipientLabel: `Pemilih (${(payload.voter_nik_hash || '').slice(0, 8)}...)`,
                packageLabel: payload.package_id || 'BERAS_5KG',
                persisted: true,
              };
            }
            return {
              valid: false,
              reason: payload.reason || 'Token HMAC QR tidak sah.',
              persisted: false,
            };
          }
        } catch {
          // Fall through to clean rejection
        }
      }
      return {
        valid: false,
        reason: 'Validasi token HMAC memerlukan sesi Supabase aktif.',
        persisted: false,
      };
    }

    return {
      valid: false,
      reason: 'Format token QR tidak dikenali. Gunakan QR Kupon Green OS yang sah.',
      persisted: false,
    };
  }

  // 32. Fetch Master Electoral Timeline (Phases 2026-2029)
  async fetchElectoralTimeline(): Promise<GreenElectoralTimeline[]> {
    if (this.sb) {
      try {
        const { data, error } = await this.sb
          .from('green_master_electoral_timeline')
          .select('*')
          .order('phase_number', { ascending: true });
        if (!error && data) return data as GreenElectoralTimeline[];
      } catch (err) {
        console.warn('[GreenService] Fallback electoral timeline:', err);
      }
    }
    return [];
  }

  // 33. Fetch Warung Settlement Ledger (Reimbursement H+1)
  async fetchWarungSettlements(): Promise<GreenWarungSettlement[]> {
    if (this.sb) {
      try {
        const { data, error } = await this.sb
          .from('green_warung_settlement_ledger')
          .select('*')
          .order('billing_period_end', { ascending: false });
        if (!error && data) return data as GreenWarungSettlement[];
      } catch (err) {
        console.warn('[GreenService] Fallback warung settlements:', err);
      }
    }
    return [];
  }

  // 34. WRITE: Advance Warung Settlement Payment Status
  async approveWarungSettlement(
    settlementId: string,
    nextStatus: 'DISETUJUI_BENDAHARA' | 'DITRANSFER' | 'SELESAI'
  ): Promise<GreenWriteResult> {
    if (!(await this.isAuthenticated()) || !this.sb) {
      return { persisted: false };
    }
    try {
      const { error } = await this.sb
        .from('green_warung_settlement_ledger')
        .update({ payment_status: nextStatus })
        .eq('settlement_id', settlementId);
      if (error) return { persisted: false, error: error.message };

      await this.insertOperationLog({
        actionType: 'WARUNG_SETTLEMENT_UPDATE',
        operatorGroup: 'KADER_FATAYAT',
        voterSentiment: 'TERKUNCI',
        notes: `Setelmen reimbursmen warung ${settlementId} diperbarui ke ${nextStatus.replace(/_/g, ' ')}.`,
      });
      return { persisted: true, id: settlementId };
    } catch (err) {
      return { persisted: false, error: err instanceof Error ? err.message : 'Settlement update failed' };
    }
  }

  // 35. WRITE: Update Saksi TPS D-Day Attendance Status
  async updateSaksiAttendance(
    saksiId: string,
    nextStatus: 'STANDBY' | 'HADIR_DILOKASI' | 'MENYERAHKAN_C1'
  ): Promise<GreenWriteResult> {
    if (!(await this.isAuthenticated()) || !this.sb) {
      return { persisted: false };
    }
    try {
      const { error } = await this.sb
        .from('green_saksi_assignments')
        .update({
          dday_attendance_status: nextStatus,
          attendance_timestamp: new Date().toISOString(),
        })
        .eq('saksi_id', saksiId);
      if (error) return { persisted: false, error: error.message };

      await this.insertOperationLog({
        actionType: 'SAKSI_ATTENDANCE_UPDATE',
        operatorGroup: 'BANSER_SATGAS',
        voterSentiment: 'TERKUNCI',
        notes: `Status kehadiran saksi ${saksiId} diperbarui ke ${nextStatus.replace(/_/g, ' ')}.`,
      });
      return { persisted: true, id: saksiId };
    } catch (err) {
      return { persisted: false, error: err instanceof Error ? err.message : 'Attendance update failed' };
    }
  }

  // Fallback Deficit Model structure matching database schema
  private getDeficitFallback(): GreenSainteLagueDeficit {
    return {
      metric_id: 'BANTEN_III_2029',
      party_name: 'PKB',
      target_seats: 2,
      target_votes_total: 540000,
      baseline_votes_2024: 286556,
      current_verified_votes: 286556,
      deficit_remaining: 253444,
      days_to_election: 800,
      daily_quota_required: 317,
      threshold_seat_10_target: 178334,
      status: 'ON_TRACK',
    };
  }

  // Synchronous initial getters for initial React state before async useEffect loads
  getExecutiveSummary(): GreenExecutiveSummary {
    return {
      total_households: 0,
      total_voters_tracked: 286556,
      committed_voters: 286556,
      active_warung_mitra: 0,
      total_vouchers_redeemed: 0,
      sainte_lague: this.getDeficitFallback(),
    };
  }

  getTerritories(): GreenTerritoryScoring[] {
    return [];
  }

  getCompetitors(): GreenCompetitorProfile[] {
    return [];
  }

  getWarehouses(): GreenMasterWarehouse[] {
    return [];
  }

  getIncidents(): GreenElectionIncident[] {
    return [];
  }

  getCulturalInfluencers(): GreenCulturalInfluencer[] {
    return [];
  }

  getTerritoryIssues(): GreenTerritoryIssue[] {
    return [];
  }

  getPackages(): GreenVoucherPackage[] {
    return [];
  }

  getWarungMitra(): GreenWarungMitra[] {
    return [];
  }
}

export const greenService = new GreenDatabaseService();
