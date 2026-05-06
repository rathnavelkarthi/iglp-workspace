"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { requireAdmin, requireUser } from "@/lib/auth/session";
import { MAX_ATTACHMENT_BYTES, type MessageKind } from "./types";

/* ---------------------------------------------------------------- */
/* DM / Group creation                                                */
/* ---------------------------------------------------------------- */

export async function createDm(
  otherUserId: string
): Promise<{ conversationId: string; error?: string }> {
  await requireUser();
  const parsed = z.string().uuid().safeParse(otherUserId);
  if (!parsed.success) {
    return { conversationId: "", error: "Invalid user id" };
  }
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.rpc("create_dm", {
    other_uuid: parsed.data,
  });
  if (error || !data) {
    return { conversationId: "", error: error?.message ?? "Failed to create DM" };
  }
  revalidatePath("/app/chat");
  return { conversationId: data as string };
}

export async function createGroup(
  memberIds: string[],
  title: string
): Promise<{ conversationId: string; error?: string }> {
  const me = await requireUser();
  const parsed = z
    .object({
      memberIds: z.array(z.string().uuid()).min(1).max(50),
      title: z.string().trim().min(1, "Title required").max(120),
    })
    .safeParse({ memberIds, title });
  if (!parsed.success) {
    return {
      conversationId: "",
      error: parsed.error.issues[0]?.message ?? "Invalid input",
    };
  }

  // de-dupe + drop self (we add self below)
  const others = Array.from(
    new Set(parsed.data.memberIds.filter((id) => id !== me.id))
  );

  const supabase = await createSupabaseServerClient();

  const { data: convo, error: convoErr } = await supabase
    .from("conversations")
    .insert({
      kind: "group",
      title: parsed.data.title,
      created_by: me.id,
    })
    .select("id")
    .single();

  if (convoErr || !convo) {
    return { conversationId: "", error: convoErr?.message ?? "Failed to create group" };
  }

  const rows = [me.id, ...others].map((user_id) => ({
    conversation_id: convo.id,
    user_id,
  }));
  const { error: memErr } = await supabase
    .from("conversation_members")
    .insert(rows);
  if (memErr) {
    // best-effort cleanup
    await supabase.from("conversations").delete().eq("id", convo.id);
    return { conversationId: "", error: memErr.message };
  }

  revalidatePath("/app/chat");
  return { conversationId: convo.id as string };
}

/* ---------------------------------------------------------------- */
/* Messages                                                           */
/* ---------------------------------------------------------------- */

const SendMessageSchema = z.object({
  conversationId: z.string().uuid(),
  body: z.string().max(8000).default(""),
  attachment: z
    .object({
      path: z.string().min(1),
      name: z.string().min(1).max(200),
      size: z.number().int().nonnegative().max(MAX_ATTACHMENT_BYTES),
      kind: z.enum(["image", "file"]),
    })
    .nullable()
    .optional(),
});

