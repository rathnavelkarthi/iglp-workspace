import { render } from "@react-email/render";
import { sendSmtpMail, type SmtpAttachment } from "./smtp";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { InviteEmail } from "@/emails/invite";
import { TaskAssignedEmail } from "@/emails/task-assigned";
import { WeeklyDigestEmail } from "@/emails/weekly-digest";
import { getAppUrl } from "@/lib/url";

/** 
 * Central email sender that logs to email_outbox and uses SMTP.
 */
async function sendEmailCore(params: {
  to: string;
  subject: string;
  react?: React.ReactElement;
  text?: string;
  attachments?: SmtpAttachment[];
  metadata?: any;
}) {
  const supabase = await createSupabaseServerClient();
  
  // 1. Render HTML if react element provided
  let html: string | undefined;
  if (params.react) {
    html = await render(params.react);
  }

  // 2. Log to outbox as pending
  const { data: log, error: logError } = await supabase
    .from("email_outbox")
    .insert({
      to_email: params.to,
      subject: params.subject,
      body_html: html,
      body_text: params.text,
      metadata: params.metadata,
      status: "pending",
    })
    .select("id")
    .single();

  if (logError) {
    console.error("[email] failed to log to outbox:", logError);
  }

  // 3. Send via SMTP
  const result = await sendSmtpMail({
    to: params.to,
    subject: params.subject,
    html,
    text: params.text,
    attachments: params.attachments,
  });

  // 4. Update outbox status
  if (log?.id) {
    await supabase
      .from("email_outbox")
      .update({
        status: result.ok ? "sent" : "failed",
        message_id: result.messageId,
        error: result.error,
        sent_at: result.ok ? new Date().toISOString() : null,
      })
      .eq("id", log.id);
  }

  return result;
}

export async function sendInviteEmail(params: {
  to: string;
  magicLink: string;
  invitedBy?: string;
}) {
  return sendEmailCore({
    to: params.to,
    subject: "You've been invited to IGLP Workspace",
    react: InviteEmail({ magicLink: params.magicLink, invitedBy: params.invitedBy }),
    metadata: { type: "invite" },
  });
}

export async function sendTaskAssignedEmail(params: {
  to: string;
  recipientName?: string | null;
  taskTitle: string;
  taskDescription?: string | null;
  dueDate?: string | null;
  taskId: string;
}) {
  return sendEmailCore({
    to: params.to,
    subject: `New task: ${params.taskTitle}`,
    react: TaskAssignedEmail({
      recipientName: params.recipientName ?? null,
      taskTitle: params.taskTitle,
      taskDescription: params.taskDescription ?? null,
      dueDate: params.dueDate ?? null,
      link: `${getAppUrl()}/app/tasks`,
    }),
    metadata: { type: "task_assigned", taskId: params.taskId },
  });
}

export async function sendWeeklyDigestEmail(params: {
  to: string;
  recipientName?: string | null;
  weekLabel: string;
  totalMinutes: number;
  openTasks: { title: string; status: string; dueDate?: string | null }[];
  completedTasks: number;
}) {
  return sendEmailCore({
    to: params.to,
    subject: `Your week · ${params.weekLabel}`,
    react: WeeklyDigestEmail({
      recipientName: params.recipientName,
      weekLabel: params.weekLabel,
      totalMinutes: params.totalMinutes,
      openTasks: params.openTasks,
      completedTasks: params.completedTasks,
      link: `${getAppUrl()}/app`,
    }),
    metadata: { type: "weekly_digest" },
  });
}

export async function sendDocumentEmail(params: {
  to: string;
  subject: string;
  body: string;
  documentNumber: string;
  attachment: SmtpAttachment;
}) {
  return sendEmailCore({
    to: params.to,
    subject: params.subject,
    text: params.body,
    attachments: [params.attachment],
    metadata: { type: "document", documentNumber: params.documentNumber },
  });
}

export async function sendCertificateEmail(params: {
  to: string;
  subject: string;
  body: string;
  certificateNumber: string;
  attachment: SmtpAttachment;
}) {
  return sendEmailCore({
    to: params.to,
    subject: params.subject,
    text: params.body,
    attachments: [params.attachment],
    metadata: { type: "certificate", certificateNumber: params.certificateNumber },
  });
}
