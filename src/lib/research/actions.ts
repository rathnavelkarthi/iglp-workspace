"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { requireUser } from "@/lib/auth/session";

const SaveResearchSchema = z.object({
  title: z.string().trim().min(1).max(500),
  url: z.string().url().optional().or(z.literal("")),
  query: z.string().optional().or(z.literal("")),
  content: z.string().min(1).max(100000),
  summary: z.string().optional().or(z.literal("")),
});

export type ResearchState = { ok: boolean; message: string };

export async function saveResearch(
  _prev: ResearchState | null,
  formData: FormData
): Promise<ResearchState> {
  const profile = await requireUser();
  const parsed = SaveResearchSchema.safeParse({
    title: formData.get("title") ?? "",
    url: formData.get("url") ?? "",
    query: formData.get("query") ?? "",
    content: formData.get("content") ?? "",
    summary: formData.get("summary") ?? "",
  });

  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "Invalid input",
    };
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.from("research").insert({
    title: parsed.data.title,
    url: parsed.data.url || null,
    query: parsed.data.query || null,
    content: parsed.data.content,
    summary: parsed.data.summary || null,
    saved_by: profile.id,
  });

  if (error) return { ok: false, message: error.message };

  revalidatePath("/app/research");
  revalidatePath("/admin/research");
  return { ok: true, message: "Research saved." };
}

export async function deleteResearch(id: string): Promise<ResearchState> {
  await requireUser();
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.from("research").delete().eq("id", id);
  if (error) return { ok: false, message: error.message };
  revalidatePath("/app/research");
  revalidatePath("/admin/research");
  return { ok: true, message: "Deleted" };
}
