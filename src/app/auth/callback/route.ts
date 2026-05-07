import { NextResponse, type NextRequest } from "next/server";
import type { EmailOtpType } from "@supabase/supabase-js";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getAppUrl } from "@/lib/url";

/**
 * Auth callback. Handles BOTH email link flows:
 *
 *   1. token_hash + type → invite, magiclink, recovery, signup, email_change
 *      (Supabase v2 default for inviteUserByEmail and signInWithOtp)
 *   2. code → PKCE flow (OAuth + some magic-link configs)
 *
 * After session is established we route to /admin or /app based on role,
 * or to /set-password if the profile hasn't set a password yet.
 */
export async function GET(request: NextRequest) {
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  const tokenHash = url.searchParams.get("token_hash");
  const type = url.searchParams.get("type") as EmailOtpType | null;
  const nextParam = url.searchParams.get("next") ?? "/app";
  const origin = process.env.NEXT_PUBLIC_APP_URL ? getAppUrl() : url.origin;

  if (!code && !tokenHash) {
    return NextResponse.redirect(
      `${origin}/login?error=${encodeURIComponent(
        "This sign-in link is missing its token. Ask an admin to resend the invite."
      )}`
    );
  }

  const supabase = await createSupabaseServerClient();

  let exchangeError: { message: string } | null = null;

  if (tokenHash && type) {
    const { error } = await supabase.auth.verifyOtp({
      token_hash: tokenHash,
      type,
    });
    exchangeError = error;
  } else if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    exchangeError = error;
  } else {
    exchangeError = {
      message: "Invalid sign-in link. Please request a new one.",
    };
  }

  if (exchangeError) {
    return NextResponse.redirect(
      `${origin}/login?error=${encodeURIComponent(exchangeError.message)}`
    );
  }

  // Look up role + password_set to decide destination
  const {
    data: { user },
  } = await supabase.auth.getUser();

  let destination = nextParam.startsWith("/") ? nextParam : "/app";

  if (user) {
    const { data: profile } = await supabase
      .from("profiles")
      .select("role, password_set")
      .eq("id", user.id)
      .maybeSingle();

    // Invited users who haven't chosen a password yet → /set-password
    if (profile && !profile.password_set) {
      destination = "/set-password";
    } else if (profile?.role === "admin" && destination === "/app") {
      destination = "/admin";
    }
  }

  return NextResponse.redirect(`${origin}${destination}`);
}
