// ==============================================================================
// GREEN OS: SUPABASE EDGE FUNCTION - THE 14-DAY COGNITIVE DISPATCHER
// Path: supabase/functions/green-wa-dispatcher/index.ts
// Runtime: Deno / Supabase Edge Runtime
// Purpose: Background worker that processes The 14-Day Loop WhatsApp queue,
//          interacts with WABA, resets days_since_exposure, and logs operations.
// ==============================================================================

import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.39.8";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

serve(async (req: Request) => {
  // Handle CORS Preflight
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
    const mode = body.mode || "dispatch"; // "audit" | "dispatch" | "both"
    const batchSize = body.batch_size || 50;

    let auditResult = null;

    // 1. Jalankan audit harian jika mode "audit" atau "both"
    if (mode === "audit" || mode === "both") {
      const { data, error } = await supabase.rpc("green_rpc_daily_decay_and_exposure_audit");
      if (error) {
        throw new Error(`Audit error: ${error.message}`);
      }
      auditResult = data;
    }

    // 2. Proses Queue Pengiriman Pesan
    const { data: queueItems, error: queueError } = await supabase
      .from("green_wa_blast_queue")
      .select("*")
      .eq("status", "PENDING")
      .order("created_at", { ascending: true })
      .limit(batchSize);

    if (queueError) {
      throw new Error(`Failed to fetch WA queue: ${queueError.message}`);
    }

    const dispatchResults = [];

    for (const item of queueItems || []) {
      try {
        // Simulasi atau integrasi WABA / WhatsApp Gateway
        // Dalam implementasi nyata, kirim HTTP POST ke Meta Cloud API / Fonnte / WABA:
        // const waResponse = await fetch("https://graph.facebook.com/v19.0/.../messages", { ... });

        // Tandai sukses terkirim dan reset 14-day loop
        const { error: markError } = await supabase.rpc("green_rpc_mark_wa_dispatched", {
          p_queue_id: item.queue_id,
          p_status: "DISPATCHED",
          p_error_message: null,
        });

        if (markError) {
          throw markError;
        }

        dispatchResults.push({
          queue_id: item.queue_id,
          voter_nik_hash: item.voter_nik_hash,
          status: "DISPATCHED",
        });
      } catch (err) {
        const errorMsg = err instanceof Error ? err.message : String(err);
        await supabase.rpc("green_rpc_mark_wa_dispatched", {
          p_queue_id: item.queue_id,
          p_status: "FAILED",
          p_error_message: errorMsg,
        });

        dispatchResults.push({
          queue_id: item.queue_id,
          voter_nik_hash: item.voter_nik_hash,
          status: "FAILED",
          error: errorMsg,
        });
      }
    }

    return new Response(
      JSON.stringify({
        success: true,
        mode,
        audit: auditResult,
        dispatched_count: dispatchResults.filter((d) => d.status === "DISPATCHED").length,
        failed_count: dispatchResults.filter((d) => d.status === "FAILED").length,
        items: dispatchResults,
        timestamp: new Date().toISOString(),
      }),
      {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 200,
      }
    );
  } catch (error) {
    const errorMsg = error instanceof Error ? error.message : "Unknown server error";
    return new Response(
      JSON.stringify({ success: false, error: errorMsg }),
      {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 500,
      }
    );
  }
});
