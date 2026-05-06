"use server";

import { revalidatePath } from "next/cache";
import { createSupabaseServerClient, createSupabaseAdminClient } from "@/lib/supabase/server";
import { requireUser } from "@/lib/auth/session";

export type MediaState = { ok: boolean; message: string };

export async function deleteGeneratedMedia(id: string): Promise<MediaState> {
  await requireUser();
  const supabase = await createSupabaseServerClient();

  const { data: media } = await supabase
    .from("generated_media")
    .select("storage_path")
    .eq("id", id)
    .maybeSingle();

  if (!media) return { ok: false, message: "Not found" };

  const admin = createSupabaseAdminClient();
  await admin.storage.from("generated-media").remove([media.storage_path]);
  const { error } = await supabase.from("generated_media").delete().eq("id", id);

  if (error) return { ok: false, message: error.message };

  revalidatePath("/app/media");
  revalidatePath("/admin/media");
  return { ok: true, message: "Deleted" };
}

export async function getMediaSignedUrl(
  storagePath: string
): Promise<{ url: string | null }> {
  await requireUser();
  const admin = createSupabaseAdminClient();
  const { data } = await admin.storage
    .from("generated-media")
    .createSignedUrl(storagePath, 3600);
  return { url: data?.signedUrl ?? null };
}
