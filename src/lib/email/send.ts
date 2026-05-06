import { getResend, getFromAddress, appUrl } from "./resend";
import { InviteEmail } from "@/emails/invite";
import { TaskAssignedEmail } from "@/emails/task-assigned";
import { WeeklyDigestEmail } from "@/emails/weekly-digest";

/** Best-effort email send. Logs + swallows errors so app flows don't break. */
async function safeSend<T>(op: () => Promise<T>): Promise<{ ok: boolean; error?: string }> {
  try {
    await op();
    return { ok: true };
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    console.error("[email] send failed:", msg);
    return { ok: false, error: msg };
  }
}

export async function sendInviteEmail(params: {
  to: string;
  magicLink: string;
  invitedBy?: string;
}) {
  return safeSend(async () => {
    const resend = getResend();
    await resend.emails.send({
      from: getFromAddress(),
      to: params.to,
      subject: "You've been invited to IGLP Workspace",
      react: InviteEmail({ magicLink: params.magicLink, invitedBy: params.invitedBy }),
    });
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
  return safeSend(async () => {
    const resend = getResend();
    await resend.emails.send({
      from: getFromAddress(),
      to: params.to,
      subject: `New task: ${params.taskTitle}`,
      react: TaskAssignedEmail({
        recipientName: params.recipientName ?? null,
        taskTitle: params.taskTitle,
        taskDescription: params.taskDescription ?? null,
        dueDate: params.dueDate ?? null,
        link: `${appUrl()}/app/tasks`,
      }),
    });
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
  return safeSend(async () => {
    const resend = getResend();
    await resend.emails.send({
      from: getFromAddress(),
      to: params.to,
      subject: `Your week · ${params.weekLabel}`,
      react: WeeklyDigestEmail({
        recipientName: params.recipientName,
        weekLabel: params.weekLabel,
        totalMinutes: params.totalMinutes,
        openTasks: params.openTasks,
        completedTasks: params.completedTasks,
        link: `${appUrl()}/app`,
      }),
    });
  });
}
