"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import {
  createSupabaseServerClient,
  createSupabaseAdminClient,
} from "@/lib/supabase/server";
import { requireAdmin, requireUser } from "@/lib/auth/session";
import { parseReceipt, type ReceiptExtraction } from "./ocr";
import type { ExpenseStatus } from "./types";

const RECEIPT_MIME = new Set([
  "application/pdf",
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/heic",
]);
const MAX_RECEIPT_BYTES = 10 * 1024 * 1024; // 10MB

const CategoryEnum = z.enum([
  "travel",
  "meals",
  "software",
  "hardware",
  "office_supplies",
  "marketing",
  "training",
  "utilities",
  "other",
]);

const StatusEnum = z.enum(["pending", "approved", "rejected", "reimbursed"]);

const CreateExpenseSchema = z.object({
  amount: z
    .string()
    .trim()
    .min(1, "Amount required")
    .refine(
      (v) => !Number.isNaN(Number(v)) && Number(v) >= 0,
      "Invalid amount",
    ),
  currency: z.string().trim().min(1).max(8).default("INR"),
  category: CategoryEnum.default("other"),
  description: z.string().trim().min(1, "Description required").max(500),
  expense_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Invalid date"),
  project_tag: z.string().trim().max(80).optional().or(z.literal("")),
});

export type ExpenseState = { ok: boolean; message: string };

type ReceiptInfo = {
  path: string;
  filename: string;
  mime: string;
  extracted_data: ReceiptExtraction | null;
  extracted_text: string | null;
};

// Accept both the anon (server) client and the service-role (admin) client —
// they are structurally identical since both call createServerClient from @supabase/ssr.
type AnySupabaseClient = Awaited<ReturnType<typeof createSupabaseServerClient>>;

async function uploadReceipt(
  supabase: AnySupabaseClient,
  userId: string,
  receipt: File,
): Promise<ReceiptInfo | { error: string }> {
  if (receipt.size > MAX_RECEIPT_BYTES) {
    return { error: "Receipt too large (10MB max)." };
  }
  if (receipt.type && !RECEIPT_MIME.has(receipt.type)) {
    return { error: `Receipt type not allowed: ${receipt.type}` };
  }
  const mime = receipt.type || "application/octet-stream";
  const bytes = new Uint8Array(await receipt.arrayBuffer());

  const safeName = receipt.name.replace(/[^\w.\-]+/g, "_");
  const storagePath = `${userId}/${Date.now()}-${safeName}`;
  const { error } = await supabase.storage
    .from("receipts")
    .upload(storagePath, bytes, {
      contentType: mime,
      upsert: false,
    });
  if (error) return { error: error.message };

  // Run OCR (best-effort; never fail the upload if Gemini is down).
  let ocr: { data: ReceiptExtraction; raw_text: string } | null = null;
  try {
    if (mime !== "application/pdf") {
      ocr = await parseReceipt(bytes, mime);
    } else {
      ocr = await parseReceipt(bytes, mime);
    }
  } catch (err) {
    console.error("[expenses] OCR failed:", err);
  }

  return {
    path: storagePath,
    filename: receipt.name,
    mime,
    extracted_data: ocr?.data ?? null,
    extracted_text: ocr?.raw_text ?? null,
  };
}

/* ------------------------------------------------------------------ */
/* Employee: submit a new expense                                       */
/* ------------------------------------------------------------------ */
export async function createExpense(
  _prev: ExpenseState | null,
  formData: FormData,
): Promise<ExpenseState> {
  const profile = await requireUser();
  const parsed = CreateExpenseSchema.safeParse({
    amount: formData.get("amount") ?? "",
    currency: formData.get("currency") ?? "INR",
    category: (formData.get("category") ?? "other") as string,
    description: formData.get("description") ?? "",
    expense_date: formData.get("expense_date") ?? "",
    project_tag: formData.get("project_tag") ?? "",
  });
  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "Invalid input",
    };
  }

  const supabase = await createSupabaseServerClient();

  let receiptInfo: ReceiptInfo | null = null;
  const receipt = formData.get("receipt");
  if (receipt instanceof File && receipt.size > 0) {
    const result = await uploadReceipt(supabase, profile.id, receipt);
    if ("error" in result) return { ok: false, message: result.error };
    receiptInfo = result;
  }

  const { error } = await supabase.from("expenses").insert({
    user_id: profile.id,
    amount: Number(parsed.data.amount),
    currency: parsed.data.currency,
    category: parsed.data.category,
    description: parsed.data.description,
    expense_date: parsed.data.expense_date,
    project_tag: parsed.data.project_tag || null,
    receipt_path: receiptInfo?.path ?? null,
    receipt_filename: receiptInfo?.filename ?? null,
    receipt_mime: receiptInfo?.mime ?? null,
    extracted_data: receiptInfo?.extracted_data ?? null,
    extracted_text: receiptInfo?.extracted_text ?? null,
  });

  if (error) {
    if (receiptInfo) {
      await supabase.storage.from("receipts").remove([receiptInfo.path]);
    }
    return { ok: false, message: error.message };
  }

  revalidatePath("/app/expenses");
  revalidatePath("/admin/expenses");
  return { ok: true, message: "Expense submitted." };
}

