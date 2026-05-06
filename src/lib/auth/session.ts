import { cache } from "react";
import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export type SessionProfile = {
  id: string;
  email: string;
  full_name: string | null;
  role: "admin" | "employee";
  department:
    | "web-dev"
    | "app-dev"
    | "research"
    | "smm-analysis"
    | "smm-marketing"
    | "digital-marketing"
    | "operations"
    | null;
  avatar_url: string | null;
  is_active: boolean;
};

/**
 * Per-request cached session fetch. Use in Server Components / Route Handlers.
 * Returns null if not signed in.
 */
export const getSession = cache(async (): Promise<SessionProfile | null> => {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return null;

  const { data: profile } = await supabase
    .from("profiles")
    .select("id, email, full_name, role, department, avatar_url, is_active")
    .eq("id", user.id)
    .maybeSingle();

  if (!profile) return null;
  return profile as SessionProfile;
});

/** Require any signed-in user. Redirects to /login if not. */
export async function requireUser(): Promise<SessionProfile> {
  const profile = await getSession();
  if (!profile) redirect("/login");
  if (!profile.is_active) redirect("/login?error=Account%20is%20inactive");
  return profile;
}

/** Require an admin. 404s otherwise (don't leak existence of /admin). */
export async function requireAdmin(): Promise<SessionProfile> {
  const profile = await requireUser();
  if (profile.role !== "admin") {
    // Send to employee app rather than exposing 403
    redirect("/app");
  }
  return profile;
}
