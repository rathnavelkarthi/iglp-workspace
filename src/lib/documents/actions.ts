"use server";

import { z } from "zod";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { requireAdmin } from "@/lib/auth/session";
import { computeLineTotal, computeTotals } from "./totals";
import type {
  AppSettings,
  ClientForDoc,
  DocumentItem,
  DocumentRow,
  DocumentType,
} from "./types";

const TYPES = ["budgetary_quote", "quote", "po", "invoice"] as const;
const STATUSES = [
  "draft",
  "sent",
  "accepted",
  "rejected",
  "paid",
  "void",
] as const;

const ItemSchema = z.object({
  description: z.string().trim().min(1).max(500),
  qty: z.coerce.number().nonnegative(),
  unit: z.string().trim().max(20).optional().or(z.literal("")),
  unit_price: z.coerce.number().nonnegative(),
  tax_rate: z.coerce.number().min(0).max(100).default(0),
});

const DocumentSchema = z.object({
  type: z.enum(TYPES),
  client_id: z.string().uuid(),
  status: z.enum(STATUSES).default("draft"),
  issue_date: z.string().min(1),
  valid_until: z.string().optional().or(z.literal("")),
  notes: z.string().max(4000).optional().or(z.literal("")),
  terms: z.string().max(4000).optional().or(z.literal("")),
  parent_id: z.string().uuid().optional().or(z.literal("")),
  items: z.array(ItemSchema).min(1, "Add at least one line item"),
});

export type DocumentActionState = {
  ok: boolean;
  message: string;
  documentId?: string;
};

function parseItemsFromForm(formData: FormData) {
  const descs = formData.getAll("item_description") as string[];
  const qtys = formData.getAll("item_qty") as string[];
  const units = formData.getAll("item_unit") as string[];
  const prices = formData.getAll("item_unit_price") as string[];
  const taxes = formData.getAll("item_tax_rate") as string[];
  const items: Array<z.infer<typeof ItemSchema>> = [];
  for (let i = 0; i < descs.length; i++) {
    if (!descs[i]?.trim()) continue;
    items.push({
      description: descs[i],
      qty: Number(qtys[i] ?? 0),
      unit: units[i] ?? "",
      unit_price: Number(prices[i] ?? 0),
      tax_rate: Number(taxes[i] ?? 0),
    });
  }
  return items;
}

export async function createDocument(
  _prev: DocumentActionState | null,
  formData: FormData
): Promise<DocumentActionState> {
  const admin = await requireAdmin();

  const parsed = DocumentSchema.safeParse({
    type: formData.get("type"),
    client_id: formData.get("client_id"),
    status: formData.get("status") ?? "draft",
    issue_date: formData.get("issue_date"),
    valid_until: formData.get("valid_until") ?? "",
    notes: formData.get("notes") ?? "",
    terms: formData.get("terms") ?? "",
    parent_id: formData.get("parent_id") ?? "",
    items: parseItemsFromForm(formData),
  });

  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "Invalid input",
    };
  }

  const supabase = await createSupabaseServerClient();

  // 1. allocate number
  const { data: numRes, error: numErr } = await supabase.rpc(
    "allocate_document_number",
    { p_type: parsed.data.type }
  );
  if (numErr) return { ok: false, message: numErr.message };

  const itemsWithTotals = parsed.data.items.map((it, i) => ({
    position: i,
    description: it.description,
    qty: it.qty,
    unit: it.unit || null,
    unit_price: it.unit_price,
    tax_rate: it.tax_rate,
    line_total: computeLineTotal({ qty: it.qty, unit_price: it.unit_price }),
  }));
  const totals = computeTotals(
    itemsWithTotals.map((i) => ({
      ...i,
      unit: i.unit ?? null,
    })) as DocumentItem[]
  );

  // 2. insert document
  const { data: doc, error: docErr } = await supabase
    .from("documents")
    .insert({
      type: parsed.data.type,
      number: numRes as string,
      client_id: parsed.data.client_id,
      status: parsed.data.status,
      issue_date: parsed.data.issue_date,
      valid_until: parsed.data.valid_until || null,
      notes: parsed.data.notes || null,
      terms: parsed.data.terms || null,
      parent_id: parsed.data.parent_id || null,
      created_by: admin.id,
      ...totals,
    })
    .select("id")
    .single();
  if (docErr) return { ok: false, message: docErr.message };

  // 3. insert items
  const { error: itemsErr } = await supabase
    .from("document_items")
    .insert(itemsWithTotals.map((it) => ({ ...it, document_id: doc.id })));
  if (itemsErr) return { ok: false, message: itemsErr.message };

  revalidatePath("/admin/documents");
  redirect(`/admin/documents/${doc.id}`);
}

