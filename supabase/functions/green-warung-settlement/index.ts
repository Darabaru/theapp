// ==============================================================================
// GREEN OS: SUPABASE EDGE FUNCTION - WARUNG MITRA SETTLEMENT PROCESSOR
// Path: supabase/functions/green-warung-settlement/index.ts
// Runtime: Deno / Supabase Edge Runtime
// Purpose: Batch disbursement settlement for Warung Mitra redeeming sembako vouchers.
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
    const { warung_id, bank_ref_prefix } = body;

    // 1. Ambil warung yang perlu diselesaikan
    let query = supabase.from("green_warung_mitra").select("*").eq("is_active", true);
    if (warung_id) {
      query = query.eq("warung_id", warung_id);
    }
    const { data: warungs, error: wError } = await query;

    if (wError || !warungs) {
      throw new Error(`Failed to query warungs: ${wError?.message || "Not found"}`);
    }

    const disbursementResults = [];

    for (const w of warungs) {
      const refNumber = `${bank_ref_prefix || "TRF-BAPILU"}-${Date.now().toString().slice(-6)}-${w.warung_id.slice(-4)}`;
      
      const { data: disburseData, error: disburseError } = await supabase.rpc(
        "green_rpc_disburse_warung_settlement",
        {
          p_warung_id: w.warung_id,
          p_bank_reference_number: refNumber,
        }
      );

      if (disburseError) {
        disbursementResults.push({
          warung_id: w.warung_id,
          status: "FAILED",
          error: disburseError.message,
        });
      } else {
        disbursementResults.push({
          warung_id: w.warung_id,
          status: disburseData?.total_disbursed > 0 ? "DISBURSED" : "ZERO_BALANCE",
          details: disburseData,
        });
      }
    }

    return new Response(
      JSON.stringify({
        success: true,
        total_processed: warungs.length,
        results: disbursementResults,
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
