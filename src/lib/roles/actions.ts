"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { requireAdmin } from "@/lib/auth/session";

export type RoleState = { ok: boolean; message: string };

const RoleNameSchema = z
  .string()
  .trim()
  .min(1, "Name is required")
  .max(60, "Name is too long (60 chars max)");

/**
 * Admin-only: create a new display role.
 */
export async function createRole(
  _prev: RoleState | null,
  formData: FormData
): Promise<RoleState> {
  await requireAdmin();

  const parsed = RoleNameSchema.safeParse(formData.get("name") ?? "");
  if (!parsed.success) {
    return { ok: false, message: parsed.error.issues[0]?.message ?? "Invalid name" };
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase
    .from("roles")
    .insert({ name: parsed.data });

  if (error) {
    if (error.code === "23505") {
      return { ok: false, message: `A role named "${parsed.data}" already exists.` };
    }
    return { ok: false, message: error.message };
  }

  revalidatePath("/admin/team");
  return { ok: true, message: `Role "${parsed.data}" created.` };
}

/**
 * Admin-only: rename an existing display role.
 * formData must include: id (uuid), name (new name string)
 */
export async function renameRole(
  _prev: RoleState | null,
  formData: FormData
): Promise<RoleState> {
  await requireAdmin();

  const id = (formData.get("id") as string | null) ?? "";
  if (!id) return { ok: false, message: "Missing role ID." };

  const parsed = RoleNameSchema.safeParse(formData.get("name") ?? "");
  if (!parsed.success) {
    return { ok: false, message: parsed.error.issues[0]?.message ?? "Invalid name" };
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase
    .from("roles")
    .update({ name: parsed.data })
    .eq("id", id);

  if (error) {
    if (error.code === "23505") {
      return { ok: false, message: `A role named "${parsed.data}" already exists.` };
    }
    return { ok: false, message: error.message };
  }

  revalidatePath("/admin/team");
  return { ok: true, message: `Role renamed to "${parsed.data}".` };
}

/**
 * Admin-only: delete a display role.
 * Fails if any profiles still reference it — caller must reassign first.
 */
export async function deleteRole(id: string): Promise<RoleState> {
  await requireAdmin();

  const supabase = await createSupabaseServerClient();

  // Guard: refuse if any profiles reference this role
  const { count, error: countError } = await supabase
    .from("profiles")
    .select("id", { count: "exact", head: true })
    .eq("role_id", id);

  if (countError) return { ok: false, message: countError.message };

  if (count && count > 0) {
    return {
      ok: false,
      message: `This role is assigned to ${count} member${count === 1 ? "" : "s"}. Reassign them first.`,
    };
  }

  const { error } = await supabase.from("roles").delete().eq("id", id);
  if (error) return { ok: false, message: error.message };

  revalidatePath("/admin/team");
  return { ok: true, message: "Role deleted." };
}

/**
 * Admin-only: assign (or clear) a display role on a profile.
 * roleId = null clears the assignment.
 */
export async function assignRole(
  profileId: string,
  roleId: string | null
): Promise<RoleState> {
  await requireAdmin();

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase
    .from("profiles")
    .update({ role_id: roleId })
    .eq("id", profileId);

  if (error) return { ok: false, message: error.message };

  revalidatePath("/admin/team");
  return { ok: true, message: "Role assigned." };
}