export async function updateDocument(
  id: string,
  _prev: DocumentActionState | null,
  formData: FormData
): Promise<DocumentActionState> {
  await requireAdmin();

  const parsed = DocumentSchema.partial({ type: true }).safeParse({
    type: formData.get("type") ?? "quote",
    client_id: formData.get("client_id"),
    status: formData.get("status") ?? "draft",
    issue_date: formData.get("issue_date"),
    valid_until: formData.get("valid_until") ?? "",
    notes: formData.get("notes") ?? "",
    terms: formData.get("terms") ?? "",
    parent_id: formData.get("parent_id") ?? "",
    items: parseItemsFromForm(formData),
  });

  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "Invalid input",
    };
  }

  const supabase = await createSupabaseServerClient();

  const itemsWithTotals = parsed.data.items!.map((it, i) => ({
    position: i,
    description: it.description,
    qty: it.qty,
    unit: it.unit || null,
    unit_price: it.unit_price,
    tax_rate: it.tax_rate,
    line_total: computeLineTotal({ qty: it.qty, unit_price: it.unit_price }),
  }));
  const totals = computeTotals(
    itemsWithTotals.map((i) => ({ ...i, unit: i.unit ?? null })) as DocumentItem[]
  );

  const { error: docErr } = await supabase
    .from("documents")
    .update({
      client_id: parsed.data.client_id,
      status: parsed.data.status,
      issue_date: parsed.data.issue_date,
      valid_until: parsed.data.valid_until || null,
      notes: parsed.data.notes || null,
      terms: parsed.data.terms || null,
      parent_id: parsed.data.parent_id || null,
      ...totals,
    })
    .eq("id", id);
  if (docErr) return { ok: false, message: docErr.message };

  // Replace items wholesale (simpler than diffing)
  await supabase.from("document_items").delete().eq("document_id", id);
  const { error: itemsErr } = await supabase
    .from("document_items")
    .insert(itemsWithTotals.map((it) => ({ ...it, document_id: id })));
  if (itemsErr) return { ok: false, message: itemsErr.message };

  revalidatePath("/admin/documents");
  revalidatePath(`/admin/documents/${id}`);
  return { ok: true, message: "Saved." };
}

export async function setDocumentStatus(
  id: string,
  status: (typeof STATUSES)[number]
) {
  await requireAdmin();
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase
    .from("documents")
    .update({ status })
    .eq("id", id);
  if (error) throw new Error(error.message);
  revalidatePath(`/admin/documents/${id}`);
  revalidatePath("/admin/documents");
}

export async function deleteDocument(id: string) {
  await requireAdmin();
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.from("documents").delete().eq("id", id);
  if (error) throw new Error(error.message);
  revalidatePath("/admin/documents");
  redirect("/admin/documents");
}

/** Convert a quote → PO, quote → invoice, or budgetary → quote, copying line items. */
export async function convertDocument(
  sourceId: string,
  targetType: DocumentType
) {
  const admin = await requireAdmin();
  const supabase = await createSupabaseServerClient();

  const { data: src, error: srcErr } = await supabase
    .from("documents")
    .select("*, items:document_items(*)")
    .eq("id", sourceId)
    .single();
  if (srcErr || !src) throw new Error(srcErr?.message ?? "Source not found");

  const { data: numRes, error: numErr } = await supabase.rpc(
    "allocate_document_number",
    { p_type: targetType }
  );
  if (numErr) throw new Error(numErr.message);

  const { data: doc, error: docErr } = await supabase
    .from("documents")
    .insert({
      type: targetType,
      number: numRes as string,
      client_id: src.client_id,
      status: "draft",
      issue_date: new Date().toISOString().slice(0, 10),
      valid_until: src.valid_until,
      notes: src.notes,
      terms: src.terms,
      parent_id: src.id,
      subtotal: src.subtotal,
      tax_total: src.tax_total,
      grand_total: src.grand_total,
      created_by: admin.id,
    })
    .select("id")
    .single();
  if (docErr) throw new Error(docErr.message);

  const items = (src.items ?? []).map((it: DocumentItem) => ({
    document_id: doc.id,
    position: it.position,
    description: it.description,
    qty: it.qty,
    unit: it.unit,
    unit_price: it.unit_price,
    tax_rate: it.tax_rate,
    line_total: it.line_total,
  }));
  if (items.length > 0) {
    const { error: itemsErr } = await supabase
      .from("document_items")
      .insert(items);
    if (itemsErr) throw new Error(itemsErr.message);
  }

  revalidatePath("/admin/documents");
  redirect(`/admin/documents/${doc.id}`);
}

