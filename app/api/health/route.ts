import { NextResponse } from "next/server";
import { isSupabaseConfigured, getSupabaseServiceClient } from "@/lib/supabase";

export async function GET() {
  const supabaseEnvReady = isSupabaseConfigured() && Boolean(process.env.SUPABASE_SERVICE_ROLE_KEY);
  let supabaseDbConnected = false;

  if (supabaseEnvReady) {
    try {
      const client = getSupabaseServiceClient();
      if (client) {
        const { error } = await client.from("plans").select("code").limit(1);
        supabaseDbConnected = !error;
      }
    } catch {
      supabaseDbConnected = false;
    }
  }

  return NextResponse.json({
    ok: true,
    storageMode: supabaseDbConnected ? "supabase" : "local-persistent",
    supabaseConfigured: supabaseEnvReady,
    supabaseDbConnected,
    aiConfigured: Boolean(process.env.GEMINI_API_KEY || process.env.OPENAI_API_KEY),
    razorpayConfigured: Boolean(process.env.RAZORPAY_KEY_ID),
    googleBusinessApiConfigured: Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET),
  });
}
