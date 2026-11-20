// ==============================================================================
// GREEN OS: SUPABASE EDGE FUNCTION - NIGHTLY BAPILU INTELLIGENCE & DECAY RUNNER
// Path: supabase/functions/green-cron-nightly-runner/index.ts
// Runtime: Deno / Supabase Edge Runtime
// Purpose: Scheduled orchestrator for midnight audit, CQRS refresh, & inventory buffer check.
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

    // 1. Audit Harian & Cognitive Decay
    const { data: auditData, error: auditError } = await supabase.rpc(
      "green_rpc_daily_decay_and_exposure_audit"
    );
    if (auditError) {
      console.error("Audit decay error:", auditError);
    }

    // 2. Refresh Materialized Views (War Room Dashboard)
    const { data: cqrsData, error: cqrsError } = await supabase.rpc(
      "green_rpc_refresh_war_room_views"
    );
    if (cqrsError) {
      console.error("CQRS refresh error:", cqrsError);
    }

    // 3. Cek Buffer Stok Gudang (Sembako Alert)
    const { data: warehouses, error: whError } = await supabase
      .from("green_master_warehouses")
      .select("*");

    const warehouseAlerts = [];
    if (!whError && warehouses) {
      for (const wh of warehouses) {
        if (wh.current_rice_stock_tons < wh.buffer_stock_threshold_tons) {
          warehouseAlerts.push({
            warehouse_id: wh.warehouse_id,
            name: wh.warehouse_name,
            current_stock: wh.current_rice_stock_tons,
            threshold: wh.buffer_stock_threshold_tons,
            status: "STOCK_CRITICAL_BELOW_BUFFER",
          });
        }
      }
    }

    // 4. Catat Log Audit Sistem
    const snapshotDetails = {
      timestamp: new Date().toISOString(),
      decay_audit: auditData || { status: "OK" },
      cqrs_refresh: cqrsData || { status: "OK" },
      warehouse_alerts: warehouseAlerts,
    };

    await supabase.from("green_security_audit_logs").insert({
      actor_user_id: "CRON_NIGHTLY_SCHEDULER",
      action_type: "NIGHTLY_AUDIT_EXECUTION",
      details_payload: snapshotDetails,
    });

    return new Response(
      JSON.stringify({
        success: true,
        message: "Eksekusi nightly runner berhasil diselesaikan.",
        data: snapshotDetails,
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
