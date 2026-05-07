"use server";

import { z } from "zod";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { renderToBuffer } from "@react-pdf/renderer";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { requireAdmin } from "@/lib/auth/session";
import { CertificatePdf } from "./CertificatePdf";
import type { CertificateRecipient, CertificateRow } from "./types";
import type { AppSettings } from "@/lib/documents/types";

const TYPES = ["internship", "completion", "appreciation"] as const;

const CertificateSchema = z.object({
  type: z.enum(TYPES).default("internship"),
  user_id: z.string().uuid("Pick a recipient"),
  issue_date: z.string().min(1),
  start_date: z.string().optional().or(z.literal("")),
  end_date: z.string().optional().or(z.literal("")),
  designation: z.string().max(120).optional().or(z.literal("")),
  project_title: z.string().max(200).optional().or(z.literal("")),
  performance_remark: z.string().max(500).optional().or(z.literal("")),
});

export type CertActionState = {
  ok: boolean;
  message: string;
  certificateId?: string;
};

function clean<T extends Record<string, unknown>>(o: T): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(o)) {
    if (v === "" || v === undefined) continue;
    out[k] = v;
  }
  return out;
}

export async function createCertificate(
  _prev: CertActionState | null,
  formData: FormData
): Promise<CertActionState> {
  const admin = await requireAdmin();

  const parsed = CertificateSchema.safeParse({
    type: formData.get("type") ?? "internship",
    user_id: formData.get("user_id") ?? "",
    issue_date:
      (formData.get("issue_date") as string) ||
      new Date().toISOString().slice(0, 10),
    start_date: formData.get("start_date") ?? "",
    end_date: formData.get("end_date") ?? "",
    designation: formData.get("designation") ?? "",
    project_title: formData.get("project_title") ?? "",
    performance_remark: formData.get("performance_remark") ?? "",
  });

  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "Invalid input",
    };
  }

  const supabase = await createSupabaseServerClient();

  const { data: numRes, error: numErr } = await supabase.rpc(
    "allocate_certificate_number"
  );
  if (numErr) return { ok: false, message: numErr.message };

  const { data, error } = await supabase
    .from("certificates")
    .insert({
      number: numRes as string,
      issued_by: admin.id,
      ...clean(parsed.data),
    })
    .select("id")
    .single();
  if (error) return { ok: false, message: error.message };

  revalidatePath("/admin/certificates");
  redirect(`/admin/certificates/${data.id}`);
}

export async function deleteCertificate(id: string) {
  await requireAdmin();
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.from("certificates").delete().eq("id", id);
  if (error) throw new Error(error.message);
  revalidatePath("/admin/certificates");
  redirect("/admin/certificates");
}

export async function emailCertificate(
  id: string,
  toEmail: string,
  subject: string,
  body: string
) {
  const admin = await requireAdmin();
  const supabase = await createSupabaseServerClient();

  const [{ data: cert }, { data: settingsRow }] = await Promise.all([
    supabase
      .from("certificates")
      .select("*, recipient:profiles!user_id(id, full_name, email)")
      .eq("id", id)
      .single(),
    supabase.from("app_settings").select("*").limit(1).single(),
  ]);
  if (!cert) throw new Error("Certificate not found");

  const buffer = await renderToBuffer(
    <CertificatePdf
      certificate={cert as CertificateRow}
      recipient={(cert as any).recipient as CertificateRecipient}
      settings={settingsRow as AppSettings}
    />
  );

  const { sendSmtpMail } = await import("@/lib/email/smtp");
  const result = await sendSmtpMail({
    to: toEmail,
    subject,
    text: body,
    attachments: [
      {
        filename: `${cert.number}.pdf`,
        content: buffer,
        contentType: "application/pdf",
      },
    ],
  });

  if (!result.ok) throw new Error(result.error ?? "Email send failed");

  revalidatePath(`/admin/certificates/${id}`);
  return { ok: true, by: admin.id };
}
