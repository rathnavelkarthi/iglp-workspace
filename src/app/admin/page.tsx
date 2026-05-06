import Link from "next/link";
import { requireAdmin } from "@/lib/auth/session";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { formatMinutes, weekStart } from "@/lib/attendance/format";
import { ArrowRight, Users, Clock3, ListChecks, AlertCircle } from "lucide-react";
import { format } from "date-fns";
import { PageEnter, StaggerList, StaggerItem } from "@/components/motion";

export const dynamic = "force-dynamic";

export default async function AdminDashboard() {
  await requireAdmin();
  const supabase = await createSupabaseServerClient();

  const ws = weekStart().toISOString();
  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);

  const [
    { data: team, count: memberCount },
    { data: weekLogs },
    { data: taskBuckets },
    { count: overdueCount },
    { data: recentMembers },
  ] = await Promise.all([
    supabase.from("profiles").select("id", { count: "exact", head: false }).eq("is_active", true),
    supabase
      .from("attendance_logs")
      .select("user_id, clock_in, duration_minutes, clock_out")
      .gte("clock_in", ws),
    supabase.from("tasks").select("id, status"),
    supabase
      .from("tasks")
      .select("id", { count: "exact", head: true })
      .lt("due_date", new Date().toISOString().slice(0, 10))
      .neq("status", "done"),
    supabase
      .from("profiles")
      .select("id, full_name, email, department, role, last_sign_in_at, created_at")
      .order("created_at", { ascending: false })
      .limit(5),
  ]);

  // Attendance summaries
  const activeNow = new Set<string>();
  let teamMinutes = 0;
  const todayUsers = new Set<string>();
  for (const l of (weekLogs ?? []) as { user_id: string; clock_in: string; clock_out: string | null; duration_minutes: number | null }[]) {
    if (!l.clock_out) activeNow.add(l.user_id);
    if (l.clock_out && l.duration_minutes) teamMinutes += l.duration_minutes;
    if (new Date(l.clock_in) >= todayStart) todayUsers.add(l.user_id);
  }

  // Task summary
  const tasks = (taskBuckets ?? []) as { id: string; status: string }[];
  const openTasks = tasks.filter((t) => t.status !== "done").length;
  const doneTasks = tasks.filter((t) => t.status === "done").length;

  return (
    <PageEnter className="max-w-6xl">
      <p className="text-xs font-mono uppercase tracking-[0.18em] text-[var(--color-brand-700)] mb-3">
        Admin dashboard
      </p>
      <h2 className="text-3xl mb-2">Your team at a glance.</h2>
      <p className="text-[var(--color-ink-muted)]">
        Live numbers across attendance, tasks, and team.
      </p>

      <div className="mt-10 grid grid-cols-2 lg:grid-cols-4 gap-px bg-[var(--color-border)] border border-[var(--color-border)] rounded-lg overflow-hidden">
        <Stat icon={<Clock3 className="size-4" />} label="On the clock" value={String(activeNow.size)} href="/admin/attendance" />
        <Stat icon={<Users className="size-4" />} label="Worked today" value={String(todayUsers.size)} href="/admin/attendance" />
        <Stat icon={<ListChecks className="size-4" />} label="Open tasks" value={String(openTasks)} href="/admin/tasks" />
        <Stat
          icon={<AlertCircle className="size-4" />}
          label="Overdue"
          value={String(overdueCount ?? 0)}
          href="/admin/tasks"
          warn={Boolean(overdueCount && overdueCount > 0)}
        />
      </div>

      <div className="mt-6 grid grid-cols-1 md:grid-cols-3 gap-px bg-[var(--color-border)] border border-[var(--color-border)] rounded-lg overflow-hidden">
        <Stat label="Team hours / week" value={formatMinutes(teamMinutes)} />
        <Stat label="Done this cycle" value={String(doneTasks)} />
        <Stat label="Week of" value={format(weekStart(), "MMM d")} />
      </div>

      <section className="mt-10">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-xl">Recent members · {memberCount ?? 0}</h3>
          <Link
            href="/admin/team"
            className="inline-flex items-center gap-1 text-sm text-[var(--color-brand-700)] hover:text-[var(--color-brand-800)]"
          >
            Manage team <ArrowRight className="size-3.5" />
          </Link>
        </div>

        {!recentMembers || recentMembers.length === 0 ? (
          <EmptyTeam />
        ) : (
          <StaggerList className="rounded-lg border border-[var(--color-border)] divide-y divide-[var(--color-border)] overflow-hidden bg-[var(--color-surface)]">
            {recentMembers.map((m) => (
              <StaggerItem key={m.id}>
                <div className="px-4 py-3 flex items-center gap-3">
                  <div className="size-8 rounded-full bg-[var(--color-brand-100)] text-[var(--color-brand-800)] grid place-items-center text-xs font-mono">
                    {(m.full_name ?? m.email).slice(0, 2).toUpperCase()}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm text-[var(--color-ink)] truncate">
                      {m.full_name ?? <span className="italic text-[var(--color-ink-subtle)]">Pending</span>}
                    </p>
                    <p className="text-xs text-[var(--color-ink-subtle)] font-mono truncate">
                      {m.email}
                    </p>
                  </div>
                  <span className="text-[10px] font-mono uppercase tracking-wider text-[var(--color-ink-subtle)]">
                    {m.department ?? "—"}
                  </span>
                </div>
              </StaggerItem>
            ))}
          </StaggerList>
        )}
      </section>

      {/* Dept breakdown (simple bar-ish) */}
      <DeptBreakdown tasksAll={tasks} />
    </PageEnter>
  );
}

function Stat({
  icon,
  label,
  value,
  href,
  warn,
}: {
  icon?: React.ReactNode;
  label: string;
  value: string;
  href?: string;
  warn?: boolean;
}) {
  const body = (
    <div className="bg-[var(--color-surface)] p-5 h-full">
      <div className="flex items-center gap-1.5 text-[var(--color-ink-subtle)]">
        {icon}
        <p className="text-xs font-mono uppercase tracking-widest">{label}</p>
      </div>
      <p className={`mt-2 text-2xl font-serif ${warn ? "text-[var(--color-danger)]" : "text-[var(--color-ink)]"}`}>{value}</p>
    </div>
  );
  if (!href) return body;
  return (
    <Link href={href} className="block hover:bg-[var(--color-surface-muted)] transition-colors">
      {body}
    </Link>
  );
}

function EmptyTeam() {
  return (
    <div className="rounded-lg border border-dashed border-[var(--color-border-strong)] p-10 text-center bg-[var(--color-surface)]">
      <p className="text-[var(--color-ink)] mb-1">No teammates yet.</p>
      <p className="text-sm text-[var(--color-ink-muted)] mb-4">Invite your first employee to get started.</p>
      <Link
        href="/admin/team"
        className="inline-flex items-center gap-1.5 rounded-md bg-[var(--color-ink)] hover:bg-[var(--color-ink-muted)] px-3.5 py-2 text-[var(--color-canvas)] text-sm font-medium transition-colors"
      >
        Invite a teammate <ArrowRight className="size-3.5" />
      </Link>
    </div>
  );
}

function DeptBreakdown({ tasksAll }: { tasksAll: { id: string; status: string }[] }) {
  if (tasksAll.length === 0) return null;
  return null; // placeholder; chart comes in Phase 8 polish
}
