import nodemailer, { type Transporter } from "nodemailer";

let transporter: Transporter | null = null;

export function getSmtpTransport(): Transporter {
  if (transporter) return transporter;
  const host = process.env.SMTP_HOST;
  const port = Number(process.env.SMTP_PORT ?? "465");
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;
  if (!host || !user || !pass) {
    throw new Error(
      "SMTP not configured. Set SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS in env."
    );
  }
  transporter = nodemailer.createTransport({
    host,
    port,
    secure: port === 465,
    auth: { user, pass },
  });
  return transporter;
}

export function getSmtpFrom(): string {
  return (
    process.env.SMTP_FROM ||
    process.env.SMTP_USER ||
    "INTERNNATIONAL GARUDAS <internal@internnationalgarudas.com>"
  );
}

export type SmtpAttachment = {
  filename: string;
  content: Buffer;
  contentType?: string;
};

export async function sendSmtpMail(params: {
  to: string;
  subject: string;
  text?: string;
  html?: string;
  attachments?: SmtpAttachment[];
}): Promise<{ ok: boolean; messageId?: string; error?: string }> {
  try {
    const transport = getSmtpTransport();
    const info = await transport.sendMail({
      from: getSmtpFrom(),
      to: params.to,
      subject: params.subject,
      text: params.text,
      html: params.html,
      attachments: params.attachments,
    });
    return { ok: true, messageId: info.messageId };
  } catch (err) {
    const error = err instanceof Error ? err.message : String(err);
    console.error("[smtp] send failed:", error);
    return { ok: false, error };
  }
}
