/**
 * GREEN OS: REACT HOOK UNTUK TRIGGER AKSI UI KE BACKEND
 * Siap pasang langsung pada event `onClick`, `onSubmit`, atau trigger tombol di UI.
 * Tanpa markup visual UI tambahan - murni state machine aksi backend.
 */

import { useState, useCallback } from 'react';
import { greenApiClient, type ApiResponse } from './apiClient';
import { offlineSyncEngine, type QueuedMutation } from './offlineSyncEngine';

export interface ActionState {
  loading: boolean;
  error: string | null;
  successMessage: string | null;
  lastResponse: ApiResponse | null;
}

export function useGreenActions() {
  const [state, setState] = useState<ActionState>({
    loading: false,
    error: null,
    successMessage: null,
    lastResponse: null
  });

  const [offlineQueueCount, setOfflineQueueCount] = useState<number>(() => {
    return offlineSyncEngine.getQueue().length;
  });

  const resetState = useCallback(() => {
    setState({
      loading: false,
      error: null,
      successMessage: null,
      lastResponse: null
    });
  }, []);

  // ============================================================================
  // 1. TRIGGER BUTTON: TEBUS KUPON DI WARUNG MITRA (DENGAN ADVISORY LOCK & IDEMPOTENCY)
  // Contoh Penggunaan di Tombol:
  // <button onClick={() => triggerRedeemVoucher({ voterNikHash, warungId, packageId })} disabled={loading}>
  // ============================================================================
  const triggerRedeemVoucher = useCallback(async (params: {
    voterNikHash: string;
    warungId: string;
    packageId: string;
    tandemId?: string;
    verificatorId?: string;
    proofPhotoUrl?: string;
  }) => {
    setState(s => ({ ...s, loading: true, error: null, successMessage: null }));
    try {
      const res = await greenApiClient.redeemVoucher(params);
      if (res.isOfflineQueued) {
        setState({
          loading: false,
          error: null,
          successMessage: 'Kupon tersimpan di antrean offline lokal. Akan disinkronkan saat sinyal pulih.',
          lastResponse: res
        });
        setOfflineQueueCount(offlineSyncEngine.getQueue().length);
        return res;
      }

      if (!res.success) {
        throw new Error(res.error || 'Gagal menebus voucher');
      }

      setState({
        loading: false,
        error: null,
        successMessage: `Voucher sukses ditebus (TX: ${res.data?.transactionId}). 14-Day loop direset.`,
        lastResponse: res
      });
      return res;
    } catch (err: any) {
      setState({
        loading: false,
        error: err.message || 'Terjadi kesalahan sistem saat menebus voucher',
        successMessage: null,
        lastResponse: null
      });
      return { success: false, error: err.message, correlationId: 'ERROR' };
    }
  }, []);

  // ============================================================================
  // 2. TRIGGER BUTTON: PENDAFTARAN KELUARGA & PEMILIH ATOMIK (CANVASSING DOOR-TO-DOOR)
  // Contoh Penggunaan di Tombol:
  // <button onClick={() => triggerEnrollVoter({ kkHash, headOfFamilyName, ... })} disabled={loading}>
  // ============================================================================
  const triggerEnrollVoter = useCallback(async (params: {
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
  }) => {
    setState(s => ({ ...s, loading: true, error: null, successMessage: null }));
    try {
      const res = await greenApiClient.enrollVoterHousehold(params);
      if (res.isOfflineQueued) {
        setState({
          loading: false,
          error: null,
          successMessage: 'Data warga tersimpan di antrean offline. Otomatis terkirim saat online.',
          lastResponse: res
        });
        setOfflineQueueCount(offlineSyncEngine.getQueue().length);
        return res;
      }

      setState({
        loading: false,
        error: null,
        successMessage: 'Klaster keluarga dan NIK pemilih berhasil dikunci ke sistem.',
        lastResponse: res
      });
      return res;
    } catch (err: any) {
      setState({
        loading: false,
        error: err.message || 'Gagal mendaftarkan keluarga pemilih',
        successMessage: null,
        lastResponse: null
      });
      return { success: false, error: err.message, correlationId: 'ERROR' };
    }
  }, []);

  // ============================================================================
  // 3. TRIGGER BUTTON: SAKSI UPLOAD FORM C1-PLANO (DIRECT STORAGE & FRAUD AUDIT)
  // Contoh Penggunaan di Tombol:
  // <button onClick={() => triggerSubmitC1({ tpsId, photoFile, votesPkbTotal, ... })} disabled={loading}>
  // ============================================================================
  const triggerSubmitC1 = useCallback(async (params: {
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
  }) => {
    setState(s => ({ ...s, loading: true, error: null, successMessage: null }));
    try {
      const res = await greenApiClient.submitC1Plano(params);
      if (!res.success) {
        throw new Error(res.error || 'Formulir C1 Plano gagal diverifikasi');
      }

      const status = res.data?.status || 'VERIFIED_LEGAL';
      setState({
        loading: false,
        error: null,
        successMessage: status === 'DISPUTED_PPK'
          ? '⚠ Terdeteksi anomali hitungan C1! Status disengketakan ke Bawaslu.'
          : '✓ C1-Plano berhasil diamankan & lolos audit integritas kriptografi.',
        lastResponse: res
      });
      return res;
    } catch (err: any) {
      setState({
        loading: false,
        error: err.message || 'Gagal mengirimkan berkas C1 Plano',
        successMessage: null,
        lastResponse: null
      });
      return { success: false, error: err.message, correlationId: 'ERROR' };
    }
  }, []);

  // ============================================================================
  // 4. TRIGGER BUTTON: LAPOR PELANGGARAN PEMILU / MONEY POLITICS (GAKKUMDU)
  // Contoh Penggunaan di Tombol:
  // <button onClick={() => triggerReportIncident({ incidentType, suspectParty, description, ... })}>
  // ============================================================================
  const triggerReportIncident = useCallback(async (params: {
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
  }) => {
    setState(s => ({ ...s, loading: true, error: null, successMessage: null }));
    try {
      const res = await greenApiClient.reportIncident(params);
      if (!res.success) throw new Error(res.error || 'Gagal melaporkan insiden');

      setState({
        loading: false,
        error: null,
        successMessage: `Insiden tercatat di Gakkumdu (ID: ${res.data?.incidentId}). Tim advokat disiagakan.`,
        lastResponse: res
      });
      return res;
    } catch (err: any) {
      setState({
        loading: false,
        error: err.message || 'Gagal melaporkan insiden pelanggaran',
        successMessage: null,
        lastResponse: null
      });
      return { success: false, error: err.message, correlationId: 'ERROR' };
    }
  }, []);

  // ============================================================================
  // 5. TRIGGER BUTTON: REFRESH DATA CQRS WAR ROOM SECARA ASINKRON
  // Contoh Penggunaan di Tombol:
  // <button onClick={triggerRefreshCQRS} disabled={loading}>Refresh Real-Time</button>
  // ============================================================================
  const triggerRefreshCQRS = useCallback(async () => {
    setState(s => ({ ...s, loading: true, error: null, successMessage: null }));
    try {
      const res = await greenApiClient.refreshWarRoomCQRS();
      setState({
        loading: false,
        error: null,
        successMessage: 'Data analitik Sainte-Laguë berhasil diperbarui secara instan.',
        lastResponse: res
      });
      return res;
    } catch (err: any) {
      setState({
        loading: false,
        error: err.message || 'Gagal me-refresh kueri CQRS',
        successMessage: null,
        lastResponse: null
      });
      return { success: false, error: err.message, correlationId: 'ERROR' };
    }
  }, []);

  // ============================================================================
  // 6. TRIGGER BUTTON: EKSEKUSI THE 14-DAY LOOP WHATSAPP BLAST
  // Contoh Penggunaan di Tombol:
  // <button onClick={() => triggerWaBlast(100)} disabled={loading}>Eksekusi Blast WA</button>
  // ============================================================================
  const triggerWaBlast = useCallback(async (batchSize = 50) => {
    setState(s => ({ ...s, loading: true, error: null, successMessage: null }));
    try {
      const res = await greenApiClient.trigger14DayLoopDispatch(batchSize);
      setState({
        loading: false,
        error: null,
        successMessage: `The 14-Day loop dieksekusi. ${batchSize} pesan antrean diproses ke gateway.`,
        lastResponse: res
      });
      return res;
    } catch (err: any) {
      setState({
        loading: false,
        error: err.message || 'Gagal mengeksekusi antrean WhatsApp',
        successMessage: null,
        lastResponse: null
      });
      return { success: false, error: err.message, correlationId: 'ERROR' };
    }
  }, []);

  // ============================================================================
  // 7. TRIGGER BUTTON: SINKRONKAN ANTREAN MUTASI OFFLINE KE DATABASE
  // Contoh Penggunaan di Tombol:
  // <button onClick={triggerSyncOfflineQueue} disabled={offlineQueueCount === 0}>Sinkronkan ({offlineQueueCount})</button>
  // ============================================================================
  const triggerSyncOfflineQueue = useCallback(async () => {
    setState(s => ({ ...s, loading: true, error: null, successMessage: null }));
    try {
      const result = await offlineSyncEngine.processPendingQueue(async (mutation: QueuedMutation) => {
        if (mutation.scope === 'VOUCHER_REDEEM') {
          const res = await greenApiClient.redeemVoucher(mutation.payload as any);
          return res.success;
        } else if (mutation.scope === 'VOTER_ENROLL') {
          const res = await greenApiClient.enrollVoterHousehold(mutation.payload as any);
          return res.success;
        }
        return true;
      });

      setOfflineQueueCount(result.remaining);
      setState({
        loading: false,
        error: null,
        successMessage: `Sinkronisasi selesai: ${result.processed} sukses, ${result.failed} gagal, sisa ${result.remaining}.`,
        lastResponse: null
      });
      return result;
    } catch (err: any) {
      setState({
        loading: false,
        error: err.message || 'Gagal memproses sinkronisasi antrean offline',
        successMessage: null,
        lastResponse: null
      });
      return null;
    }
  }, []);

  return {
    // States untuk indikator tombol
    loading: state.loading,
    error: state.error,
    successMessage: state.successMessage,
    lastResponse: state.lastResponse,
    offlineQueueCount,
    resetState,

    // Action Triggers siap pasang di onClick button
    triggerRedeemVoucher,
    triggerEnrollVoter,
    triggerSubmitC1,
    triggerReportIncident,
    triggerRefreshCQRS,
    triggerWaBlast,
    triggerSyncOfflineQueue
  };
}
