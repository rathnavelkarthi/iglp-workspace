"use server";

import { z } from "zod";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import { getAppUrl } from "@/lib/url";

/* ------------------------------------------------------------------ */
/* Magic-link sign-in (admin first login only)                        */
/* ------------------------------------------------------------------ */
const EmailSchema = z.object({
  email: z.string().trim().toLowerCase().email("Enter a valid email"),
  next: z.string().nullish(),
});

type MagicLinkState = {
  ok: boolean;
  message: string;
  email?: string;
};

/**
 * Send a magic-link email. Only used for admin's very first sign-in.
 */
export async function signInWithMagicLink(
  _prev: MagicLinkState | null,
  formData: FormData
): Promise<MagicLinkState> {
  const parsed = EmailSchema.safeParse({
    email: formData.get("email") ?? "",
    next: formData.get("next") ?? undefined,
  });

  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "Invalid email",
    };
  }

  const supabase = await createSupabaseServerClient();
  const appUrl = getAppUrl();
  const nextPath =
    parsed.data.next && parsed.data.next.startsWith("/")
      ? parsed.data.next
      : "/app";

  const { error } = await supabase.auth.signInWithOtp({
    email: parsed.data.email,
    options: {
      emailRedirectTo: `${appUrl}/auth/callback?next=${encodeURIComponent(nextPath)}`,
      shouldCreateUser: true,
    },
  });

  if (error) {
    return { ok: false, message: error.message, email: parsed.data.email };
  }

  return {
    ok: true,
    message: "Check your inbox — we sent you a sign-in link.",
    email: parsed.data.email,
  };
}

/* ------------------------------------------------------------------ */
/* Password sign-in (normal employees after they set their password)  */
/* ------------------------------------------------------------------ */
const PasswordSignInSchema = z.object({
  email: z.string().trim().toLowerCase().email("Enter a valid email"),
  password: z.string().min(1, "Password is required"),
});

export type PasswordSignInState = {
  ok: boolean;
  message: string;
};

export async function signInWithPassword(
  _prev: PasswordSignInState | null,
  formData: FormData
): Promise<PasswordSignInState> {
  const parsed = PasswordSignInSchema.safeParse({
    email: formData.get("email") ?? "",
    password: formData.get("password") ?? "",
  });

  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "Invalid input",
    };
  }

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.auth.signInWithPassword({
    email: parsed.data.email,
    password: parsed.data.password,
  });

  if (error) {
    return { ok: false, message: "Invalid email or password." };
  }

  // Use the user returned directly from signInWithPassword to avoid
  // a second getUser() call against the read-only Server-Action cookie state,
  // which previously caused a redirection loop.
  let destination = "/app";
  if (data?.user) {
    const { data: profile } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", data.user.id)
      .maybeSingle();

    if (profile?.role === "admin") {
      destination = "/admin";
    }
  }

  redirect(destination);
}

/* ------------------------------------------------------------------ */
/* Sign out                                                           */
/* ------------------------------------------------------------------ */
export async function signOut() {
  const supabase = await createSupabaseServerClient();
  await supabase.auth.signOut();
  redirect("/login");
}
