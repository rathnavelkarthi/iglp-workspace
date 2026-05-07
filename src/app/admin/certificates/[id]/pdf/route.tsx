import { NextResponse } from "next/server";
import { renderToBuffer } from "@react-pdf/renderer";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { requireAdmin } from "@/lib/auth/session";
import { CertificatePdf } from "@/lib/certificates/CertificatePdf";
import type { CertificateRecipient, CertificateRow } from "@/lib/certificates/types";
import type { AppSettings } from "@/lib/documents/types";

export const runtime = "nodejs";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  await requireAdmin();
  const { id } = await params;
  const supabase = await createSupabaseServerClient();

  const [{ data: cert }, { data: settings }] = await Promise.all([
    supabase
      .from("certificates")
      .select("*, recipient:profiles!user_id(id, full_name, email)")
      .eq("id", id)
      .single(),
    supabase.from("app_settings").select("*").limit(1).single(),
  ]);

  if (!cert) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const buffer = await renderToBuffer(
    <CertificatePdf
      certificate={cert as CertificateRow}
      recipient={(cert as any).recipient as CertificateRecipient}
      settings={settings as AppSettings}
    />
  );

  return new NextResponse(buffer as any, {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `inline; filename="${cert.number}.pdf"`,
    },
  });
}
