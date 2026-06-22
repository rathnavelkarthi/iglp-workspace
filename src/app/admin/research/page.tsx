import { requireAdmin } from "@/lib/auth/session";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { PageEnter } from "@/components/motion";
import { AdminResearchClient } from "./research-client";

export const dynamic = "force-dynamic";

type ReportRow = {
  id: string;
  user_id: string;
  topic: string | null;
  query: string | null;
  report_md: string | null;
  sources: unknown;
  created_at: string;
  user: { id: string; full_name: string | null; email: string } | null;
};

export default async function AdminResearchPage() {
  const profile = await requireAdmin();
  const supabase = await createSupabaseServerClient();

  const [{ data: saved }, { data: items }] = await Promise.all([
    supabase
      .from("research")
      .select("id, title, url, query, summary, created_at")
      .eq("saved_by", profile.id)
      .order("created_at", { ascending: false })
      .limit(50),
    supabase
      .from("research_reports")
      .select(
        "id, user_id, topic, query, report_md, sources, created_at, user:profiles!research_reports_user_id_fkey(id, full_name, email)"
      )
      .order("created_at", { ascending: false })
      .limit(100),
  ]);

  const reports = ((items ?? []) as unknown[]).map((row) => {
    const r = row as ReportRow & { user: ReportRow["user"] | ReportRow["user"][] };
    const user = Array.isArray(r.user) ? (r.user[0] ?? null) : r.user;
    return { ...r, user } as ReportRow;
  });

  return (
    <PageEnter className="max-w-5xl">
      <p className="text-xs font-mono uppercase tracking-[0.18em] text-[var(--color-brand-700)] mb-3">
        Research
      </p>
      <h2 className="text-3xl mb-2">Search, scrape, and review the team&apos;s reports.</h2>
      <p className="text-[var(--color-ink-muted)]">
        Run your own research in the studio, or browse {reports.length} report
        {reports.length === 1 ? "" : "s"} generated across the team.
      </p>

      <AdminResearchClient saved={saved ?? []} reports={reports} />
    </PageEnter>
  );
}
