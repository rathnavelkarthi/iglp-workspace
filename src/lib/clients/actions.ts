"use server";

import { z } from "zod";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { requireAdmin } from "@/lib/auth/session";

const CLIENT_STATUS = [
  "lead",
  "contacted",
  "onboarded",
  "converted",
  "dormant",
] as const;

const ClientSchema = z.object({
  company_name: z.string().trim().min(1, "Company name is required").max(160),
  contact_name: z.string().trim().max(120).optional().or(z.literal("")),
  email: z
    .string()
    .trim()
    .toLowerCase()
    .email("Enter a valid email")
    .optional()
    .or(z.literal("")),
  phone: z.string().trim().max(40).optional().or(z.literal("")),
  website: z.string().trim().max(200).optional().or(z.literal("")),
  address: z.string().trim().max(500).optional().or(z.literal("")),
  gstin: z.string().trim().max(20).optional().or(z.literal("")),
  status: z.enum(CLIENT_STATUS).default("lead"),
  source: z.string().trim().max(80).optional().or(z.literal("")),
  notes: z.string().trim().max(2000).optional().or(z.literal("")),
  owner_id: z.string().uuid().optional().or(z.literal("")),
});

export type ClientActionState = {
  ok: boolean;
  message: string;
  fieldErrors?: Record<string, string>;
};

function clean(input: unknown): Record<string, unknown> {
  const obj = input as Record<string, unknown>;
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(obj)) {
    if (v === "" || v === undefined) continue;
    out[k] = v;
  }
  return out;
}

export async function createClient(
  _prev: ClientActionState | null,
  formData: FormData
): Promise<ClientActionState> {
  const admin = await requireAdmin();

  const parsed = ClientSchema.safeParse({
    company_name: formData.get("company_name") ?? "",
    contact_name: formData.get("contact_name") ?? "",
    email: formData.get("email") ?? "",
    phone: formData.get("phone") ?? "",
    website: formData.get("website") ?? "",
    address: formData.get("address") ?? "",
    gstin: formData.get("gstin") ?? "",
    status: (formData.get("status") ?? "lead") as string,
    source: formData.get("source") ?? "",
    notes: formData.get("notes") ?? "",
    owner_id: formData.get("owner_id") ?? "",
  });

  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "Invalid input",
    };
  }

  const supabase = await createSupabaseServerClient();
  const payload = clean(parsed.data);
  const { data, error } = await supabase
    .from("clients")
    .insert({ ...payload, created_by: admin.id })
    .select("id")
    .single();

  if (error) return { ok: false, message: error.message };

  revalidatePath("/admin/clients");
  redirect(`/admin/clients/${data.id}`);
}

export async function updateClient(
  id: string,
  _prev: ClientActionState | null,
  formData: FormData
): Promise<ClientActionState> {
  await requireAdmin();

  const parsed = ClientSchema.safeParse({
    company_name: formData.get("company_name") ?? "",
    contact_name: formData.get("contact_name") ?? "",
    email: formData.get("email") ?? "",
    phone: formData.get("phone") ?? "",
    website: formData.get("website") ?? "",
    address: formData.get("address") ?? "",
    gstin: formData.get("gstin") ?? "",
    status: (formData.get("status") ?? "lead") as string,
    source: formData.get("source") ?? "",
    notes: formData.get("notes") ?? "",
    owner_id: formData.get("owner_id") ?? "",
  });

  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "Invalid input",
    };
  }

  const supabase = await createSupabaseServerClient();
  const payload = clean(parsed.data);
  const { error } = await supabase.from("clients").update(payload).eq("id", id);
  if (error) return { ok: false, message: error.message };

  revalidatePath("/admin/clients");
  revalidatePath(`/admin/clients/${id}`);
  return { ok: true, message: "Saved." };
}

export async function deleteClient(id: string) {
  await requireAdmin();
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.from("clients").delete().eq("id", id);
  if (error) throw new Error(error.message);
  revalidatePath("/admin/clients");
  redirect("/admin/clients");
}

// ----------------------- Notes -----------------------

