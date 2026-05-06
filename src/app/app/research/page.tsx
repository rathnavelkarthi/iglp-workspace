import { requireUser } from "@/lib/auth/session";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { PageEnter } from "@/components/motion";
import { ResearchTabs } from "./research-tabs";

export const dynamic = "force-dynamic";

export default async function ResearchPage() {
  const profile = await requireUser();
  const supabase = await createSupabaseServerClient();

  const { data: saved } = await supabase
    .from("research")
    .select("id, title, url, query, summary, created_at")
    .eq("saved_by", profile.id)
    .order("created_at", { ascending: false })
    .limit(50);

  return (
    <PageEnter className="max-w-5xl">
      <p className="text-xs font-mono uppercase tracking-[0.18em] text-[var(--color-brand-700)] mb-3">
        Research
      </p>
      <h2 className="text-3xl mb-2">Search and scrape the web.</h2>
      <p className="text-[var(--color-ink-muted)]">
        Use FireCrawl to search topics or extract content from any URL.
        Save findings for later use in Media Studio.
      </p>

      <div className="mt-8">
        <ResearchTabs saved={saved ?? []} />
      </div>
    </PageEnter>
  );
}
