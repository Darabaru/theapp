/**
 * GREEN OS: TypeScript Domain Types & Interfaces
 * Compatible with Supabase PostgreSQL 15+ Schema
 */

export type LegislativeLevel = 'DPR_RI' | 'DPRD_PROV' | 'DPRD_KOTA' | 'DPRD_KAB';

export type ZoneCategory = 'HIJAU_SERANG' | 'KUNING_INFILTRASI' | 'MERAH_ABAIKAN';

export type ThreatLevel = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';

export type SainteLagueStatus = 'ON_TRACK' | 'DEFICIT_WARNING' | 'CRITICAL_BEHIND' | 'TARGET_ACHIEVED';

export type EconomicTier = 'PRA_SEJAHTERA' | 'MENENGAH_BAWAH' | 'MENENGAH' | 'SEJAHTERA';

export type VoterSegment = 'EMAK_EMAK_POSYANDU' | 'GEN_Z_PEMULA' | 'KULTURAL_NU' | 'WARGA_UMUM' | 'TOKOH_MASYARAKAT';

export type ReciprocityStatus = 'BELUM_MENERIMA' | 'TEBUS_SEMBAKO_SELESAI' | 'ADVOKASI_HUKUM_SELESAI' | 'PENERIMA_BEASISWA';

export type PipelineStatus = 'UNCONTACTED' | 'EXPOSED' | 'BENEFICIARY' | 'COMMITTED' | 'LOCKED_TPS';

export type OperatorGroup = 'KADER_FATAYAT' | 'KNPI_VOLUNTEER' | 'BANSER_SATGAS' | 'SYSTEM_CRON' | 'TIM_KOMISI_III';

export type VoterSentiment = 'POSITIF_LOYAL' | 'NETRAL' | 'RESISTEN' | 'TERKUNCI';

// 1. Master Wilayah & Territory Scoring
export interface GreenTerritoryScoring {
  kelurahan_id: string;
  city_name: string;
  kecamatan_name: string;
  kelurahan_name: string;
  total_dpt: number;
  total_tps: number;
  turnout_historical: number;
  swing_voter_ratio: number;
  nu_affinity_score: number;
  rival_fortress_score: number;
  opportunity_score: number;
  zone_category: ZoneCategory;
  target_vote_quota: number;
  updated_at?: string;
}

// 2. Master Profil Kompetitor DPR RI Banten III
export interface GreenCompetitorProfile {
  competitor_id: string;
  name: string;
  party_name: string;
  legislative_level: LegislativeLevel;
  electoral_district: string;
  historical_votes_2024: number;
  party_votes_2024: number;
  seat_divisor_sainte_lague: number;
  effective_sainte_lague_votes: number;
  seat_rank_2024: number;
  vulnerability_score: number;
  primary_stronghold: string;
  weakness_notes: string;
  counter_doctrine: string;
  is_target_seat: boolean;
  created_at?: string;
}

// 3. Master Program Kompetitor
export interface GreenCompetitorProgram {
  program_id: string;
  competitor_id: string;
  program_name: string;
  program_category: string;
  target_kelurahan_id?: string;
  estimated_budget: number;
  threat_level: ThreatLevel;
  green_counter_strategy: string;
  detected_date: string;
}

// 4. Master Sainte-Laguë Quota Tracker
export interface GreenSainteLagueDeficit {
  metric_id: string;
  party_name: string;
  target_seats: number;
  target_votes_total: number;
  baseline_votes_2024: number;
  current_verified_votes: number;
  deficit_remaining: number;
  days_to_election: number;
  daily_quota_required: number;
  threshold_seat_10_target: number;
  status: SainteLagueStatus;
  updated_at?: string;
}

// 5. Master Warung Mitra UMKM
export interface GreenWarungMitra {
  warung_id: string;
  kelurahan_id: string;
  warung_name: string;
  owner_name: string;
  whatsapp_encrypted?: string;
  address_detail: string;
  rt: string;
  rw: string;
  geo_latitude?: number;
  geo_longitude?: number;
  monthly_quota: number;
  distributed_vouchers_count: number;
  cash_reimbursement_balance: number;
  is_active: boolean;
  joined_date: string;
  created_at?: string;
}

// 6. Master Voucher Packages
export interface GreenVoucherPackage {
  package_id: string;
  package_name: string;
  retail_value: number;
  subsidy_amount: number;
  warga_copay: number;
  items_description: string;
  campaign_label: string;
  is_active: boolean;
}