const NoteSchema = z.object({
  body: z.string().trim().min(1, "Note cannot be empty").max(2000),
});

export async function addClientNote(
  clientId: string,
  _prev: ClientActionState | null,
  formData: FormData
): Promise<ClientActionState> {
  const admin = await requireAdmin();
  const parsed = NoteSchema.safeParse({ body: formData.get("body") ?? "" });
  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "Invalid input",
    };
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.from("client_notes").insert({
    client_id: clientId,
    author_id: admin.id,
    body: parsed.data.body,
  });
  if (error) return { ok: false, message: error.message };

  revalidatePath(`/admin/clients/${clientId}`);
  return { ok: true, message: "Note added." };
}

// ----------------------- Contacts -----------------------

const ContactSchema = z.object({
  name: z.string().trim().min(1).max(120),
  role: z.string().trim().max(80).optional().or(z.literal("")),
  email: z.string().trim().toLowerCase().email().optional().or(z.literal("")),
  phone: z.string().trim().max(40).optional().or(z.literal("")),
  is_primary: z.coerce.boolean().default(false),
});

export async function addClientContact(
  clientId: string,
  _prev: ClientActionState | null,
  formData: FormData
): Promise<ClientActionState> {
  await requireAdmin();
  const parsed = ContactSchema.safeParse({
    name: formData.get("name") ?? "",
    role: formData.get("role") ?? "",
    email: formData.get("email") ?? "",
    phone: formData.get("phone") ?? "",
    is_primary: formData.get("is_primary") === "on",
  });
  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "Invalid input",
    };
  }

  const supabase = await createSupabaseServerClient();
  const payload = clean(parsed.data);
  const { error } = await supabase
    .from("client_contacts")
    .insert({ client_id: clientId, ...payload });
  if (error) return { ok: false, message: error.message };

  revalidatePath(`/admin/clients/${clientId}`);
  return { ok: true, message: "Contact added." };
}

export async function deleteClientContact(clientId: string, contactId: string) {
  await requireAdmin();
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase
    .from("client_contacts")
    .delete()
    .eq("id", contactId);
  if (error) throw new Error(error.message);
  revalidatePath(`/admin/clients/${clientId}`);
}

// ----------------------- Follow-ups -----------------------

const FollowupSchema = z.object({
  title: z.string().trim().min(1).max(160),
  body: z.string().trim().max(1000).optional().or(z.literal("")),
  due_at: z.string().min(1, "Due date is required"),
  assigned_to: z.string().uuid().optional().or(z.literal("")),
});

export async function createFollowup(
  clientId: string,
  _prev: ClientActionState | null,
  formData: FormData
): Promise<ClientActionState> {
  const admin = await requireAdmin();
  const parsed = FollowupSchema.safeParse({
    title: formData.get("title") ?? "",
    body: formData.get("body") ?? "",
    due_at: formData.get("due_at") ?? "",
    assigned_to: formData.get("assigned_to") ?? "",
  });
  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "Invalid input",
    };
  }

  const supabase = await createSupabaseServerClient();
  const payload = clean(parsed.data);
  const { error } = await supabase.from("client_followups").insert({
    client_id: clientId,
    created_by: admin.id,
    ...payload,
  });
  if (error) return { ok: false, message: error.message };

  revalidatePath(`/admin/clients/${clientId}`);
  revalidatePath("/admin");
  return { ok: true, message: "Follow-up scheduled." };
}

export async function completeFollowup(clientId: string, followupId: string) {
  await requireAdmin();
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase
    .from("client_followups")
    .update({ status: "done" })
    .eq("id", followupId);
  if (error) throw new Error(error.message);
  revalidatePath(`/admin/clients/${clientId}`);
  revalidatePath("/admin");
}

export async function snoozeFollowup(
  clientId: string,
  followupId: string,
  newDueAt: string
) {
  await requireAdmin();
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase
    .from("client_followups")
    .update({ status: "open", due_at: newDueAt })
    .eq("id", followupId);
  if (error) throw new Error(error.message);
  revalidatePath(`/admin/clients/${clientId}`);
  revalidatePath("/admin");
}
