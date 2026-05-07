import Link from "next/link";
import { requireAdmin } from "@/lib/auth/session";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { formatMinutes, weekStart } from "@/lib/attendance/format";
import {
  ArrowRight,
  Users,
  Clock3,
  ListChecks,
  AlertCircle,
  Building2,
  Calendar,
} from "lucide-react";
import { format, formatDistanceToNow } from "date-fns";
import { PageEnter, StaggerList, StaggerItem } from "@/components/motion";

export const dynamic = "force-dynamic";

export default async function AdminDashboard() {
  await requireAdmin();
  const supabase = await createSupabaseServerClient();

  const ws = weekStart().toISOString();
  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);

  const [
    { count: memberCount },
    { data: weekLogs },
    { data: taskBuckets },
    { count: overdueCount },
    { data: recentMembers },
    { count: clientCount },
    { data: followups },
  ] = await Promise.all([
    supabase
      .from("profiles")
      .select("id", { count: "exact", head: false })
      .eq("is_active", true),
    supabase
      .from("attendance_logs")
      .select("user_id, clock_in, duration_minutes, clock_out")
      .gte("clock_in", ws),
    supabase.from("tasks").select("id, status, department"),
    supabase
      .from("tasks")
      .select("id", { count: "exact", head: true })
      .lt("due_date", new Date().toISOString().slice(0, 10))
      .neq("status", "done"),
    supabase
      .from("profiles")
      .select(
        "id, full_name, email, department, role, last_sign_in_at, created_at",
      )
      .order("created_at", { ascending: false })
      .limit(5),
    supabase.from("clients").select("id", { count: "exact", head: true }),
    supabase
      .from("client_followups")
      .select(
        `
        id, title, due_at, status, client_id,
        clients(company_name),
        assignee:profiles!client_followups_assigned_to_fkey(full_name, email)
      `,
      )
      .eq("status", "open")
      .lte(
        "due_at",
        new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
      )
      .order("due_at", { ascending: true })
      .limit(10),
  ]);

  // Attendance summaries
  const activeNow = new Set<string>();
  let teamMinutes = 0;
  const todayUsers = new Set<string>();
  for (const l of (weekLogs ?? []) as {
    user_id: string;
    clock_in: string;
    clock_out: string | null;
    duration_minutes: number | null;
  }[]) {
    if (!l.clock_out) activeNow.add(l.user_id);
    if (l.clock_out && l.duration_minutes) teamMinutes += l.duration_minutes;
    if (new Date(l.clock_in) >= todayStart) todayUsers.add(l.user_id);
  }

  // Task summary
  const tasks = (taskBuckets ?? []) as {
    id: string;
    status: string;
    department: string | null;
  }[];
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
        <Stat
          icon={<Clock3 className="size-4" />}
          label="On the clock"
          value={String(activeNow.size)}
          href="/admin/attendance"
        />
        <Stat
          icon={<Users className="size-4" />}
          label="Worked today"
          value={String(todayUsers.size)}
          href="/admin/attendance"
        />
        <Stat
          icon={<ListChecks className="size-4" />}
          label="Open tasks"
          value={String(openTasks)}
          href="/admin/tasks"
        />
        <Stat
          icon={<AlertCircle className="size-4" />}
          label="Overdue"
          value={String(overdueCount ?? 0)}
          href="/admin/tasks"
          warn={Boolean(overdueCount && overdueCount > 0)}
        />
      </div>

      <div className="mt-6 grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 gap-px bg-[var(--color-border)] border border-[var(--color-border)] rounded-lg overflow-hidden">
        <Stat label="Team hours / week" value={formatMinutes(teamMinutes)} />
        <Stat label="Done this cycle" value={String(doneTasks)} />
        <Stat
          label="Active Clients"
          value={String(clientCount ?? 0)}
          href="/admin/clients"
        />
        <Stat label="Week of" value={format(weekStart(), "MMM d")} />
      </div>

      <section className="mt-10">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-xl">Upcoming follow-ups</h3>
          <Link
            href="/admin/clients"
            className="inline-flex items-center gap-1 text-sm text-[var(--color-brand-700)] hover:text-[var(--color-brand-800)]"
          >
            All clients <ArrowRight className="size-3.5" />
          </Link>
        </div>

        {!followups || followups.length === 0 ? (
          <div className="rounded-lg border border-dashed border-[var(--color-border-strong)] p-8 text-center bg-[var(--color-surface)]">
            <p className="text-sm text-[var(--color-ink-muted)]">
              No follow-ups scheduled for the next 7 days.
            </p>
          </div>
        ) : (
          <StaggerList className="rounded-lg border border-[var(--color-border)] divide-y divide-[var(--color-border)] overflow-hidden bg-[var(--color-surface)]">
            {followups.map((f: any) => {
              const due = new Date(f.due_at);
              const isPast = due < new Date();
              return (
                <StaggerItem key={f.id}>
                  <Link
                    href={`/admin/clients/${f.client_id}`}
                    className="block px-4 py-3 hover:bg-[var(--color-surface-muted)] transition-colors"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-[var(--color-ink)] truncate">
                          {f.title}
                        </p>
                        <p className="text-xs text-[var(--color-ink-subtle)] mt-0.5">
                          {f.clients?.company_name || "Unknown client"}
                        </p>
                        <div className="flex items-center gap-2 mt-1.5">
                          <span
                            className={`text-[10px] font-mono uppercase tracking-wider px-1.5 py-0.5 rounded ${
                              isPast
                                ? "bg-red-100 text-red-700 dark:bg-red-950/40 dark:text-red-300"
                                : "bg-blue-100 text-blue-700 dark:bg-blue-950/40 dark:text-blue-300"
                            }`}
                          >
                            {isPast ? "Overdue" : "Upcoming"}
                          </span>
                          <span className="text-[10px] text-[var(--color-ink-muted)] font-mono uppercase">
                            {format(due, "MMM d, h:mm a")} (
                            {formatDistanceToNow(due, { addSuffix: true })})
                          </span>
                        </div>
                      </div>
                      {f.assignee && (
                        <div className="text-[10px] font-mono uppercase text-[var(--color-ink-subtle)] bg-[var(--color-surface-muted)] px-1.5 py-0.5 rounded border border-[var(--color-border)]">
                          {f.assignee.full_name?.split(" ")[0] ||
                            f.assignee.email.split("@")[0]}
                        </div>
                      )}
                    </div>
                  </Link>
                </StaggerItem>
              );
            })}
          </StaggerList>
        )}
      </section>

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
                      {m.full_name ?? (
                        <span className="italic text-[var(--color-ink-subtle)]">
                          Pending
                        </span>
                      )}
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
      <p
        className={`mt-2 text-2xl font-serif ${warn ? "text-[var(--color-danger)]" : "text-[var(--color-ink)]"}`}
      >
        {value}
      </p>
    </div>
  );
  if (!href) return body;
  return (
    <Link
      href={href}
      className="block hover:bg-[var(--color-surface-muted)] transition-colors"
    >
      {body}
    </Link>
  );
}

