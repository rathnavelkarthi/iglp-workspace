import path from "path";
import { NextResponse } from "next/server";
import { renderToBuffer } from "@react-pdf/renderer";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { requireAdmin } from "@/lib/auth/session";
import { CertificatePdf } from "@/lib/certificates/CertificatePdf";
import type {
  CertificateRecipient,
  CertificateRow,
} from "@/lib/certificates/types";
import type { AppSettings } from "@/lib/documents/types";

export const runtime = "nodejs";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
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

  // Absolute path to the Garudas background image in /public
  // Note: the file is intentionally named "backround.png" (matches the filename on disk)
  const bgImagePath = path.join(process.cwd(), "public", "backround.png");

  type CertWithRecipient = CertificateRow & { recipient: CertificateRecipient };
  const typedCert = cert as CertWithRecipient;

  const buffer = await renderToBuffer(
    <CertificatePdf
      certificate={typedCert}
      recipient={typedCert.recipient}
      settings={settings as AppSettings}
      bgImagePath={bgImagePath}
    />,
  );

  return new NextResponse(buffer as unknown as BodyInit, {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `inline; filename="${cert.number}.pdf"`,
    },
  });
}
