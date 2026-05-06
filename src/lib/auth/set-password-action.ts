"use server";

import { z } from "zod";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { createSupabaseAdminClient } from "@/lib/supabase/server";

const PasswordSchema = z
  .object({
    password: z
      .string()
      .min(8, "Password must be at least 8 characters")
      .max(72, "Password is too long"),
    confirm: z.string(),
  })
  .refine((d) => d.password === d.confirm, {
    message: "Passwords don't match",
    path: ["confirm"],
  });

export type SetPasswordState = {
  ok: boolean;
  message: string;
  fieldErrors?: { password?: string; confirm?: string };
};

/**
 * Called after an invited user clicks their magic-link and lands on /set-password.
 * Sets their Supabase auth password and flips password_set = true.
 */
export async function setPassword(
  _prev: SetPasswordState | null,
  formData: FormData
): Promise<SetPasswordState> {
  const parsed = PasswordSchema.safeParse({
    password: formData.get("password") ?? "",
    confirm: formData.get("confirm") ?? "",
  });

  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      const key = issue.path[0];
      if (key) fieldErrors[String(key)] = issue.message;
    }
    return {
      ok: false,
      message: Object.values(fieldErrors)[0] ?? "Invalid input",
      fieldErrors: fieldErrors as SetPasswordState["fieldErrors"],
    };
  }

  const supabase = await createSupabaseServerClient();

  // Verify user is signed in (they arrived via magic-link callback)
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { ok: false, message: "Session expired. Please use the invite link again." };
  }

  // Set the password on the auth.users record
  const { error } = await supabase.auth.updateUser({
    password: parsed.data.password,
  });

  if (error) {
    return { ok: false, message: error.message };
  }

  // Mark password as set in profiles (use admin client to bypass RLS)
  const admin = createSupabaseAdminClient();
  await admin
    .from("profiles")
    .update({ password_set: true })
    .eq("id", user.id);

  return { ok: true, message: "Password set! Redirecting…" };
}
