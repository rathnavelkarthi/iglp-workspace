"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { requireUser } from "@/lib/auth/session";

const ALLOWED_MIME = new Set([
  "application/pdf",
  "text/markdown",
  "text/plain",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/msword",
  "application/vnd.ms-excel",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  "application/zip",
  "application/x-zip-compressed",
  "image/png",
  "image/jpeg",
  "image/webp",
]);

const MAX_BYTES = 20 * 1024 * 1024; // 20MB

const UploadMetaSchema = z.object({
  bucket: z.enum(["task-files", "research-docs", "avatars"]),
  task_id: z.string().uuid().optional().nullable(),
});

export type FileState = { ok: boolean; message: string };

export async function uploadFile(
  _prev: FileState | null,
  formData: FormData
): Promise<FileState> {
  const profile = await requireUser();
  const parsedMeta = UploadMetaSchema.safeParse({
    bucket: formData.get("bucket"),
    task_id: formData.get("task_id") || null,
  });
  if (!parsedMeta.success) return { ok: false, message: "Invalid upload target." };

  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0) {
    return { ok: false, message: "Pick a file to upload." };
  }
  if (file.size > MAX_BYTES) {
    return { ok: false, message: "File too large (20MB max)." };
  }
  if (file.type && !ALLOWED_MIME.has(file.type)) {
    return { ok: false, message: `Type not allowed: ${file.type}` };
  }

  const supabase = await createSupabaseServerClient();

  const safeName = file.name.replace(/[^\w.\-]+/g, "_");
  const storagePath = `${profile.id}/${Date.now()}-${safeName}`;

  const { error: uploadError } = await supabase.storage
    .from(parsedMeta.data.bucket)
    .upload(storagePath, file, {
      contentType: file.type || "application/octet-stream",
      upsert: false,
    });

  if (uploadError) return { ok: false, message: uploadError.message };

  const { error: metaError } = await supabase.from("files").insert({
    bucket: parsedMeta.data.bucket,
    storage_path: storagePath,
    filename: file.name,
    mime_type: file.type || null,
    size_bytes: file.size,
    uploaded_by: profile.id,
    department: parsedMeta.data.bucket === "research-docs" ? profile.department : null,
    task_id: parsedMeta.data.task_id ?? null,
  });

  if (metaError) {
    // Roll back the uploaded object
    await supabase.storage.from(parsedMeta.data.bucket).remove([storagePath]);
    return { ok: false, message: metaError.message };
  }

  revalidatePath("/app/files");
  revalidatePath("/admin/files");
  return { ok: true, message: `Uploaded ${file.name}` };
}

/** Create a short-lived signed URL so the browser can download a private file. */
export async function getDownloadUrl(
  bucket: string,
  storagePath: string
): Promise<{ url: string | null; error?: string }> {
  await requireUser();
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.storage
    .from(bucket)
    .createSignedUrl(storagePath, 60);
  if (error || !data) return { url: null, error: error?.message ?? "No URL" };
  return { url: data.signedUrl };
}

export async function deleteFile(
  id: string
): Promise<FileState> {
  await requireUser();
  const supabase = await createSupabaseServerClient();
  const { data: file } = await supabase
    .from("files")
    .select("bucket, storage_path")
    .eq("id", id)
    .maybeSingle();
  if (!file) return { ok: false, message: "File not found." };

  const { error: sErr } = await supabase.storage
    .from(file.bucket)
    .remove([file.storage_path]);
  if (sErr) return { ok: false, message: sErr.message };

  const { error: mErr } = await supabase.from("files").delete().eq("id", id);
  if (mErr) return { ok: false, message: mErr.message };

  revalidatePath("/app/files");
  revalidatePath("/admin/files");
  return { ok: true, message: "Deleted" };
}

/** Human-friendly bytes (e.g., 1.2 MB). */
export async function noop() { /* placeholder */ }
