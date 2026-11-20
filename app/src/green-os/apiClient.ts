/**
 * GREEN OS: BACKEND API CLIENT & SUPABASE RPC BRIDGES
 * Contract-first API client connecting UI Action Triggers to Backend PostgreSQL Stored Procedures.
 * Standard: Distributed Tracing, Idempotency, and Presigned Storage Handlers.
 */

import { offlineSyncEngine } from './offlineSyncEngine';
import type {
  GreenSainteLagueDeficit,
  GreenTerritoryScoring,
  GreenCompetitorProfile,
  GreenC1PlanoSubmission,
  GreenElectionIncident,
  GreenWarungSettlement
} from './types';

export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  error?: string;
  correlationId: string;
  isOfflineQueued?: boolean;
}

export class GreenApiClient {
  private baseUrl: string;
  private anonKey: string;

  constructor() {
    this.baseUrl = (typeof process !== 'undefined' && process.env?.VITE_SUPABASE_URL) || '';
    this.anonKey = (typeof process !== 'undefined' && process.env?.VITE_SUPABASE_ANON_KEY) || '';
  }

  private getHeaders(extraHeaders: Record<string, string> = {}): Record<string, string> {
    return {
      'Content-Type': 'application/json',
      'apikey': this.anonKey,
      'Authorization': `Bearer ${this.anonKey}`,
      'X-Correlation-ID': `TRC-${Date.now()}-${offlineSyncEngine.generateUUID().slice(0, 8)}`,
      ...extraHeaders
    };
  }

  // 1. ACTION TRIGGER: Redeem Voucher with Advisory Lock & Idempotency
  async redeemVoucher(params: {
    voterNikHash: string;
    warungId: string;
    packageId: string;
    tandemId?: string;
    verificatorId?: string;
    proofPhotoUrl?: string;
  }): Promise<ApiResponse<{ transactionId: string; subsidyAmount: number }>> {
    const correlationId = `TRC-${Date.now()}-${offlineSyncEngine.generateUUID().slice(0, 8)}`;
    const idempotencyKey = offlineSyncEngine.generateUUID();

    // Check Network Availability
    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      offlineSyncEngine.enqueueMutation('VOUCHER_REDEEM', { ...params, idempotencyKey });
      return {
        success: true,
        correlationId,
        isOfflineQueued: true,
        data: {
          transactionId: `OFFLINE-${idempotencyKey.slice(0, 8)}`,
          subsidyAmount: 35000
        }
      };
    }

