// ==============================================================================
// GREEN OS: SUPABASE EDGE FUNCTION - C1 PLANO RECONCILIATION & FRAUD DETECTION
// Path: supabase/functions/green-c1-processor/index.ts
// Runtime: Deno / Supabase Edge Runtime
// Purpose: Automated math audit, OCR reconciliation, and fraud logging for C1 Plano.
// ==============================================================================

import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.39.8";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL") ?? "";
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";

    if (!supabaseUrl || !supabaseServiceKey) {
      throw new Error("Missing Supabase backend environment variables");
    }

    const supabase = createClient(supabaseUrl, supabaseServiceKey);
    const body = await req.json().catch(() => ({}));
    const { submission_id } = body;

    if (!submission_id) {
      throw new Error("submission_id is required");
    }

    // 1. Ambil data pengajuan C1 Plano
    const { data: sub, error: subError } = await supabase
      .from("green_c1_plano_submissions")
      .select("*")
      .eq("submission_id", submission_id)
      .single();

    if (subError || !sub) {
      throw new Error(`Submission not found: ${subError?.message || "Not Found"}`);
    }

    // 2. Ambil data TPS untuk validasi total DPT
    const { data: tps, error: tpsError } = await supabase
      .from("green_master_tps")
      .select("*")
      .eq("tps_id", sub.tps_id)
      .single();

    const maxDpt = tps?.total_dpt || 300;
    const totalVotesCast = (sub.total_valid_votes || 0) + (sub.total_invalid_votes || 0);

    const fraudFlags: string[] = [];

    // Rule 1: Suara sah + tidak sah melebihi DPT + 2% surat suara cadangan
    if (totalVotesCast > Math.ceil(maxDpt * 1.02)) {
      fraudFlags.push(`OVER_DPT: Total suara (${totalVotesCast}) melampaui batas DPT (${maxDpt})`);
    }

    // Rule 2: Perolehan caleg internal melebihi suara total partai PKB
    const pkbParty = sub.pkb_votes_party || 0;
    const ranoVotes = sub.pkb_votes_candidate_1 || 0;
    const seat2Votes = sub.pkb_votes_candidate_2 || 0;
    if (ranoVotes + seat2Votes > pkbParty) {
      fraudFlags.push(`CANDIDATE_EXCEEDS_PARTY: Suara caleg (${ranoVotes + seat2Votes}) > Suara PKB (${pkbParty})`);
    }

    const isFlaggedFraud = fraudFlags.length > 0;
    const verificationStatus = isFlaggedFraud ? "FLAGGED_FRAUD" : "VERIFIED_ACCURATE";

    // 3. Update status verifikasi C1
    await supabase
      .from("green_c1_plano_submissions")
      .update({
        is_mathematically_valid: !isFlaggedFraud,
        verification_status: verificationStatus,
        verification_notes: isFlaggedFraud ? fraudFlags.join("; ") : "Lolos validasi matematika dan DPT TPS.",
      })
      .eq("submission_id", submission_id);

    // 4. Jika terindikasi manipulasi, buat insiden otomatis ke Gakkumdu
    let autoIncidentId = null;
    if (isFlaggedFraud) {
      const incResult = await supabase.rpc("green_rpc_report_election_incident", {
        p_incident_type: "MANIPULASI_C1_PLANO_TPS",
        p_suspect_party: "UNKNOWN_PPK_KPPS",
        p_suspect_candidate: null,
        p_kelurahan_id: tps?.kelurahan_id || "UNKNOWN",
        p_tps_id: sub.tps_id,
        p_description: `Anomali C1 Plano TPS: ${fraudFlags.join(", ")}. Bukti Foto: ${sub.c1_photo_url || "N/A"}`,
        p_threat_severity: "DARURAT_NASIONAL",
        p_advocate_id: "ADV_RANO_01",
        p_evidence_file_url: sub.c1_photo_url,
        p_evidence_hash: sub.digital_signature_hash,
      });
      autoIncidentId = incResult.data?.incident_id;
    }

    return new Response(
      JSON.stringify({
        success: true,
        submission_id,
        verification_status: verificationStatus,
        is_mathematically_valid: !isFlaggedFraud,
        fraud_flags: fraudFlags,
        auto_incident_id: autoIncidentId,
      }),
      {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 200,
      }
    );
  } catch (err: any) {
    return new Response(
      JSON.stringify({ success: false, error: err.message }),
      {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 400,
      }
    );
  }
});