// 7. Master Split-Ticket Tandem
export interface GreenSplitTicketTandem {
  tandem_id: string;
  dpr_ri_candidate: string;
  local_partner_name: string;
  local_party?: string;
  local_legislative_level: LegislativeLevel;
  district_electoral_area: string;
  neutral_banner_name: string;
  target_combined_votes: number;
  verified_pledged_votes: number;
  is_active: boolean;
  created_at?: string;
}

// 8. Klaster Keluarga (Household)
export interface GreenHousehold {
  kk_hash: string;
  head_of_family_name?: string;
  kelurahan_id: string;
  rt: string;
  rw: string;
  estimated_voters: number;
  economic_tier: EconomicTier;
  posyandu_unit?: string;
  assigned_warung_id?: string;
  created_at?: string;
}

// 9. Profil Kognitif Pemilih (EPA-360)
export interface GreenVoterCognitiveProfile {
  voter_nik_hash: string;
  kk_hash: string;
  full_name: string;
  whatsapp_encrypted?: string;
  gender?: 'L' | 'P';
  age?: number;
  voter_segment: VoterSegment;
  last_exposure_date: string;
  days_since_exposure: number;
  reciprocity_status: ReciprocityStatus;
  moral_affinity_anchor: string;
  calculated_p_vote: number;
  pipeline_status: PipelineStatus;
  assigned_tps_number?: string;
  created_at?: string;
  updated_at?: string;
}

// 10. Transaksi Voucher Sembako
export interface GreenVoucherTransaction {
  transaction_id: string;
  voter_nik_hash: string;
  kk_hash: string;
  warung_id: string;
  package_id: string;
  tandem_id?: string;
  subsidy_amount: number;
  warga_copay: number;
  redeemed_at: string;
  verificator_id?: string;
  proof_photo_url?: string;
  is_valid: boolean;
}

// 11. Log Operasional & Tracking The 14-Day Loop
export interface GreenOperationLog {
  log_id: number;
  voter_nik_hash?: string;
  action_type: string;
  operator_group: OperatorGroup;
  voter_sentiment: VoterSentiment;
  notes?: string;
  created_at: string;
}

// Executive War Room Stats Payload
export interface GreenExecutiveSummary {
  total_households: number;
  total_voters_tracked: number;
  committed_voters: number;
  active_warung_mitra: number;
  total_vouchers_redeemed: number;
  sainte_lague: GreenSainteLagueDeficit;
  current_phase?: GreenElectoralTimeline;
  total_tps_count?: number;
  total_saksi_assigned?: number;
}

// 12. Master Electoral Timeline (Time Dimension)
export interface GreenElectoralTimeline {
  phase_id: string;
  phase_number: number;
  phase_name: string;
  phase_code: string;
  start_date: string;
  end_date: string;
  target_cumulative_nik: number;
  target_active_warung: number;
  target_saksi_recruited: number;
  operational_doctrine: string;
  is_current_phase: boolean;
}

// 13. Master Role & Permissions (RBAC Dimension)
export interface GreenMasterRole {
  role_code: string;
  role_name: string;
  tier_level: number;
  can_view_unmasked_nik: boolean;
  can_export_data: boolean;
  can_edit_algorithms: boolean;
  can_disburse_budget: boolean;
  can_verify_c1: boolean;
  description: string;
}

// 14. Master TPS (Dapil Banten III Defense)
export interface GreenMasterTps {
  tps_id: string;
  kelurahan_id: string;
  tps_number: string;
  total_dpt: number;
  address_location: string;
  rt?: string;
  rw?: string;
  pkb_target_votes: number;
  is_vulnerable_tps: boolean;
}

// 15. Saksi Assignment per TPS
export interface GreenSaksiAssignment {
  saksi_id: string;
  tps_id: string;
  saksi_role: 'SAKSI_DALAM' | 'SAKSI_LUAR' | 'SAKSI_CADANGAN';
  full_name: string;
  whatsapp_encrypted: string;
  mandate_letter_number?: string;
  honor_amount: number;
  honor_payment_status: 'PENDING' | 'DP_DIBAYAR' | 'LUNAS_POST_C1';
  dday_attendance_status: 'ABSEN' | 'STANDBY' | 'HADIR_DILOKASI' | 'MENYERAHKAN_C1';
}

