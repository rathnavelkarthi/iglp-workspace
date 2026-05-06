import Link from "next/link";
import { requireUser } from "@/lib/auth/session";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { formatMinutes, weekStart } from "@/lib/attendance/format";
import { Clock3, ListChecks, FolderUp, ArrowRight } from "lucide-react";
import { format } from "date-fns";
import { PageEnter, StaggerList, StaggerItem } from "@/components/motion";

export const dynamic = "force-dynamic";

export default async function EmployeeOverview() {
  const profile = await requireUser();
  const supabase = await createSupabaseServerClient();

  const ws = weekStart().toISOString();

  const [{ data: weekLogs }, { data: openLog }, { data: tasks }, { data: files }] = await Promise.all([
    supabase
      .from("attendance_logs")
      .select("duration_minutes")
      .eq("user_id", profile.id)
      .gte("clock_in", ws)
      .not("clock_out", "is", null),
    supabase
      .from("attendance_logs")
      .select("id, clock_in")
      .eq("user_id", profile.id)
      .is("clock_out", null)
      .order("clock_in", { ascending: false })
      .limit(1)
      .maybeSingle(),
    supabase
      .from("tasks")
      .select("id, title, status, due_date")
      .eq("assigned_to", profile.id)
      .neq("status", "done")
      .order("due_date", { ascending: true, nullsFirst: false })
      .limit(5),
    supabase
      .from("files")
      .select("id", { count: "exact", head: true })
      .eq("uploaded_by", profile.id),
  ]);

  const minutes = (weekLogs ?? []).reduce(
    (s: number, l: { duration_minutes: number | null }) => s + (l.duration_minutes ?? 0),
    0
  );
  const openTasks = (tasks ?? []) as { id: string; title: string; status: string; due_date: string | null }[];
  const fileCount = (files as unknown as { count?: number } | null)?.count ?? 0;

  return (
    <PageEnter className="max-w-4xl">
      <p className="text-xs font-mono uppercase tracking-[0.18em] text-[var(--color-brand-700)] mb-3">
        Overview
      </p>
      <h2 className="text-3xl mb-2">
        Welcome, <span className="italic">{profile.full_name ?? profile.email.split("@")[0]}</span>.
      </h2>
      <p className="text-[var(--color-ink-muted)] leading-relaxed">
        {openLog
          ? `You're on the clock since ${format(new Date(openLog.clock_in), "h:mm a")}.`
          : "Start the day by clocking in — the timer lives on Attendance."}
      </p>

      <div className="mt-10 grid grid-cols-1 sm:grid-cols-3 gap-px bg-[var(--color-border)] border border-[var(--color-border)] rounded-lg overflow-hidden">
        <StatCard href="/app/attendance" icon={<Clock3 className="size-4" />} label="Hours this week" value={formatMinutes(minutes)} />
        <StatCard href="/app/tasks" icon={<ListChecks className="size-4" />} label="Open tasks" value={String(openTasks.length)} />
        <StatCard href="/app/files" icon={<FolderUp className="size-4" />} label="Your files" value={String(fileCount)} />
      </div>

      {openTasks.length > 0 ? (
        <section className="mt-10">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-xl">Next up</h3>
            <Link href="/app/tasks" className="text-sm text-[var(--color-brand-700)] hover:text-[var(--color-brand-800)] inline-flex items-center gap-1">
              All tasks <ArrowRight className="size-3.5" />
            </Link>
          </div>
          <StaggerList className="rounded-lg border border-[var(--color-border)] divide-y divide-[var(--color-border)] overflow-hidden bg-[var(--color-surface)]">
            {openTasks.map((t) => (
              <StaggerItem key={t.id}>
                <div className="px-4 py-3 flex items-center gap-4">
                  <p className="flex-1 text-sm text-[var(--color-ink)] truncate">{t.title}</p>
                  <p className="text-xs font-mono text-[var(--color-ink-subtle)]">
                    {t.due_date ? format(new Date(t.due_date), "MMM d") : "—"}
                  </p>
                  <span className="text-xs font-mono uppercase tracking-wider text-[var(--color-ink-muted)]">
                    {t.status.replace("_", " ")}
                  </span>
                </div>
              </StaggerItem>
            ))}
          </StaggerList>
        </section>
      ) : null}
    </PageEnter>
  );
}

function StatCard({
  href,
  icon,
  label,
  value,
}: {
  href?: string;
  icon: React.ReactNode;
  label: string;
  value: string;
}) {
  const body = (
    <div className="bg-[var(--color-surface)] p-5 h-full">
      <div className="flex items-center gap-1.5 text-[var(--color-ink-subtle)]">
        {icon}
        <p className="text-xs font-mono uppercase tracking-widest">{label}</p>
      </div>
      <p className="mt-2 text-3xl font-serif">{value}</p>
    </div>
  );
  if (!href) return body;
  return (
    <Link href={href} className="block hover:bg-[var(--color-surface-muted)] transition-colors">
      {body}
    </Link>
  );
}
