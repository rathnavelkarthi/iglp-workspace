import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { PageEnter } from "@/components/motion";
import { CertificateForm } from "../certificate-form";

export default async function NewCertificatePage() {
  const supabase = await createSupabaseServerClient();
  const { data: people } = await supabase
    .from("profiles")
    .select("id, full_name, email, role")
    .in("role", ["intern", "employee"])
    .eq("is_active", true)
    .order("role")
    .order("full_name");

  return (
    <PageEnter className="max-w-3xl">
      <Link
        href="/admin/certificates"
        className="inline-flex items-center gap-1 text-xs text-[var(--color-ink-muted)] hover:text-[var(--color-ink)] mb-3"
      >
        <ChevronLeft className="size-3.5" /> Certificates
      </Link>
      <h2 className="text-3xl mb-2">New certificate.</h2>
      <p className="text-[var(--color-ink-muted)] mb-8">
        Issue a certificate to an intern or employee.
      </p>

      <section className="rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] p-6">
        <CertificateForm people={people ?? []} />
      </section>
    </PageEnter>
  );
}