// 16. C1-Plano Submission & Fraud Detection
export interface GreenC1PlanoSubmission {
  submission_id: string;
  tps_id: string;
  saksi_id: string;
  c1_photo_url: string;
  c1_photo_hash: string;
  votes_pkb_party: number;
  votes_rano_alfath: number;
  votes_candidate_seat_2: number;
  votes_pkb_total: number;
  votes_pdip_total: number;
  votes_nasdem_total: number;
  total_valid_votes: number;
  total_invalid_votes: number;
  is_mathematically_valid: boolean;
  fraud_risk_score: number;
  verification_status: 'SUBMITTED' | 'VERIFIED_LEGAL' | 'DISPUTED_PPK' | 'REJECTED';
}

// 17. Supply Chain: Master Warehouse (Forecasting #1)
export interface GreenMasterWarehouse {
  warehouse_id: string;
  warehouse_name: string;
  city_name: string;
  address_detail: string;
  manager_name: string;
  capacity_tonnage: number;
  current_occupancy_tonnage: number;
  is_active: boolean;
}

// 18. Supply Chain: Warung Settlement Ledger (Forecasting #1)
export interface GreenWarungSettlement {
  settlement_id: string;
  warung_id: string;
  billing_period_start: string;
  billing_period_end: string;
  total_vouchers_claimed: number;
  subsidy_per_voucher: number;
  total_reimbursement_amount: number;
  payment_status: 'DRAFT_REVIEW' | 'DISETUJUI_BENDAHARA' | 'DITRANSFER' | 'SELESAI';
  bank_name?: string;
  bank_account_number?: string;
}

// 19. Gakkumdu & Legal Advocates (Forecasting #2)
export interface GreenMasterLegalAdvocate {
  advocate_id: string;
  full_name: string;
  bar_association: string;
  assigned_territory: string;
  specialization: 'PIDANA_PEMILU_GAKKUMDU' | 'SENGKETA_HASIL_MK' | 'ADVOKASI_WARGA_GRATIS' | 'PIDANA_UMUM';
  is_standby_gakkumdu: boolean;
}

// 20. Election Incidents & Fraud Reports (Forecasting #2)
export interface GreenElectionIncident {
  incident_id: string;
  incident_type: string;
  suspect_party?: string;
  suspect_candidate_name?: string;
  kelurahan_id?: string;
  tps_id?: string;
  incident_timestamp: string;
  description: string;
  threat_severity: 'RENDAH' | 'SEDANG' | 'TINGGI' | 'DARURAT_NASIONAL';
  bawaslu_report_status: 'TERCATAT_INTERNAL' | 'DILAPORKAN_PANWASLU' | 'REGISTER_BAWASLU' | 'PROSES_GAKKUMDU' | 'SELESAI';
  handling_advocate_id?: string;
}

// 21. Cultural Influencer & Kyai Network (10x Factor #3)
export interface GreenCulturalInfluencer {
  influencer_id: string;
  full_name: string;
  title_honorific?: string;
  influencer_type: string;
  kelurahan_id: string;
  institution_name?: string;
  estimated_followers_reach: number;
  loyalty_level: 'LOYAL_PKB_100' | 'SIMPATIK_RANO_ALFATH' | 'SWING_BUDAYA' | 'RESISTEN';
}

// 22. Hyper-Local Issues Matrix (10x Factor #4)
export interface GreenTerritoryIssue {
  issue_id: string;
  issue_category: string;
  issue_title: string;
  core_problem_description: string;
  rano_alfath_solution_narrative: string;
  recommended_action: string;
}

// 23. Canvassing Persona Playbook (10x Factor #6)
export interface GreenCanvassingScript {
  script_id: string;
  target_segment: string;
  opening_hook: string;
  key_selling_points: string;
  counter_objection_argument: string;
  closing_call_to_action: string;
  conversion_success_rate: number;
}

// 24. Pleno PPK Recapitulation vs C1 Audit (10x Factor #10)
export interface GreenPpkRecapitulation {
  recap_id: string;
  city_name: string;
  kecamatan_name: string;
  total_tps_in_kecamatan: number;
  total_c1_collected: number;
  internal_c1_pkb_total: number;
  official_ppk_pkb_total: number;
  discrepancy_pkb: number;
  is_discrepancy_alert: boolean;
}


