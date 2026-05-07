"use server";

import { z } from "zod";
import { revalidatePath } from "next/cache";
import { createSupabaseAdminClient } from "@/lib/supabase/server";
import { requireAdmin } from "@/lib/auth/session";
import { getAppUrl } from "@/lib/url";

const DEPARTMENTS = [
  "web-dev",
  "app-dev",
  "research",
  "smm-analysis",
  "smm-marketing",
  "digital-marketing",
  "operations",
] as const;

const ROLES = ["admin", "employee", "intern"] as const;

const InviteSchema = z
  .object({
    email: z.string().trim().toLowerCase().email("Enter a valid email"),
    full_name: z.string().trim().min(2, "Name is required").max(80),
    role: z.enum(ROLES).default("employee"),
    department: z
      .string()
      .optional()
      .transform((v) => (v && v.length > 0 ? v : undefined))
      .pipe(z.enum(DEPARTMENTS).optional()),
  })
  .refine(
    (v) => v.role !== "employee" || !!v.department,
    { message: "Department is required for employees", path: ["department"] }
  );

export type InviteState = {
  ok: boolean;
  message: string;
};

/**
 * Admin-only: invite a new teammate (employee or admin) via Supabase invite email.
 * Uses the service-role client (bypasses RLS — caller is checked via requireAdmin).
 */
export async function inviteTeammate(
  _prev: InviteState | null,
  formData: FormData
): Promise<InviteState> {
  const admin = await requireAdmin();

  const parsed = InviteSchema.safeParse({
    email: formData.get("email") ?? "",
    full_name: formData.get("full_name") ?? "",
    role: (formData.get("role") ?? "employee") as string,
    department: (formData.get("department") ?? "") as string,
  });

  if (!parsed.success) {
    return { ok: false, message: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  const { email, full_name, role, department } = parsed.data;
  const supabase = createSupabaseAdminClient();
  const appUrl = getAppUrl();
  const next = role === "admin" ? "/admin" : "/app";

  const { error } = await supabase.auth.admin.inviteUserByEmail(email, {
    data: {
      full_name,
      department: role === "employee" ? department || null : null,
      role,
      invited_by: admin.id,
    },
    redirectTo: `${appUrl}/auth/callback?next=${next}`,
  });

  if (error) {
    return { ok: false, message: error.message };
  }

  revalidatePath("/admin/team");
  revalidatePath("/admin");

  return {
    ok: true,
    message: `Invite sent to ${email} (${role}).`,
  };
}

/**
 * Admin-only: resend the invite email to a user who hasn't signed in yet.
 * Re-issues the invite link via Supabase, preserving role/department metadata.
 */
export async function resendInvite(
  userId: string
): Promise<InviteState> {
  const admin = await requireAdmin();

  const supabase = createSupabaseAdminClient();
  const { data: profile, error: pErr } = await supabase
    .from("profiles")
    .select("id, email, full_name, role, department")
    .eq("id", userId)
    .maybeSingle();

  if (pErr || !profile) {
    return { ok: false, message: "User not found." };
  }

  const appUrl = getAppUrl();
  const next = profile.role === "admin" ? "/admin" : "/app";

  const { error } = await supabase.auth.admin.inviteUserByEmail(profile.email, {
    data: {
      full_name: profile.full_name,
      department: profile.department,
      role: profile.role,
      invited_by: admin.id,
      resent: true,
    },
    redirectTo: `${appUrl}/auth/callback?next=${next}`,
  });

  if (error) {
    return { ok: false, message: error.message };
  }

  revalidatePath("/admin/team");
  return { ok: true, message: `Invite resent to ${profile.email}.` };
}

/**
 * Admin-only: permanently remove a teammate.
 * Deletes the auth.users row (cascades to profiles via FK) so the email can be re-invited.
 * An admin cannot remove themselves.
 */
export async function removeTeammate(
  userId: string
): Promise<InviteState> {
  const admin = await requireAdmin();

  if (userId === admin.id) {
    return { ok: false, message: "You can't remove yourself." };
  }

  const supabase = createSupabaseAdminClient();

  const { data: profile } = await supabase
    .from("profiles")
    .select("email")
    .eq("id", userId)
    .maybeSingle();

  const { error } = await supabase.auth.admin.deleteUser(userId);

  if (error) {
    return { ok: false, message: error.message };
  }

  revalidatePath("/admin/team");
  revalidatePath("/admin");

  return {
    ok: true,
    message: profile?.email
      ? `Removed ${profile.email}.`
      : "Member removed.",
  };
}