export async function sendMessage(
  conversationId: string,
  body: string,
  attachment?: { path: string; name: string; size: number; kind: "image" | "file" } | null
): Promise<{ messageId: string; error?: string }> {
  const me = await requireUser();
  const parsed = SendMessageSchema.safeParse({
    conversationId,
    body: body ?? "",
    attachment: attachment ?? null,
  });
  if (!parsed.success) {
    return { messageId: "", error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  const trimmedBody = parsed.data.body.trim();
  const att = parsed.data.attachment ?? null;
  if (!trimmedBody && !att) {
    return { messageId: "", error: "Message is empty" };
  }

  const kind: MessageKind = att ? att.kind : "text";

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("messages")
    .insert({
      conversation_id: parsed.data.conversationId,
      sender_id: me.id,
      body: trimmedBody,
      kind,
      attachment_path: att?.path ?? null,
      attachment_name: att?.name ?? null,
      attachment_size: att?.size ?? null,
    })
    .select("id")
    .single();

  if (error || !data) {
    return { messageId: "", error: error?.message ?? "Failed to send" };
  }

  // bump our own last_read_at so the just-sent message doesn't read as unread
  await supabase
    .from("conversation_members")
    .update({ last_read_at: new Date().toISOString() })
    .eq("conversation_id", parsed.data.conversationId)
    .eq("user_id", me.id);

  return { messageId: data.id as string };
}

export async function editMessage(
  messageId: string,
  body: string
): Promise<{ ok: boolean; error?: string }> {
  await requireUser();
  const parsed = z
    .object({
      messageId: z.string().uuid(),
      body: z.string().trim().min(1, "Body required").max(8000),
    })
    .safeParse({ messageId, body });
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid" };
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase
    .from("messages")
    .update({ body: parsed.data.body, edited_at: new Date().toISOString() })
    .eq("id", parsed.data.messageId);

  if (error) return { ok: false, error: error.message };
  return { ok: true };
}

export async function deleteMessage(
  messageId: string
): Promise<{ ok: boolean; error?: string }> {
  await requireUser();
  const parsed = z.string().uuid().safeParse(messageId);
  if (!parsed.success) return { ok: false, error: "Invalid id" };

  const supabase = await createSupabaseServerClient();
  // Soft delete: keep body for admin audit, mark deleted_at.
  const { error } = await supabase
    .from("messages")
    .update({ deleted_at: new Date().toISOString() })
    .eq("id", parsed.data);

  if (error) return { ok: false, error: error.message };
  return { ok: true };
}

/* ---------------------------------------------------------------- */
/* Read receipts                                                      */
/* ---------------------------------------------------------------- */

export async function markRead(conversationId: string): Promise<void> {
  const profile = await requireUser();
  const parsed = z.string().uuid().safeParse(conversationId);
  if (!parsed.success) return;

  const supabase = await createSupabaseServerClient();

  // Skip-for-admin guard: if caller is admin AND not a member, do nothing.
  if (profile.role === "admin") {
    const { data: member } = await supabase
      .from("conversation_members")
      .select("user_id")
      .eq("conversation_id", parsed.data)
      .eq("user_id", profile.id)
      .maybeSingle();
    if (!member) return;
  }

  await supabase
    .from("conversation_members")
    .update({ last_read_at: new Date().toISOString() })
    .eq("conversation_id", parsed.data)
    .eq("user_id", profile.id);
}

/* ---------------------------------------------------------------- */
/* Signed upload URL                                                  */
/* ---------------------------------------------------------------- */

const ALLOWED_MIME_PREFIXES = ["image/", "application/", "text/", "video/", "audio/"];

export async function signUploadUrl(
  conversationId: string,
  filename: string,
  contentType: string,
  size: number
): Promise<{ url: string; path: string; token: string; error?: string }> {
  const me = await requireUser();
  const parsed = z
    .object({
      conversationId: z.string().uuid(),
      filename: z.string().trim().min(1).max(200),
      contentType: z.string().trim().min(1).max(120),
      size: z.number().int().nonnegative().max(MAX_ATTACHMENT_BYTES, "File too large (10MB max)"),
    })
    .safeParse({ conversationId, filename, contentType, size });

  if (!parsed.success) {
    return {
      url: "",
      path: "",
      token: "",
      error: parsed.error.issues[0]?.message ?? "Invalid input",
    };
  }

  if (!ALLOWED_MIME_PREFIXES.some((p) => parsed.data.contentType.startsWith(p))) {
    return { url: "", path: "", token: "", error: "Unsupported file type" };
  }

  const supabase = await createSupabaseServerClient();

  // Verify caller is a member.
  const { data: membership } = await supabase
    .from("conversation_members")
    .select("user_id")
    .eq("conversation_id", parsed.data.conversationId)
    .eq("user_id", me.id)
    .maybeSingle();

  if (!membership) {
    return { url: "", path: "", token: "", error: "Not a member of this conversation" };
  }

  const safeName = parsed.data.filename.replace(/[^\w.\-]+/g, "_").slice(0, 120);
  const path = `${parsed.data.conversationId}/${Date.now()}-${safeName}`;

  const { data, error } = await supabase.storage
    .from("chat-attachments")
    .createSignedUploadUrl(path);

  if (error || !data) {
    return {
      url: "",
      path: "",
      token: "",
      error: error?.message ?? "Failed to sign upload URL",
    };
  }

  return { url: data.signedUrl, path: data.path, token: data.token };
}

export async function signReadUrl(
  storagePath: string
): Promise<{ url: string | null; error?: string }> {
  await requireUser();
  const parsed = z.string().min(1).safeParse(storagePath);
  if (!parsed.success) return { url: null, error: "Invalid path" };

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.storage
    .from("chat-attachments")
    .createSignedUrl(parsed.data, 60 * 5); // 5-min TTL
  if (error || !data) return { url: null, error: error?.message ?? "No URL" };
  return { url: data.signedUrl };
}

/* ---------------------------------------------------------------- */
/* Admin search                                                       */
/* ---------------------------------------------------------------- */

export type AdminSearchHit = {
  conversation_id: string;
  message_id: string;
  snippet: string;
  sender_id: string | null;
  sender_name: string | null;
  created_at: string;
};

export async function searchAllMessages(query: string): Promise<AdminSearchHit[]> {
  await requireAdmin();
  const trimmed = query.trim();
  if (!trimmed) return [];

  const supabase = await createSupabaseServerClient();

  // Use textSearch with websearch config so admin can write natural queries.
  const { data, error } = await supabase
    .from("messages")
    .select(
      "id, conversation_id, body, sender_id, created_at, sender:profiles!messages_sender_id_fkey(id, full_name, email)"
    )
    .textSearch("body_tsv", trimmed, { type: "websearch", config: "english" })
    .is("deleted_at", null)
    .order("created_at", { ascending: false })
    .limit(50);

  if (error || !data) return [];

  type Row = {
    id: string;
    conversation_id: string;
    body: string;
    sender_id: string | null;
    created_at: string;
    sender: { id: string; full_name: string | null; email: string } | null;
  };

  const rows = data as unknown as Row[];

  return rows.map((r) => ({
    conversation_id: r.conversation_id,
    message_id: r.id,
    snippet: snippet(r.body, trimmed),
    sender_id: r.sender_id,
    sender_name: r.sender?.full_name ?? r.sender?.email ?? null,
    created_at: r.created_at,
  }));
}

function snippet(body: string, query: string, ctx = 60): string {
  if (!body) return "";
  const lower = body.toLowerCase();
  const tokens = query.toLowerCase().split(/\s+/).filter(Boolean);
  let idx = -1;
  for (const tok of tokens) {
    const i = lower.indexOf(tok);
    if (i >= 0 && (idx === -1 || i < idx)) idx = i;
  }
  if (idx === -1) return body.slice(0, 160);
  const start = Math.max(0, idx - ctx);
  const end = Math.min(body.length, idx + ctx);
  return (start > 0 ? "…" : "") + body.slice(start, end) + (end < body.length ? "…" : "");
}
