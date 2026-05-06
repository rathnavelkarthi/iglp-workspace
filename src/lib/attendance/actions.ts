"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { requireUser } from "@/lib/auth/session";

const NotesSchema = z.string().trim().max(500).optional();

export type AttendanceState = {
  ok: boolean;
  message: string;
};

/** Clock in — creates a new open attendance_log. */
export async function clockIn(): Promise<AttendanceState> {
  const profile = await requireUser();
  const supabase = await createSupabaseServerClient();

  // RLS + unique partial index means a 2nd insert while open → error
  const { error } = await supabase
    .from("attendance_logs")
    .insert({ user_id: profile.id, clock_in: new Date().toISOString() });

  if (error) {
    // 23505 = unique violation (already clocked in)
    if (error.code === "23505") {
      return { ok: false, message: "You're already clocked in." };
    }
    return { ok: false, message: error.message };
  }

  revalidatePath("/app");
  revalidatePath("/app/attendance");
  return { ok: true, message: "Clocked in." };
}

/** Clock out — closes the current open attendance_log. */
export async function clockOut(
  _prev: AttendanceState | null,
  formData: FormData
): Promise<AttendanceState> {
  const profile = await requireUser();
  const supabase = await createSupabaseServerClient();

  const parsedNotes = NotesSchema.safeParse(formData.get("notes") ?? undefined);
  const notes = parsedNotes.success ? parsedNotes.data : undefined;

  // Find the open log
  const { data: openLog, error: findError } = await supabase
    .from("attendance_logs")
    .select("id")
    .eq("user_id", profile.id)
    .is("clock_out", null)
    .order("clock_in", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (findError) return { ok: false, message: findError.message };
  if (!openLog) return { ok: false, message: "No open session to clock out." };

  const { error } = await supabase
    .from("attendance_logs")
    .update({
      clock_out: new Date().toISOString(),
      ...(notes ? { notes } : {}),
    })
    .eq("id", openLog.id);

  if (error) return { ok: false, message: error.message };

  revalidatePath("/app");
  revalidatePath("/app/attendance");
  return { ok: true, message: "Clocked out." };
}