/* ------------------------------------------------------------------ */
/* Admin: add expense on behalf of any employee                         */
/* ------------------------------------------------------------------ */
const AdminCreateExpenseSchema = z.object({
  user_id: z.string().uuid("Pick an employee"),
  amount: z
    .string()
    .trim()
    .min(1, "Amount required")
    .refine(
      (v) => !Number.isNaN(Number(v)) && Number(v) >= 0,
      "Invalid amount",
    ),
  currency: z.string().trim().min(1).max(8).default("INR"),
  category: CategoryEnum.default("other"),
  description: z.string().trim().min(1, "Description required").max(500),
  expense_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Invalid date"),
  project_tag: z.string().trim().max(80).optional().or(z.literal("")),
  status: StatusEnum.default("pending"),
});

export async function adminCreateExpense(
  _prev: ExpenseState | null,
  formData: FormData,
): Promise<ExpenseState> {
  // requireAdmin() verifies the caller is a real active admin at the app layer.
  // We then use the service-role client for DB/storage so RLS never blocks
  // admin operations (e.g. inserting an expense for a different employee).
  const admin = await requireAdmin();
  const parsed = AdminCreateExpenseSchema.safeParse({
    user_id: formData.get("user_id") ?? "",
    amount: formData.get("amount") ?? "",
    currency: formData.get("currency") ?? "INR",
    category: (formData.get("category") ?? "other") as string,
    description: formData.get("description") ?? "",
    expense_date: formData.get("expense_date") ?? "",
    project_tag: formData.get("project_tag") ?? "",
    status: (formData.get("status") ?? "pending") as string,
  });
  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "Invalid input",
    };
  }

  // Service-role client: bypasses RLS for all admin writes.
  const adminDb = createSupabaseAdminClient() as unknown as AnySupabaseClient;

  let receiptInfo: ReceiptInfo | null = null;
  const receipt = formData.get("receipt");
  if (receipt instanceof File && receipt.size > 0) {
    const result = await uploadReceipt(adminDb, parsed.data.user_id, receipt);
    if ("error" in result) return { ok: false, message: result.error };
    receiptInfo = result;
  }

  const { error } = await adminDb.from("expenses").insert({
    user_id: parsed.data.user_id,
    amount: Number(parsed.data.amount),
    currency: parsed.data.currency,
    category: parsed.data.category,
    description: parsed.data.description,
    expense_date: parsed.data.expense_date,
    project_tag: parsed.data.project_tag || null,
    receipt_path: receiptInfo?.path ?? null,
    receipt_filename: receiptInfo?.filename ?? null,
    receipt_mime: receiptInfo?.mime ?? null,
    extracted_data: receiptInfo?.extracted_data ?? null,
    extracted_text: receiptInfo?.extracted_text ?? null,
    status: parsed.data.status,
    reviewed_by: parsed.data.status !== "pending" ? admin.id : null,
  });

  if (error) {
    if (receiptInfo) {
      await adminDb.storage.from("receipts").remove([receiptInfo.path]);
    }
    return { ok: false, message: error.message };
  }

  revalidatePath("/admin/expenses");
  revalidatePath("/app/expenses");
  return { ok: true, message: "Expense added." };
}

