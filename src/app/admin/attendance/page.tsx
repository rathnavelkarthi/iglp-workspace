import { requireAdmin } from "@/lib/auth/session";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { formatMinutes, weekStart } from "@/lib/attendance/format";
import { format, formatDistanceToNow } from "date-fns";
import { PageEnter, StaggerList, StaggerItem } from "@/components/motion";

export const dynamic = "force-dynamic";

type MemberRow = {
  id: string;
  email: string;
  full_name: string | null;
  department: string | null;
  is_active: boolean;
};

type LogLite = {
  user_id: string;
  clock_in: string;
  clock_out: string | null;
  duration_minutes: number | null;
};

export default async function AdminAttendancePage() {
  await requireAdmin();
  const supabase = await createSupabaseServerClient();

  const ws = weekStart().toISOString();
  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);

  const [{ data: members }, { data: weekLogs }] = await Promise.all([
    supabase
      .from("profiles")
      .select("id, email, full_name, department, is_active")
      .order("full_name", { ascending: true, nullsFirst: false }),
    supabase
      .from("attendance_logs")
      .select("user_id, clock_in, clock_out, duration_minutes")
      .gte("clock_in", ws)
      .order("clock_in", { ascending: false }),
  ]);

  // Aggregate per user
  const byUser = new Map<
    string,
    { weekMinutes: number; todayMinutes: number; openSince: string | null; lastClockIn: string | null }
  >();

  for (const log of (weekLogs ?? []) as LogLite[]) {
    const bucket = byUser.get(log.user_id) ?? {
      weekMinutes: 0,
      todayMinutes: 0,
      openSince: null as string | null,
      lastClockIn: null as string | null,
    };
    if (log.clock_out && log.duration_minutes != null) {
      bucket.weekMinutes += log.duration_minutes;
      if (new Date(log.clock_in) >= todayStart) bucket.todayMinutes += log.duration_minutes;
    } else if (!log.clock_out) {
      bucket.openSince = log.clock_in;
    }
    if (!bucket.lastClockIn || new Date(log.clock_in) > new Date(bucket.lastClockIn)) {
      bucket.lastClockIn = log.clock_in;
    }
    byUser.set(log.user_id, bucket);
  }

  const teamWeekMinutes = Array.from(byUser.values()).reduce(
    (sum, b) => sum + b.weekMinutes,
    0
  );
  const activeNow = Array.from(byUser.values()).filter((b) => b.openSince).length;
  const activeToday = Array.from(byUser.values()).filter(
    (b) => b.todayMinutes > 0 || b.openSince
  ).length;

  return (
    <PageEnter className="max-w-6xl">
      <p className="text-xs font-mono uppercase tracking-[0.18em] text-[var(--color-brand-700)] mb-3">
        Team attendance
      </p>
      <h2 className="text-3xl mb-2">Who&apos;s working this week.</h2>
      <p className="text-[var(--color-ink-muted)]">
        Live clock-ins, weekly hours per person, and the week total.
      </p>

      <div className="mt-10 grid grid-cols-2 sm:grid-cols-4 gap-px bg-[var(--color-border)] border border-[var(--color-border)] rounded-lg overflow-hidden">
        <Stat label="On the clock now" value={String(activeNow)} />
        <Stat label="Worked today" value={String(activeToday)} />
        <Stat label="Team hours / wk" value={formatMinutes(teamWeekMinutes)} />
        <Stat label="Week starting" value={format(weekStart(), "MMM d")} />
      </div>

      <section className="mt-10">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-xl">Team</h3>
          <p className="text-xs font-mono uppercase tracking-widest text-[var(--color-ink-subtle)]">
            {(members ?? []).length} members
          </p>
        </div>

        {!members || members.length === 0 ? (
          <EmptyTeam />
        ) : (
          <>
            {/* Desktop table */}
            <div className="hidden md:block rounded-lg border border-[var(--color-border)] overflow-hidden bg-[var(--color-surface)]">
              <table className="w-full text-sm">
                <thead className="bg-[var(--color-surface-muted)]">
                  <tr className="text-left text-xs font-mono uppercase tracking-widest text-[var(--color-ink-subtle)]">
                    <th className="px-4 py-2.5 font-medium">Member</th>
                    <th className="px-4 py-2.5 font-medium">Department</th>
                    <th className="px-4 py-2.5 font-medium">Status</th>
                    <th className="px-4 py-2.5 font-medium text-right">Today</th>
                    <th className="px-4 py-2.5 font-medium text-right">This week</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--color-border)]">
                  {(members as MemberRow[]).map((m) => {
                    const agg = byUser.get(m.id);
                    const openSince = agg?.openSince;
                    return (
                      <tr key={m.id} className="hover:bg-[var(--color-surface-muted)]/50 transition-colors">
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-3 min-w-0">
                            <div className="size-8 rounded-full bg-[var(--color-brand-100)] text-[var(--color-brand-800)] grid place-items-center text-xs font-mono shrink-0">
                              {(m.full_name ?? m.email).slice(0, 2).toUpperCase()}
                            </div>
                            <div className="min-w-0">
                              <p className="truncate text-[var(--color-ink)]">
                                {m.full_name ?? <span className="italic text-[var(--color-ink-subtle)]">Pending</span>}
                              </p>
                              <p className="truncate text-xs font-mono text-[var(--color-ink-subtle)]">
                                {m.email}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3 text-xs font-mono uppercase tracking-wider text-[var(--color-ink-muted)]">
                          {m.department ?? "—"}
                        </td>
                        <td className="px-4 py-3">
                          <AttendanceStatus openSince={openSince ?? null} lastClockIn={agg?.lastClockIn ?? null} />
                        </td>
                        <td className="px-4 py-3 text-right font-mono tabular-nums text-[var(--color-ink-muted)]">
                          {formatMinutes(agg?.todayMinutes ?? 0)}
                        </td>
                        <td className="px-4 py-3 text-right font-mono tabular-nums text-[var(--color-ink)]">
                          {formatMinutes(agg?.weekMinutes ?? 0)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Mobile cards */}
            <StaggerList className="md:hidden space-y-3">
              {(members as MemberRow[]).map((m) => {
                const agg = byUser.get(m.id);
                const openSince = agg?.openSince;
                return (
                  <StaggerItem key={m.id}>
                    <div className="rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] p-4">
                      <div className="flex items-center gap-3 mb-3">
                        <div className="size-9 rounded-full bg-[var(--color-brand-100)] text-[var(--color-brand-800)] grid place-items-center text-xs font-mono shrink-0">
                          {(m.full_name ?? m.email).slice(0, 2).toUpperCase()}
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-medium text-[var(--color-ink)] truncate">
                            {m.full_name ?? <span className="italic text-[var(--color-ink-subtle)]">Pending</span>}
                          </p>
                          <p className="text-xs font-mono text-[var(--color-ink-subtle)] truncate">{m.email}</p>
                        </div>
                      </div>
                      <div className="flex items-center justify-between text-xs">
                        <AttendanceStatus openSince={openSince ?? null} lastClockIn={agg?.lastClockIn ?? null} />
                        <span className="font-mono text-[var(--color-ink-muted)]">{m.department ?? "—"}</span>
                      </div>
                      <div className="mt-2 flex items-center gap-4 text-xs font-mono tabular-nums">
                        <span className="text-[var(--color-ink-muted)]">Today {formatMinutes(agg?.todayMinutes ?? 0)}</span>
                        <span className="text-[var(--color-ink)]">Week {formatMinutes(agg?.weekMinutes ?? 0)}</span>
                      </div>
                    </div>
                  </StaggerItem>
                );
              })}
            </StaggerList>
          </>
        )}
      </section>
    </PageEnter>
  );
}

function AttendanceStatus({ openSince, lastClockIn }: { openSince: string | null; lastClockIn: string | null }) {
  if (openSince) {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-mono text-[var(--color-brand-700)]">
        <span className="size-1.5 rounded-full bg-[var(--color-brand-500)] animate-pulse" />
        On the clock · {formatDistanceToNow(new Date(openSince))}
      </span>
    );
  }
  if (lastClockIn) {
    return (
      <span className="text-xs font-mono text-[var(--color-ink-subtle)]">
        Last seen {formatDistanceToNow(new Date(lastClockIn))} ago
      </span>
    );
  }
  return <span className="text-xs font-mono text-[var(--color-ink-subtle)]">—</span>;
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="bg-[var(--color-surface)] p-5">
      <p className="text-xs font-mono uppercase tracking-widest text-[var(--color-ink-subtle)]">
        {label}
      </p>
      <p className="mt-2 text-2xl font-serif">{value}</p>
    </div>
  );
}

function EmptyTeam() {
  return (
    <div className="rounded-lg border border-dashed border-[var(--color-border-strong)] p-10 text-center bg-[var(--color-surface)]">
      <p className="text-[var(--color-ink)] mb-1">No team yet.</p>
      <p className="text-sm text-[var(--color-ink-muted)]">Invite someone from the Team page.</p>
    </div>
  );
}
