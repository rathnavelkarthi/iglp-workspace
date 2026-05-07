import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { requireAdmin } from "@/lib/auth/session";
import { renderDocumentPdf } from "@/lib/documents/pdf/render";
import type {
  AppSettings,
  ClientForDoc,
  DocumentItem,
  DocumentRow,
} from "@/lib/documents/types";

export const runtime = "nodejs";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  await requireAdmin();
  const { id } = await params;
  const supabase = await createSupabaseServerClient();

  const [{ data: doc }, { data: items }, { data: settings }] = await Promise.all([
    supabase.from("documents").select("*").eq("id", id).single(),
    supabase
      .from("document_items")
      .select("*")
      .eq("document_id", id)
      .order("position"),
    supabase.from("app_settings").select("*").limit(1).single(),
  ]);

  if (!doc) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const { data: client } = await supabase
    .from("clients")
    .select("id, company_name, contact_name, email, phone, address, gstin")
    .eq("id", doc.client_id)
    .single();

  if (!client) {
    return NextResponse.json({ error: "Client not found" }, { status: 404 });
  }

  const buffer = await renderDocumentPdf({
    document: doc as DocumentRow,
    items: (items ?? []) as DocumentItem[],
    client: client as ClientForDoc,
    settings: settings as AppSettings,
  });

  return new NextResponse(buffer as any, {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `inline; filename="${doc.number}.pdf"`,
    },
  });
}
