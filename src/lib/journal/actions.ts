"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth/session";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { JournalMood } from "./types";

export type JournalActionState = {
  ok?: boolean;
  error?: string;
};

function isMood(v: unknown): v is JournalMood {
  return v === "great" || v === "good" || v === "okay" || v === "tough";
}

export async function saveJournalEntry(
  _prev: JournalActionState,
  formData: FormData,
): Promise<JournalActionState> {
  const profile = await requireUser();
  const supabase = await createSupabaseServerClient();

  const content = String(formData.get("content") ?? "").trim();
  const logDateRaw = String(formData.get("log_date") ?? "").trim();
  const hoursRaw = String(formData.get("hours") ?? "").trim();
  const moodRaw = String(formData.get("mood") ?? "").trim();

  if (!content) return { error: "Write something about your day first." };
  if (content.length > 8000) return { error: "Keep it under 8,000 characters." };

  const log_date = logDateRaw || new Date().toISOString().slice(0, 10);
  const hours = hoursRaw ? Number(hoursRaw) : null;
  if (hours !== null && (Number.isNaN(hours) || hours < 0 || hours > 24)) {
    return { error: "Hours must be a number between 0 and 24." };
  }
  const mood = isMood(moodRaw) ? moodRaw : null;

  const { error } = await supabase
    .from("daily_logs")
    .upsert(
      {
        user_id: profile.id,
        log_date,
        content,
        hours,
        mood,
      },
      { onConflict: "user_id,log_date" },
    );

  if (error) return { error: error.message };

  revalidatePath("/app/journal");
  revalidatePath("/admin/journal");
  return { ok: true };
}

export async function deleteJournalEntry(formData: FormData): Promise<void> {
  const profile = await requireUser();
  const supabase = await createSupabaseServerClient();
  const id = String(formData.get("id") ?? "").trim();
  if (!id) return;

  await supabase.from("daily_logs").delete().eq("id", id).eq("user_id", profile.id);

  revalidatePath("/app/journal");
  revalidatePath("/admin/journal");
}
