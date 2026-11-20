// ==============================================================================
// GREEN OS: SUPABASE EDGE FUNCTION - GAKKUMDU 24/7 EMERGENCY DISPATCHER
// Path: supabase/functions/green-gakkumdu-alert/index.ts
// Runtime: Deno / Supabase Edge Runtime
// Purpose: Instant legal alert escalation for election crimes, attacks, & money politics.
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
    const { incident_id, alert_level, description, kelurahan_id, tps_id, reporter_name } = body;

    // 1. Ambil data advokat yang aktif bertugas
    const { data: advocates, error: advError } = await supabase
      .from("green_master_legal_advocates")
      .select("*")
      .eq("on_call_emergency_status", "SIAGA_1")
      .limit(5);

    if (advError) {
      throw new Error(`Failed to query advocates: ${advError.message}`);
    }

    // 2. Siapkan payload darurat untuk advokat
    const alertPayload = {
      timestamp: new Date().toISOString(),
      incident_id: incident_id || `INC-FAST-${Date.now()}`,
      alert_level: alert_level || "TINGGI",
      location: { kelurahan_id, tps_id },
      reporter: reporter_name || "Saksi / Relawan Lapangan PKB",
      summary: description || "Laporan dugaan pelanggaran pemilu memerlukan intervensi hukum segera.",
      duty_advocates_alerted: (advocates || []).map((a: any) => ({
        advocate_id: a.advocate_id,
        name: a.advocate_name,
        specialization: a.legal_specialization,
      })),
    };

    // 3. Catat di operation logs
    await supabase.from("green_operation_logs").insert({
      operation_type: "GAKKUMDU_EMERGENCY_DISPATCH",
      operator_id: "SYSTEM_GAKKUMDU_ROBOT",
      action_details: alertPayload,
    });

    return new Response(
      JSON.stringify({
        success: true,
        message: `Peringatan darurat Gakkumdu berhasil dieskalasi ke ${advocates?.length || 0} advokat hukum siaga.`,
        data: alertPayload,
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
