import { requireAdmin } from "@/lib/auth/session";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { notFound } from "next/navigation";
import Link from "next/link";
import { format, formatDistanceToNow } from "date-fns";
import { PageEnter, StaggerList, StaggerItem } from "@/components/motion";
import {
  ArrowLeft,
  Clock,
  CheckSquare,
  FolderOpen,
  AlertCircle,
  Circle,
} from "lucide-react";

/* ── Helpers ─────────────────────────────────────────────────────────── */

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function formatDuration(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h === 0) return `${m}m`;
  return m === 0 ? `${h}h` : `${h}h ${m}m`;
}

type TaskStatus = "todo" | "in_progress" | "review" | "done";
type TaskPriority = "low" | "normal" | "high";

const STATUS_STYLES: Record<
  TaskStatus,
  { pill: string; label: string }
> = {
  todo: { pill: "bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300", label: "Todo" },
  in_progress: { pill: "bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300", label: "In progress" },
  review: { pill: "bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300", label: "Review" },
  done: { pill: "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300", label: "Done" },
};

const PRIORITY_COLORS: Record<TaskPriority, string> = {
  low: "text-zinc-400",
  normal: "text-blue-400",
  high: "text-red-500",
};

/* ── Page ────────────────────────────────────────────────────────────── */

export default async function TeamMemberPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireAdmin();
  const { id } = await params;

  const supabase = await createSupabaseServerClient();

  const [
    { data: member },
    { data: attendanceLogs },
    { data: tasks },
    { data: files },
  ] = await Promise.all([
    supabase
      .from("profiles")
      .select(
        "id, email, full_name, role, department, role_id, last_sign_in_at, created_at, is_active, avatar_url"
      )
      .eq("id", id)
      .maybeSingle(),
    supabase
      .from("attendance_logs")
      .select("id, clock_in, clock_out, duration_minutes")
      .eq("user_id", id)
      .order("clock_in", { ascending: false })
      .limit(30),
    supabase
      .from("tasks")
      .select("id, title, status, priority, due_date, created_at")
      .eq("assigned_to", id)
      .order("created_at", { ascending: false })
      .limit(20),
    supabase
      .from("files")
      .select("id, filename, created_at, size_bytes")
      .eq("uploaded_by", id)
      .order("created_at", { ascending: false })
      .limit(10),
  ]);

  if (!member) notFound();

  /* ── derived values ── */
  const initials = (member.full_name ?? member.email).slice(0, 2).toUpperCase();
  const displayName = member.full_name ?? member.email;

  const totalMinutes =
    (attendanceLogs ?? []).reduce(
      (sum, log) => sum + (log.duration_minutes ?? 0),
      0
    );
  const totalHours = Math.floor(totalMinutes / 60);
  const totalMins = totalMinutes % 60;
  const onClock = (attendanceLogs ?? []).find((l) => !l.clock_out);
  const recentLogs = (attendanceLogs ?? []).slice(0, 10);

  const taskCounts = (tasks ?? []).reduce(
    (acc, t) => {
      const s = t.status as TaskStatus;
      acc[s] = (acc[s] ?? 0) + 1;
      return acc;
    },
    {} as Record<TaskStatus, number>
  );

  return (
    <PageEnter className="max-w-5xl">
      {/* Back link */}
      <Link
        href="/admin/team"
        className="inline-flex items-center gap-1.5 text-sm text-[var(--color-ink-muted)] hover:text-[var(--color-ink)] transition-colors mb-6"
      >
        <ArrowLeft className="size-4" />
        Back to team
      </Link>

      {/* ── Member header ─────────────────────────────────────────── */}
      <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-6 mb-8 flex flex-col sm:flex-row items-start sm:items-center gap-5">
        {/* Avatar */}
        <div className="size-16 shrink-0 rounded-full bg-[var(--color-brand-100)] text-[var(--color-brand-800)] grid place-items-center text-xl font-mono font-semibold">
          {initials}
        </div>

        {/* Info */}
        <div className="flex-1 min-w-0">
          <h2 className="text-2xl font-medium text-[var(--color-ink)] truncate">
            {displayName}
          </h2>
          <p className="text-sm text-[var(--color-ink-subtle)] font-mono truncate mt-0.5">
            {member.email}
          </p>

          <div className="flex flex-wrap items-center gap-2 mt-3">
            {/* System role badge */}
            <span
              className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${
                member.role === "admin"
                  ? "bg-[var(--color-brand-100)] text-[var(--color-brand-800)]"
                  : "bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300"
              }`}
            >
              {member.role}
            </span>

            {/* Department badge */}
            {member.department && (
              <span className="inline-flex items-center rounded-full bg-[var(--color-surface-muted)] border border-[var(--color-border)] px-2.5 py-0.5 text-xs text-[var(--color-ink-muted)]">
                {member.department}
              </span>
            )}

            {/* Active status */}
            <span
              className={`inline-flex items-center gap-1 text-xs ${
                member.is_active
                  ? "text-[var(--color-brand-600)]"
                  : "text-[var(--color-ink-subtle)]"
              }`}
            >
              <span
                className={`size-1.5 rounded-full ${
                  member.is_active ? "bg-[var(--color-brand-500)]" : "bg-zinc-400"
                }`}
              />
              {member.is_active ? "Active" : "Inactive"}
            </span>
          </div>
        </div>

        {/* Last seen */}
        <div className="text-right shrink-0">
          <p className="text-xs text-[var(--color-ink-subtle)] uppercase tracking-wider font-mono mb-0.5">
            Last sign-in
          </p>
          <p className="text-sm text-[var(--color-ink)]">
            {member.last_sign_in_at
              ? formatDistanceToNow(new Date(member.last_sign_in_at), {
                  addSuffix: true,
                })
              : "Never signed in"}
          </p>
          <p className="text-xs text-[var(--color-ink-subtle)] mt-1">
            Joined{" "}
            {member.created_at
              ? format(new Date(member.created_at), "MMM d, yyyy")
              : "—"}
          </p>
        </div>
      </div>

      <StaggerList className="space-y-6">
        {/* ── Attendance ────────────────────────────────────────────── */}
        <StaggerItem>
          <section className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] overflow-hidden">
            {/* Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-[var(--color-border)]">
              <div className="flex items-center gap-2">
                <Clock className="size-4 text-[var(--color-brand-600)]" />
                <h3 className="text-base font-medium text-[var(--color-ink)]">
                  Attendance
                </h3>
              </div>
              <div className="flex items-center gap-4 text-sm">
                {onClock && (
                  <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--color-brand-700)] bg-[var(--color-brand-50)] border border-[var(--color-brand-200)] rounded-full px-2.5 py-0.5">
                    <span className="size-1.5 rounded-full bg-[var(--color-brand-500)] animate-pulse" />
                    On the clock
                  </span>
                )}
                <span className="text-[var(--color-ink-muted)] font-mono text-xs">
                  {totalHours}h {totalMins}m total (last {(attendanceLogs ?? []).length} sessions)
                </span>
              </div>
            </div>

            {/* Log table */}
            {recentLogs.length === 0 ? (
              <div className="px-6 py-10 text-center text-sm text-[var(--color-ink-subtle)]">
                No attendance records yet.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-[var(--color-border)] bg-[var(--color-surface-muted)]">
                      <th className="px-6 py-2.5 text-left text-xs font-medium uppercase tracking-wider text-[var(--color-ink-subtle)]">
                        Date
                      </th>
                      <th className="px-4 py-2.5 text-left text-xs font-medium uppercase tracking-wider text-[var(--color-ink-subtle)]">
                        Clock in
                      </th>
                      <th className="px-4 py-2.5 text-left text-xs font-medium uppercase tracking-wider text-[var(--color-ink-subtle)]">
                        Clock out
                      </th>
                      <th className="px-6 py-2.5 text-right text-xs font-medium uppercase tracking-wider text-[var(--color-ink-subtle)]">
                        Duration
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--color-border)]">
                    {recentLogs.map((log) => {
                      const isActive = !log.clock_out;
                      return (
                        <tr
                          key={log.id}
                          className={`hover:bg-[var(--color-surface-muted)] transition-colors ${
                            isActive ? "bg-[var(--color-brand-50)]/40" : ""
                          }`}
                        >
                          <td className="px-6 py-3 text-[var(--color-ink)] font-mono text-xs whitespace-nowrap">
                            {log.clock_in
                              ? format(new Date(log.clock_in), "MMM d, yyyy")
                              : "—"}
                          </td>
                          <td className="px-4 py-3 text-[var(--color-ink-muted)] font-mono text-xs whitespace-nowrap">
                            {log.clock_in
                              ? format(new Date(log.clock_in), "HH:mm")
                              : "—"}
                          </td>
                          <td className="px-4 py-3 font-mono text-xs whitespace-nowrap">
                            {isActive ? (
                              <span className="text-[var(--color-brand-600)] font-medium">
                                Active now
                              </span>
                            ) : log.clock_out ? (
                              <span className="text-[var(--color-ink-muted)]">
                                {format(new Date(log.clock_out), "HH:mm")}
                              </span>
                            ) : (
                              "—"
                            )}
                          </td>
                          <td className="px-6 py-3 text-right font-mono text-xs text-[var(--color-ink)]">
                            {log.duration_minutes != null
                              ? formatDuration(log.duration_minutes)
                              : isActive
                                ? <span className="text-[var(--color-brand-500)]">—</span>
                                : "—"}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </StaggerItem>

        {/* ── Task history ──────────────────────────────────────────── */}
        <StaggerItem>
          <section className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] overflow-hidden">
            {/* Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-[var(--color-border)]">
              <div className="flex items-center gap-2">
                <CheckSquare className="size-4 text-[var(--color-brand-600)]" />
                <h3 className="text-base font-medium text-[var(--color-ink)]">
                  Tasks
                </h3>
              </div>
              {/* Status summary chips */}
              <div className="flex flex-wrap items-center gap-1.5">
                {(["todo", "in_progress", "review", "done"] as TaskStatus[]).map(
                  (s) =>
                    taskCounts[s] ? (
                      <span
                        key={s}
                        className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${STATUS_STYLES[s].pill}`}
                      >
                        {taskCounts[s]} {STATUS_STYLES[s].label}
                      </span>
                    ) : null
                )}
                {(tasks ?? []).length === 0 && (
                  <span className="text-xs text-[var(--color-ink-subtle)]">
                    No tasks
                  </span>
                )}
              </div>
            </div>

            {/* Task list */}
            {(tasks ?? []).length === 0 ? (
              <div className="px-6 py-10 text-center text-sm text-[var(--color-ink-subtle)]">
                No tasks assigned yet.
              </div>
            ) : (
              <ul className="divide-y divide-[var(--color-border)]">
                {(tasks ?? []).map((task) => {
                  const status = task.status as TaskStatus;
                  const priority = task.priority as TaskPriority;
                  return (
                    <li
                      key={task.id}
                      className="px-6 py-3 flex items-center gap-3 hover:bg-[var(--color-surface-muted)] transition-colors"
                    >
                      {/* Priority dot */}
                      <Circle
                        className={`size-2 shrink-0 fill-current ${PRIORITY_COLORS[priority]}`}
                      />
                      {/* Title */}
                      <span className="flex-1 min-w-0 text-sm text-[var(--color-ink)] truncate">
                        {task.title}
                      </span>
                      {/* Due date */}
                      {task.due_date && (
                        <span className="text-xs text-[var(--color-ink-subtle)] font-mono whitespace-nowrap shrink-0">
                          {format(new Date(task.due_date), "MMM d")}
                        </span>
                      )}
                      {/* Status badge */}
                      <span
                        className={`shrink-0 inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${STATUS_STYLES[status].pill}`}
                      >
                        {STATUS_STYLES[status].label}
                      </span>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        </StaggerItem>

        {/* ── Files ─────────────────────────────────────────────────── */}
        <StaggerItem>
          <section className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] overflow-hidden">
            {/* Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-[var(--color-border)]">
              <div className="flex items-center gap-2">
                <FolderOpen className="size-4 text-[var(--color-brand-600)]" />
                <h3 className="text-base font-medium text-[var(--color-ink)]">
                  Files
                </h3>
              </div>
              <span className="text-xs font-mono text-[var(--color-ink-subtle)]">
                {(files ?? []).length} file{(files ?? []).length !== 1 ? "s" : ""}
              </span>
            </div>

            {/* Files list */}
            {(files ?? []).length === 0 ? (
              <div className="px-6 py-10 text-center text-sm text-[var(--color-ink-subtle)]">
                No files uploaded yet.
              </div>
            ) : (
              <ul className="divide-y divide-[var(--color-border)]">
                {(files ?? []).map((file) => (
                  <li
                    key={file.id}
                    className="px-6 py-3 flex items-center gap-3 hover:bg-[var(--color-surface-muted)] transition-colors"
                  >
                    <AlertCircle className="size-3.5 shrink-0 text-[var(--color-ink-subtle)]" />
                    <span className="flex-1 min-w-0 text-sm text-[var(--color-ink)] truncate">
                      {file.filename}
                    </span>
                    <span className="text-xs font-mono text-[var(--color-ink-subtle)] shrink-0">
                      {file.size_bytes != null ? formatBytes(file.size_bytes) : "—"}
                    </span>
                    <span className="text-xs text-[var(--color-ink-subtle)] font-mono shrink-0 whitespace-nowrap">
                      {file.created_at
                        ? format(new Date(file.created_at), "MMM d, yyyy")
                        : "—"}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </StaggerItem>
      </StaggerList>
    </PageEnter>
  );
}
