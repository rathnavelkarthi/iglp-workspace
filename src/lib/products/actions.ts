"use server";

import { revalidatePath } from "next/cache";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { requireUser } from "@/lib/auth/session";

const MAX_BYTES = 10 * 1024 * 1024; // 10 MB

export type ProductActionState = { ok: boolean; message: string };

// ---------------------------------------------------------------------------
// Upload
// ---------------------------------------------------------------------------
export async function uploadProduct(
  _prev: ProductActionState | null,
  formData: FormData
): Promise<ProductActionState> {
  const profile = await requireUser();

  // --- File validation ---
  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0) {
    return { ok: false, message: "Please select a file to upload." };
  }
  if (file.size > MAX_BYTES) {
    return { ok: false, message: "File is too large. Maximum size is 10 MB." };
  }

  const isImage = file.type.startsWith("image/");
  const isPdf = file.type === "application/pdf";
  if (!isImage && !isPdf) {
    return {
      ok: false,
      message: "Only image files (JPEG, PNG, WebP, GIF, etc.) and PDFs are allowed.",
    };
  }

  // --- Field validation ---
  const name = (formData.get("name") as string | null)?.trim();
  if (!name) {
    return { ok: false, message: "Product name is required." };
  }
  const description = (formData.get("description") as string | null)?.trim() || null;

  // --- Upload to storage ---
  const supabase = await createSupabaseServerClient();
  const safeName = file.name.replace(/[^\w.\-]+/g, "_");
  const storagePath = `${profile.id}/${crypto.randomUUID()}-${safeName}`;

  const arrayBuffer = await file.arrayBuffer();
  const { error: uploadError } = await supabase.storage
    .from("products")
    .upload(storagePath, arrayBuffer, {
      contentType: file.type,
      upsert: false,
    });

  if (uploadError) {
    return { ok: false, message: `Storage error: ${uploadError.message}` };
  }

  // --- Insert metadata ---
  const { error: dbError } = await supabase.from("products").insert({
    uploaded_by: profile.id,
    name,
    description,
    storage_path: storagePath,
    filename: file.name,
    mime_type: file.type || null,
    size_bytes: file.size,
  });

  if (dbError) {
    // Roll back the uploaded object so storage and DB stay in sync
    await supabase.storage.from("products").remove([storagePath]);
    return { ok: false, message: `Database error: ${dbError.message}` };
  }

  revalidatePath("/admin/products");
  revalidatePath("/app/products");
  return { ok: true, message: `"${name}" uploaded successfully.` };
}

// ---------------------------------------------------------------------------
// Delete
// ---------------------------------------------------------------------------
export async function deleteProduct(
  id: string
): Promise<ProductActionState> {
  const profile = await requireUser();
  const supabase = await createSupabaseServerClient();

  // Fetch to verify ownership / admin
  const { data: product } = await supabase
    .from("products")
    .select("uploaded_by, storage_path, name")
    .eq("id", id)
    .maybeSingle();

  if (!product) {
    return { ok: false, message: "Product not found." };
  }

  const isOwner = product.uploaded_by === profile.id;
  const isAdmin = profile.role === "admin";
  if (!isOwner && !isAdmin) {
    return { ok: false, message: "You don't have permission to delete this product." };
  }

  // Remove from storage
  const { error: storageError } = await supabase.storage
    .from("products")
    .remove([product.storage_path]);

  if (storageError) {
    return { ok: false, message: `Storage error: ${storageError.message}` };
  }

  // Remove metadata row
  const { error: dbError } = await supabase
    .from("products")
    .delete()
    .eq("id", id);

  if (dbError) {
    return { ok: false, message: `Database error: ${dbError.message}` };
  }

  revalidatePath("/admin/products");
  revalidatePath("/app/products");
  return { ok: true, message: `"${product.name}" deleted.` };
}

// ---------------------------------------------------------------------------
// Signed URL helper — NOT a server action, just a regular async function
// ---------------------------------------------------------------------------
export async function getProductUrl(
  storagePath: string
): Promise<{ url: string | null; error?: string }> {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.storage
    .from("products")
    .createSignedUrl(storagePath, 3600);

  if (error || !data) {
    return { url: null, error: error?.message ?? "Could not generate URL." };
  }
  return { url: data.signedUrl };
}