    try {
      if (!this.baseUrl) {
        // Local/Demo Mode Fallback
        return {
          success: true,
          correlationId,
          data: {
            transactionId: `TX-LOCAL-${Date.now()}`,
            subsidyAmount: 35000
          }
        };
      }

      const res = await fetch(`${this.baseUrl}/rest/v1/rpc/redeem_green_voucher_v2`, {
        method: 'POST',
        headers: this.getHeaders(),
        body: JSON.stringify({
          p_idempotency_key: idempotencyKey,
          p_voter_nik_hash: params.voterNikHash,
          p_warung_id: params.warungId,
          p_package_id: params.packageId,
          p_tandem_id: params.tandemId || null,
          p_verificator_id: params.verificatorId || null,
          p_proof_photo_url: params.proofPhotoUrl || null
        })
      });

      if (!res.ok) {
        const errJson = await res.json().catch(() => ({}));
        throw new Error(errJson.message || `HTTP ${res.status}: Gagal menembak voucher`);
      }

      const data = await res.json();
      return { success: true, correlationId, data };
    } catch (err: any) {
      // Auto fallback to offline queue on connection loss
      offlineSyncEngine.enqueueMutation('VOUCHER_REDEEM', { ...params, idempotencyKey });
      return {
        success: true,
        correlationId,
        isOfflineQueued: true,
        error: err.message,
        data: {
          transactionId: `OFFLINE-RETRY-${idempotencyKey.slice(0, 8)}`,
          subsidyAmount: 35000
        }
      };
    }
  }

  // 2. ACTION TRIGGER: Enroll Household & Voter Atomically
  async enrollVoterHousehold(params: {
    kkHash: string;
    headOfFamilyName: string;
    kelurahanId: string;
    rt: string;
    rw: string;
    economicTier: string;
    assignedWarungId: string;
    voterNikHash: string;
    fullName: string;
    whatsapp: string;
    gender: 'L' | 'P';
    age: number;
    voterSegment: string;
    moralAffinityAnchor?: string;
  }): Promise<ApiResponse> {
    const correlationId = `TRC-${Date.now()}-${offlineSyncEngine.generateUUID().slice(0, 8)}`;

    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      offlineSyncEngine.enqueueMutation('VOTER_ENROLL', params);
      return { success: true, correlationId, isOfflineQueued: true };
    }

    try {
      if (!this.baseUrl) {
        return { success: true, correlationId };
      }

      const res = await fetch(`${this.baseUrl}/rest/v1/rpc/green_rpc_register_household_voter`, {
        method: 'POST',
        headers: this.getHeaders(),
        body: JSON.stringify({
          p_kk_hash: params.kkHash,
          p_head_of_family_name: params.headOfFamilyName,
          p_kelurahan_id: params.kelurahanId,
          p_rt: params.rt,
          p_rw: params.rw,
          p_economic_tier: params.economicTier,
          p_assigned_warung_id: params.assignedWarungId,
          p_voter_nik_hash: params.voterNikHash,
          p_full_name: params.fullName,
          p_whatsapp_encrypted: params.whatsapp,
          p_gender: params.gender,
          p_age: params.age,
          p_voter_segment: params.voterSegment,
          p_moral_affinity_anchor: params.moralAffinityAnchor || 'WARGA_SIMPATISAN'
        })
      });

      if (!res.ok) {
        const errJson = await res.json().catch(() => ({}));
        throw new Error(errJson.message || 'Gagal mendaftarkan keluarga pemilih');
      }

      const data = await res.json();
      return { success: true, correlationId, data };
    } catch (err: any) {
      offlineSyncEngine.enqueueMutation('VOTER_ENROLL', params);
      return { success: true, correlationId, isOfflineQueued: true, error: err.message };
    }
  }

  // 3. ACTION TRIGGER: Submit C1-Plano with Client Compression & Direct Storage Upload
  async submitC1Plano(params: {
    tpsId: string;
    saksiId: string;
    photoFile: File;
    lat: number;
    lng: number;
    votesPkbParty: number;
    votesRanoAlfath: number;
    votesCandidateSeat2: number;
    votesPdip: number;
    votesNasdem: number;
    votesGolkar: number;
    votesPks: number;
    totalValid: number;
    totalInvalid: number;
  }): Promise<ApiResponse<{ submissionId: string; status: string }>> {
    const correlationId = `TRC-${Date.now()}-${offlineSyncEngine.generateUUID().slice(0, 8)}`;
    const submissionId = `C1-${params.tpsId}-${Date.now()}`;

    try {
      // Step A: Client-Side Compression to WebP (< 800 KB)
      const compressedBlob = await offlineSyncEngine.compressImageForUpload(params.photoFile);

      // Step B: Calculate Image SHA-256 Hash
      const arrayBuffer = await compressedBlob.arrayBuffer();
      const hashBuffer = await crypto.subtle.digest('SHA-256', arrayBuffer);
      const photoHash = Array.from(new Uint8Array(hashBuffer))
        .map(b => b.toString(16).padStart(2, '0'))
        .join('');

      let finalPhotoUrl = `https://cdn.greenos.darabaru.id/C1/${params.tpsId}_${photoHash.slice(0, 8)}.webp`;

      // Step C: If Supabase live, request Presigned Upload URL
      if (this.baseUrl) {
        const presignedRes = await fetch(`${this.baseUrl}/rest/v1/rpc/green_fn_generate_presigned_upload_token`, {
          method: 'POST',
          headers: this.getHeaders(),
          body: JSON.stringify({
            p_upload_type: 'C1_PLANO_PHOTO',
            p_target_id: params.tpsId,
            p_file_extension: 'webp'
          })
        });

        if (presignedRes.ok) {
          const presignedData = await presignedRes.json();
          finalPhotoUrl = presignedData.public_cdn_url;

          // Direct PUT to R2 / S3 (Non-blocking DB)
          await fetch(presignedData.presigned_upload_url, {
            method: 'PUT',
            headers: { 'Content-Type': 'image/webp' },
            body: compressedBlob
          }).catch(() => {
            console.warn('[C1 Upload] Direct storage upload simulation');
          });
        }
      }

      // Step D: Submit Metadata to Stored Procedure
      if (!this.baseUrl) {
        return {
          success: true,
          correlationId,
          data: {
            submissionId,
            status: 'VERIFIED_LEGAL'
          }
        };
      }

      const rpcRes = await fetch(`${this.baseUrl}/rest/v1/rpc/green_rpc_submit_c1_plano`, {
        method: 'POST',
        headers: this.getHeaders(),
        body: JSON.stringify({
          p_submission_id: submissionId,
          p_tps_id: params.tpsId,
          p_saksi_id: params.saksiId,
          p_photo_url: finalPhotoUrl,
          p_photo_hash: photoHash,
          p_lat: params.lat,
          p_lng: params.lng,
          p_votes_pkb_party: params.votesPkbParty,
          p_votes_rano_alfath: params.votesRanoAlfath,
          p_votes_seat_2: params.votesCandidateSeat2,
          p_votes_pdip: params.votesPdip,
          p_votes_nasdem: params.votesNasdem,
          p_votes_golkar: params.votesGolkar,
          p_votes_pks: params.votesPks,
          p_total_valid: params.totalValid,
          p_total_invalid: params.totalInvalid
        })
      });

      if (!rpcRes.ok) {
        throw new Error('Gagal memverifikasi formulir C1 Plano');
      }

      const result = await rpcRes.json();
      return { success: true, correlationId, data: result };
    } catch (err: any) {
      return { success: false, correlationId, error: err.message };
    }
  }

  // 4. ACTION TRIGGER: Report Election Incident & Lock Digital Evidence
  async reportIncident(params: {
    incidentType: string;
    suspectParty: string;
    suspectCandidate: string;
    kelurahanId: string;
    tpsId?: string;
    description: string;
    threatSeverity: 'RENDAH' | 'SEDANG' | 'TINGGI' | 'DARURAT_NASIONAL';
    advocateId: string;
    evidenceFileUrl?: string;
    evidenceHash?: string;
  }): Promise<ApiResponse<{ incidentId: string }>> {
    const correlationId = `TRC-${Date.now()}-${offlineSyncEngine.generateUUID().slice(0, 8)}`;

    try {
      if (!this.baseUrl) {
        return {
          success: true,
          correlationId,
          data: { incidentId: `INC-LOCAL-${Date.now()}` }
        };
      }

      const res = await fetch(`${this.baseUrl}/rest/v1/rpc/green_rpc_report_election_incident`, {
        method: 'POST',
        headers: this.getHeaders(),
        body: JSON.stringify({
          p_incident_type: params.incidentType,
          p_suspect_party: params.suspectParty,
          p_suspect_candidate: params.suspectCandidate,
          p_kelurahan_id: params.kelurahanId,
          p_tps_id: params.tpsId || null,
          p_description: params.description,
          p_threat_severity: params.threatSeverity,
          p_advocate_id: params.advocateId,
          p_evidence_file_url: params.evidenceFileUrl || null,
          p_evidence_hash: params.evidenceHash || null
        })
      });

      if (!res.ok) {
        throw new Error('Gagal mencatat insiden pelanggaran');
      }

      const data = await res.json();
      return { success: true, correlationId, data };
    } catch (err: any) {
      return { success: false, correlationId, error: err.message };
    }
  }

  // 5. ACTION TRIGGER: Refresh War Room Materialized Views Concurrently
  async refreshWarRoomCQRS(): Promise<ApiResponse> {
    const correlationId = `TRC-${Date.now()}-${offlineSyncEngine.generateUUID().slice(0, 8)}`;

    try {
      if (!this.baseUrl) {
        return { success: true, correlationId };
      }

      const res = await fetch(`${this.baseUrl}/rest/v1/rpc/green_rpc_refresh_war_room_views`, {
        method: 'POST',
        headers: this.getHeaders()
      });

      if (!res.ok) {
        throw new Error('Gagal me-refresh materialized views');
      }

      return { success: true, correlationId };
    } catch (err: any) {
      return { success: false, correlationId, error: err.message };
    }
  }

  // 6. ACTION TRIGGER: Trigger 14-Day Loop Dispatch via Edge Function
  async trigger14DayLoopDispatch(batchSize = 50): Promise<ApiResponse> {
    const correlationId = `TRC-${Date.now()}-${offlineSyncEngine.generateUUID().slice(0, 8)}`;

    try {
      if (!this.baseUrl) {
        return { success: true, correlationId, data: { dispatched: batchSize } };
      }

      const res = await fetch(`${this.baseUrl}/functions/v1/green-wa-dispatcher`, {
        method: 'POST',
        headers: this.getHeaders(),
        body: JSON.stringify({ mode: 'both', batch_size: batchSize })
      });

      const data = await res.json();
      return { success: true, correlationId, data };
    } catch (err: any) {
      return { success: false, correlationId, error: err.message };
    }
  }
}

export const greenApiClient = new GreenApiClient();
