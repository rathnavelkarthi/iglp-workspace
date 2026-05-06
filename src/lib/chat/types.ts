// Chat domain types — see docs/superpowers/specs/2026-05-06-internal-chat-design.md

export type ConversationKind = "dm" | "group";
export type MessageKind = "text" | "image" | "file";

export type Conversation = {
  id: string;
  kind: ConversationKind;
  title: string | null;
  created_by: string | null;
  created_at: string;
  last_message_at: string;
};

export type ConversationMember = {
  conversation_id: string;
  user_id: string;
  joined_at: string;
  last_read_at: string;
};

export type Message = {
  id: string;
  conversation_id: string;
  sender_id: string | null;
  body: string;
  kind: MessageKind;
  attachment_path: string | null;
  attachment_name: string | null;
  attachment_size: number | null;
  created_at: string;
  edited_at: string | null;
  deleted_at: string | null;
};

export type ChatProfile = {
  id: string;
  full_name: string | null;
  email: string;
  avatar_url: string | null;
  department: string | null;
  role: "admin" | "employee";
};

export type ConversationListItem = {
  conversation: Conversation;
  members: ChatProfile[];
  last_message: Pick<Message, "id" | "body" | "kind" | "created_at" | "sender_id" | "deleted_at"> | null;
  unread: boolean;
  last_read_at: string;
};

export type MessageWithSender = Message & {
  sender: ChatProfile | null;
};

export const MAX_ATTACHMENT_BYTES = 10 * 1024 * 1024; // 10 MB

export type ChatActionState = { ok: boolean; message: string };