// ----------------------- Email send -----------------------

export async function emailDocument(
  id: string,
  toEmail: string,
  subject: string,
  body: string
) {
  const admin = await requireAdmin();
  const supabase = await createSupabaseServerClient();

  const [{ data: doc }, { data: items }, { data: settingsRow }] = await Promise.all(
    [
      supabase.from("documents").select("*").eq("id", id).single(),
      supabase
        .from("document_items")
        .select("*")
        .eq("document_id", id)
        .order("position"),
      supabase.from("app_settings").select("*").limit(1).single(),
    ]
  );
  if (!doc) throw new Error("Document not found");
  const { data: client } = await supabase
    .from("clients")
    .select("id, company_name, contact_name, email, phone, address, gstin")
    .eq("id", doc.client_id)
    .single();
  if (!client) throw new Error("Client not found");

  const { renderDocumentPdf } = await import("./pdf/render");
  const buffer = await renderDocumentPdf({
    document: doc as DocumentRow,
    items: (items ?? []) as DocumentItem[],
    client: client as ClientForDoc,
    settings: settingsRow as AppSettings,
  });

  const { sendSmtpMail } = await import("@/lib/email/smtp");
  const result = await sendSmtpMail({
    to: toEmail,
    subject,
    text: body,
    attachments: [
      {
        filename: `${doc.number}.pdf`,
        content: buffer,
        contentType: "application/pdf",
      },
    ],
  });

  await supabase.from("document_emails").insert({
    document_id: id,
    to_email: toEmail,
    subject,
    message_id: result.messageId ?? null,
    error: result.ok ? null : result.error ?? "Unknown error",
    sent_by: admin.id,
  });

  if (!result.ok) throw new Error(result.error ?? "Email send failed");

  // bump status to sent if it was draft
  if (doc.status === "draft") {
    await supabase.from("documents").update({ status: "sent" }).eq("id", id);
  }

  revalidatePath(`/admin/documents/${id}`);
}

// ----------------------- App settings -----------------------

const SettingsSchema = z.object({
  company_name: z.string().trim().min(1).max(160),
  company_address: z.string().max(500).optional().or(z.literal("")),
  company_email: z.string().email().optional().or(z.literal("")),
  company_phone: z.string().max(40).optional().or(z.literal("")),
  company_website: z.string().max(200).optional().or(z.literal("")),
  gstin: z.string().max(20).optional().or(z.literal("")),
  pan: z.string().max(20).optional().or(z.literal("")),
  bank_name: z.string().max(120).optional().or(z.literal("")),
  bank_account_no: z.string().max(40).optional().or(z.literal("")),
  bank_ifsc: z.string().max(20).optional().or(z.literal("")),
  bank_branch: z.string().max(120).optional().or(z.literal("")),
  default_terms_quote: z.string().max(2000).optional().or(z.literal("")),
  default_terms_invoice: z.string().max(2000).optional().or(z.literal("")),
  default_terms_po: z.string().max(2000).optional().or(z.literal("")),
  default_terms_budgetary_quote: z.string().max(2000).optional().or(z.literal("")),
  signature_name: z.string().max(120).optional().or(z.literal("")),
  signature_designation: z.string().max(120).optional().or(z.literal("")),
});

export async function updateAppSettings(
  _prev: { ok: boolean; message: string } | null,
  formData: FormData
): Promise<{ ok: boolean; message: string }> {
  await requireAdmin();
  const obj: Record<string, string> = {};
  for (const [k, v] of formData.entries()) {
    if (typeof v === "string") obj[k] = v;
  }
  const parsed = SettingsSchema.safeParse(obj);
  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "Invalid input",
    };
  }
  const supabase = await createSupabaseServerClient();
  const cleaned: Record<string, string | null> = {};
  for (const [k, v] of Object.entries(parsed.data)) {
    cleaned[k] = v === "" ? null : (v as string);
  }
  cleaned.company_name = parsed.data.company_name;
  const { error } = await supabase
    .from("app_settings")
    .update(cleaned)
    .eq("id", true);
  if (error) return { ok: false, message: error.message };
  revalidatePath("/admin/settings");
  return { ok: true, message: "Settings saved." };
}