/* ------------------------------------------------------------------ */
/* Admin: full edit (any field, any status)                             */
/* ------------------------------------------------------------------ */
const UpdateExpenseSchema = z.object({
  id: z.string().uuid(),
  amount: z
    .string()
    .trim()
    .min(1)
    .refine(
      (v) => !Number.isNaN(Number(v)) && Number(v) >= 0,
      "Invalid amount",
    ),
  currency: z.string().trim().min(1).max(8),
  category: CategoryEnum,
  description: z.string().trim().min(1).max(500),
  expense_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  project_tag: z.string().trim().max(80).optional().or(z.literal("")),
  status: StatusEnum,
  review_note: z.string().trim().max(500).optional().or(z.literal("")),
});

export async function updateExpense(
  _prev: ExpenseState | null,
  formData: FormData,
): Promise<ExpenseState> {
  // Service-role client so admin updates are never blocked by RLS.
  const admin = await requireAdmin();
  const parsed = UpdateExpenseSchema.safeParse({
    id: formData.get("id") ?? "",
    amount: formData.get("amount") ?? "",
    currency: formData.get("currency") ?? "INR",
    category: (formData.get("category") ?? "other") as string,
    description: formData.get("description") ?? "",
    expense_date: formData.get("expense_date") ?? "",
    project_tag: formData.get("project_tag") ?? "",
    status: (formData.get("status") ?? "pending") as string,
    review_note: formData.get("review_note") ?? "",
  });
  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "Invalid input",
    };
  }

  const adminDb = createSupabaseAdminClient() as unknown as AnySupabaseClient;
  const { error } = await adminDb
    .from("expenses")
    .update({
      amount: Number(parsed.data.amount),
      currency: parsed.data.currency,
      category: parsed.data.category,
      description: parsed.data.description,
      expense_date: parsed.data.expense_date,
      project_tag: parsed.data.project_tag || null,
      status: parsed.data.status,
      review_note: parsed.data.review_note || null,
      reviewed_by: admin.id,
    })
    .eq("id", parsed.data.id);

  if (error) return { ok: false, message: error.message };

  revalidatePath("/admin/expenses");
  revalidatePath("/app/expenses");
  return { ok: true, message: "Expense updated." };
}

/* ------------------------------------------------------------------ */
/* Admin: quick status change                                           */
/* ------------------------------------------------------------------ */
export async function setExpenseStatus(
  id: string,
  status: ExpenseStatus,
  note?: string,
): Promise<ExpenseState> {
  const admin = await requireAdmin();
  const parsed = z
    .object({ id: z.string().uuid(), status: StatusEnum })
    .safeParse({ id, status });
  if (!parsed.success) return { ok: false, message: "Invalid" };

  const adminDb = createSupabaseAdminClient() as unknown as AnySupabaseClient;
  const { error } = await adminDb
    .from("expenses")
    .update({
      status: parsed.data.status,
      reviewed_by: admin.id,
      review_note: note?.trim() || null,
    })
    .eq("id", parsed.data.id);

  if (error) return { ok: false, message: error.message };

  revalidatePath("/admin/expenses");
  revalidatePath("/app/expenses");
  return { ok: true, message: "Status updated." };
}

/* ------------------------------------------------------------------ */
/* Delete (own pending or admin)                                        */
/* ------------------------------------------------------------------ */
export async function deleteExpense(id: string): Promise<ExpenseState> {
  const profile = await requireUser();
  // Use anon client so RLS enforces own-pending-or-admin delete rule.
  const supabase = await createSupabaseServerClient();
  const { data: row } = await supabase
    .from("expenses")
    .select("receipt_path, user_id, status")
    .eq("id", id)
    .maybeSingle();

  if (row?.receipt_path) {
    // Use admin client for storage removal so admins can delete any receipt.
    const adminDb = createSupabaseAdminClient() as unknown as AnySupabaseClient;
    await adminDb.storage.from("receipts").remove([row.receipt_path]);
  }

  const { error } = await supabase.from("expenses").delete().eq("id", id);
  if (error) return { ok: false, message: error.message };

  revalidatePath("/admin/expenses");
  revalidatePath("/app/expenses");
  return { ok: true, message: "Deleted." };
}

/* ------------------------------------------------------------------ */
/* Signed URL for a receipt                                             */
/* ------------------------------------------------------------------ */
export async function getReceiptUrl(
  storagePath: string,
): Promise<{ url: string | null; error?: string }> {
  await requireUser();
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.storage
    .from("receipts")
    .createSignedUrl(storagePath, 60);
  if (error || !data) return { url: null, error: error?.message ?? "No URL" };
  return { url: data.signedUrl };
}
