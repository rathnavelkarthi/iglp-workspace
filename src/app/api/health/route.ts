import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

/**
 * Health check — confirms env + Supabase connection.
 * Visit /api/health in the browser.
 */
export async function GET() {
  const checks: Record<string, { ok: boolean; detail?: string }> = {};

  // Env presence
  const requiredEnv = [
    "NEXT_PUBLIC_SUPABASE_URL",
    "NEXT_PUBLIC_SUPABASE_ANON_KEY",
    "SUPABASE_SERVICE_ROLE_KEY",
  ] as const;

  for (const key of requiredEnv) {
    const v = process.env[key];
    const ok =
      !!v && !v.startsWith("PASTE_") && !v.startsWith("change_me") && v.length > 10;
    checks[`env.${key}`] = { ok, detail: ok ? "present" : "missing or placeholder" };
  }

  // Supabase connection
  try {
    const supabase = await createSupabaseServerClient();
    const { error } = await supabase.auth.getUser();
    // getUser returns no-session error for unauthed — that's fine; we only care
    // about whether the request reached Supabase.
    const connectionOk = !error || error.message.toLowerCase().includes("session");
    checks["supabase.connection"] = {
      ok: connectionOk,
      detail: error ? `reached Supabase: ${error.message}` : "reached Supabase",
    };
  } catch (e) {
    checks["supabase.connection"] = {
      ok: false,
      detail: e instanceof Error ? e.message : String(e),
    };
  }

  const allOk = Object.values(checks).every((c) => c.ok);

  return NextResponse.json(
    {
      status: allOk ? "ok" : "degraded",
      timestamp: new Date().toISOString(),
      app: process.env.NEXT_PUBLIC_APP_NAME ?? "LAMS Workspace",
      checks,
    },
    { status: allOk ? 200 : 503 }
  );
}
