import { requireAdmin } from "@/lib/auth/session";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { PageEnter } from "@/components/motion";
import { AdminJournalClient } from "./journal-client";
import { JournalForm } from "@/app/app/journal/journal-form";
import type { DailyLog } from "@/lib/journal/types";

export const dynamic = "force-dynamic";

type LogWithUser = DailyLog & {
  user: {
    id: string;
    full_name: string | null;
    email: string;
    department: string | null;
    role: string;
  } | null;
};

export default async function AdminJournalPage() {
  const profile = await requireAdmin();
  const supabase = await createSupabaseServerClient();
  const todayStr = new Date().toISOString().slice(0, 10);

  const [{ data: logs }, { data: members }, { data: myToday }] = await Promise.all([
    supabase
      .from("daily_logs")
      .select(
        "*, user:profiles!daily_logs_user_id_fkey(id, full_name, email, department, role)",
      )
      .order("log_date", { ascending: false })
      .order("created_at", { ascending: false })
      .limit(500),
    supabase
      .from("profiles")
      .select("id, full_name, email, department, role")
      .eq("is_active", true)
      .order("full_name", { ascending: true, nullsFirst: false }),
    supabase
      .from("daily_logs")
      .select("*")
      .eq("user_id", profile.id)
      .eq("log_date", todayStr)
      .maybeSingle(),
  ]);

  // Normalize: Supabase typings sometimes return joined relation as array
  const normalized: LogWithUser[] = ((logs ?? []) as unknown[]).map((row) => {
    const r = row as DailyLog & { user: unknown };
    const userRaw = r.user;
    const user = Array.isArray(userRaw)
      ? (userRaw[0] as LogWithUser["user"]) ?? null
      : (userRaw as LogWithUser["user"]);
    return { ...r, user };
  });

  const memberList = (members ?? []) as {
    id: string;
    full_name: string | null;
    email: string;
    department: string | null;
    role: string;
  }[];

  const totalEntries = normalized.length;
  const todayCount = normalized.filter((l) => l.log_date === todayStr).length;
  const loggedToday = new Set(
    normalized.filter((l) => l.log_date === todayStr).map((l) => l.user_id),
  );
  const missingToday = memberList.filter((m) => !loggedToday.has(m.id));

  return (
    <PageEnter className="max-w-6xl">
      <p className="text-xs font-mono uppercase tracking-[0.18em] text-[var(--color-brand-700)] mb-3">
        Team journal
      </p>
      <h2 className="text-3xl mb-2">What the team did.</h2>
      <p className="text-[var(--color-ink-muted)]">
        Daily work logs from every employee and intern. Filter by person,
        department, or date.
      </p>

      <div className="mt-8">
        <div className="flex items-center gap-3 mb-3">
          <h3 className="text-sm font-mono uppercase tracking-wider text-[var(--color-ink-muted)]">
            Your entry
          </h3>
          <div className="flex-1 border-t border-[var(--color-border)]" />
        </div>
        <JournalForm today={todayStr} existing={(myToday as DailyLog | null) ?? null} />
      </div>

      <AdminJournalClient
        logs={normalized}
        members={memberList}
        totalEntries={totalEntries}
        todayCount={todayCount}
        missingToday={missingToday}
      />
    </PageEnter>
  );
}