function EmptyTeam() {
  return (
    <div className="rounded-lg border border-dashed border-[var(--color-border-strong)] p-10 text-center bg-[var(--color-surface)]">
      <p className="text-[var(--color-ink)] mb-1">No teammates yet.</p>
      <p className="text-sm text-[var(--color-ink-muted)] mb-4">
        Invite your first employee to get started.
      </p>
      <Link
        href="/admin/team"
        className="inline-flex items-center gap-1.5 rounded-md bg-[var(--color-ink)] hover:bg-[var(--color-ink-muted)] px-3.5 py-2 text-[var(--color-canvas)] text-sm font-medium transition-colors"
      >
        Invite a teammate <ArrowRight className="size-3.5" />
      </Link>
    </div>
  );
}

function DeptBreakdown({
  tasksAll,
}: {
  tasksAll: { id: string; status: string; department: string | null }[];
}) {
  if (tasksAll.length === 0) return null;

  const depts = new Map<string, { total: number; done: number }>();
  for (const t of tasksAll) {
    const key = t.department ?? "unassigned";
    const curr = depts.get(key) ?? { total: 0, done: 0 };
    curr.total++;
    if (t.status === "done") curr.done++;
    depts.set(key, curr);
  }

  const entries = Array.from(depts.entries())
    .sort((a, b) => b[1].total - a[1].total)
    .slice(0, 8);

  const maxTotal = Math.max(...entries.map(([, v]) => v.total), 1);

  const DEPT_LABELS: Record<string, string> = {
    "web-dev": "Web Dev",
    "app-dev": "App Dev",
    research: "Research",
    "smm-analysis": "SMM Analysis",
    "smm-marketing": "SMM Marketing",
    "digital-marketing": "Digital Mktg",
    operations: "Operations",
    unassigned: "Unassigned",
  };

  return (
    <section className="mt-10">
      <h3 className="text-xl mb-4">Tasks by department</h3>
      <div className="rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] p-6 space-y-4">
        {entries.map(([dept, { total, done }]) => {
          const pct = Math.round((done / total) * 100);
          const totalWidth = Math.round((total / maxTotal) * 100);
          const doneWidth = Math.round((done / maxTotal) * 100);
          return (
            <div key={dept}>
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-xs font-mono uppercase tracking-wider text-[var(--color-ink-muted)]">
                  {DEPT_LABELS[dept] ?? dept}
                </span>
                <span className="text-xs font-mono text-[var(--color-ink-subtle)]">
                  {done}/{total} · {pct}%
                </span>
              </div>
              <div className="relative h-2 rounded-full overflow-hidden bg-[var(--color-surface-muted)]">
                {/* total bar (open = muted) */}
                <div
                  className="absolute inset-y-0 left-0 rounded-full bg-[var(--color-border-strong)] transition-all duration-700"
                  style={{ width: `${totalWidth}%` }}
                />
                {/* done bar (emerald) on top */}
                <div
                  className="absolute inset-y-0 left-0 rounded-full bg-[var(--color-brand-500)] transition-all duration-700"
                  style={{ width: `${doneWidth}%` }}
                />
              </div>
            </div>
          );
        })}
        <div className="pt-2 flex items-center gap-5 text-[10px] font-mono uppercase tracking-wider text-[var(--color-ink-subtle)]">
          <span className="flex items-center gap-1.5">
            <span className="size-2 rounded-full bg-[var(--color-brand-500)]" />
            Done
          </span>
          <span className="flex items-center gap-1.5">
            <span className="size-2 rounded-full bg-[var(--color-border-strong)]" />
            Open
          </span>
        </div>
      </div>
    </section>
  );
}
