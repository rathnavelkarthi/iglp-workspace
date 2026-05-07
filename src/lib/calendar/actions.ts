"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { requireUser } from "@/lib/auth/session";

/* ------------------------------------------------------------------ */
/* Shared schema                                                        */
/* ------------------------------------------------------------------ */

const EventSchema = z.object({
  title: z
    .string()
    .trim()
    .min(1, "Title is required")
    .max(200, "Title must be 200 characters or fewer"),
  description: z.string().trim().max(2000).optional().or(z.literal("")),
  starts_at: z.string().min(1, "Start date/time is required"),
  ends_at: z.string().min(1, "End date/time is required"),
  location: z.string().trim().max(300).optional().or(z.literal("")),
  attendee_ids: z.array(z.string().uuid()).default([]),
});

export type EventState = { ok: boolean; message: string };

function parseAttendeeIds(raw: FormDataEntryValue | null): unknown[] {
  if (!raw || typeof raw !== "string") return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

/* ------------------------------------------------------------------ */
/* createEvent                                                          */
/* ------------------------------------------------------------------ */

export async function createEvent(
  _prev: EventState | null,
  formData: FormData
): Promise<EventState> {
  const profile = await requireUser();

  const parsed = EventSchema.safeParse({
    title: formData.get("title") ?? "",
    description: formData.get("description") ?? "",
    starts_at: formData.get("starts_at") ?? "",
    ends_at: formData.get("ends_at") ?? "",
    location: formData.get("location") ?? "",
    attendee_ids: parseAttendeeIds(formData.get("attendee_ids_json")),
  });

  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "Invalid input",
    };
  }

  if (parsed.data.ends_at <= parsed.data.starts_at) {
    return { ok: false, message: "End time must be after start time." };
  }

  const supabase = await createSupabaseServerClient();

  const { error } = await supabase.from("events").insert({
    created_by: profile.id,
    title: parsed.data.title,
    description: parsed.data.description || null,
    starts_at: parsed.data.starts_at,
    ends_at: parsed.data.ends_at,
    location: parsed.data.location || null,
    attendee_ids: parsed.data.attendee_ids,
  });

  if (error) return { ok: false, message: error.message };

  revalidatePath("/admin/calendar");
  revalidatePath("/app/calendar");
  return { ok: true, message: "Event created." };
}

/* ------------------------------------------------------------------ */
/* updateEvent                                                          */
/* ------------------------------------------------------------------ */

export async function updateEvent(
  _prev: EventState | null,
  formData: FormData
): Promise<EventState> {
  const profile = await requireUser();

  const id = (formData.get("id") ?? "") as string;
  if (!id) return { ok: false, message: "Event ID is required." };

  const parsed = EventSchema.safeParse({
    title: formData.get("title") ?? "",
    description: formData.get("description") ?? "",
    starts_at: formData.get("starts_at") ?? "",
    ends_at: formData.get("ends_at") ?? "",
    location: formData.get("location") ?? "",
    attendee_ids: parseAttendeeIds(formData.get("attendee_ids_json")),
  });

  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "Invalid input",
    };
  }

  if (parsed.data.ends_at <= parsed.data.starts_at) {
    return { ok: false, message: "End time must be after start time." };
  }

  const supabase = await createSupabaseServerClient();

  // Verify the event exists and check ownership
  const { data: existing } = await supabase
    .from("events")
    .select("created_by")
    .eq("id", id)
    .maybeSingle();

  if (!existing) return { ok: false, message: "Event not found." };

  const isAdmin = profile.role === "admin";
  if (!isAdmin && existing.created_by !== profile.id) {
    return {
      ok: false,
      message: "You don't have permission to edit this event.",
    };
  }

  const { error } = await supabase
    .from("events")
    .update({
      title: parsed.data.title,
      description: parsed.data.description || null,
      starts_at: parsed.data.starts_at,
      ends_at: parsed.data.ends_at,
      location: parsed.data.location || null,
      attendee_ids: parsed.data.attendee_ids,
      updated_at: new Date().toISOString(),
    })
    .eq("id", id);

  if (error) return { ok: false, message: error.message };

  revalidatePath("/admin/calendar");
  revalidatePath("/app/calendar");
  return { ok: true, message: "Event updated." };
}

/* ------------------------------------------------------------------ */
/* deleteEvent                                                          */
/* ------------------------------------------------------------------ */

export async function deleteEvent(id: string): Promise<EventState> {
  const profile = await requireUser();

  const supabase = await createSupabaseServerClient();

  const { data: existing } = await supabase
    .from("events")
    .select("created_by")
    .eq("id", id)
    .maybeSingle();

  if (!existing) return { ok: false, message: "Event not found." };

  const isAdmin = profile.role === "admin";
  if (!isAdmin && existing.created_by !== profile.id) {
    return {
      ok: false,
      message: "You don't have permission to delete this event.",
    };
  }

  const { error } = await supabase.from("events").delete().eq("id", id);

  if (error) return { ok: false, message: error.message };

  revalidatePath("/admin/calendar");
  revalidatePath("/app/calendar");
  return { ok: true, message: "Event deleted." };
}
