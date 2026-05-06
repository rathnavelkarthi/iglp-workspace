import { requireUser } from "@/lib/auth/session";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { formatMinutes, weekStart } from "@/lib/attendance/format";
import { LiveTimer } from "./live-timer";
import { ClockInButton, ClockOutForm } from "./clock-buttons";
import { formatDistanceToNow, format } from "date-fns";
import { PageEnter } from "@/components/motion";

export const dynamic = "force-dynamic";

type Log = {
  id: string;
  clock_in: string;
  clock_out: string | null;
  duration_minutes: number | null;
  notes: string | null;
};

export default async function AttendancePage() {
  const profile = await requireUser();
  const supabase = await createSupabaseServerClient();

  const ws = weekStart().toISOString();

  const [{ data: openLog }, { data: recent }, { data: weekly }] = await Promise.all([
    supabase
      .from("attendance_logs")
      .select("id, clock_in, clock_out, duration_minutes, notes")
      .eq("user_id", profile.id)
      .is("clock_out", null)
      .order("clock_in", { ascending: false })
      .limit(1)
      .maybeSingle(),
    supabase
      .from("attendance_logs")
      .select("id, clock_in, clock_out, duration_minutes, notes")
      .eq("user_id", profile.id)
      .order("clock_in", { ascending: false })
      .limit(20),
    supabase
      .from("attendance_logs")
      .select("duration_minutes")
      .eq("user_id", profile.id)
      .gte("clock_in", ws)
      .not("clock_out", "is", null),
  ]);

  const weekMinutes = (weekly ?? []).reduce(
    (sum, l: { duration_minutes: number | null }) => sum + (l.duration_minutes ?? 0),
    0
  );
  const sessionsThisWeek = (weekly ?? []).length;

  return (
    <PageEnter className="max-w-4xl">
      <p className="text-xs font-mono uppercase tracking-[0.18em] text-[var(--color-brand-700)] mb-3">
        Attendance
      </p>
      <h2 className="text-3xl mb-2">
        {openLog ? (
          <>You&apos;re <span className="italic">on the clock</span>.</>
        ) : (
          <>Ready to start the day?</>
        )}
      </h2>
      <p className="text-[var(--color-ink-muted)]">
        Clock in when you start, clock out when you wrap. Your week&apos;s total lives at the bottom.
      </p>

      {/* Clock card */}
      <section className="mt-8 rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] p-6">
        {openLog ? (
          <div className="flex flex-col md:flex-row md:items-end gap-6 md:gap-10">
            <div className="flex-1">
              <p className="text-xs font-mono uppercase tracking-widest text-[var(--color-ink-subtle)] mb-2">
                Current session
              </p>
              <LiveTimer startIso={openLog.clock_in} />
              <p className="mt-2 text-sm text-[var(--color-ink-muted)]">
                Started {formatDistanceToNow(new Date(openLog.clock_in))} ago
                <span className="mx-1.5 text-[var(--color-ink-subtle)]">·</span>
                {format(new Date(openLog.clock_in), "h:mm a")}
              </p>
            </div>
            <div className="md:w-80">
              <ClockOutForm />
            </div>
          </div>
        ) : (
          <div className="flex flex-col md:flex-row md:items-center gap-6 md:gap-10">
            <div className="flex-1">
              <p className="text-xs font-mono uppercase tracking-widest text-[var(--color-ink-subtle)] mb-2">
                Not clocked in
              </p>
              <p className="text-lg text-[var(--color-ink)]">
                Press clock in to start tracking.
              </p>
            </div>
            <ClockInButton />
          </div>
        )}
      </section>

      {/* This week */}
      <section className="mt-10">
        <h3 className="text-xl mb-4">This week</h3>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-px bg-[var(--color-border)] border border-[var(--color-border)] rounded-lg overflow-hidden">
          <Stat label="Hours" value={formatMinutes(weekMinutes)} />
          <Stat label="Sessions closed" value={String(sessionsThisWeek)} />
          <Stat label="Week starting" value={format(weekStart(), "MMM d")} />
        </div>
      </section>

      {/* Recent logs */}
      <section className="mt-10">
        <h3 className="text-xl mb-4">Recent</h3>
        {!recent || recent.length === 0 ? (
          <EmptyLogs />
        ) : (
          <ul className="rounded-lg border border-[var(--color-border)] divide-y divide-[var(--color-border)] overflow-hidden bg-[var(--color-surface)]">
            {recent.map((l: Log) => (
              <li key={l.id} className="px-4 py-3 flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-6">
                <div className="flex-1 min-w-0">
                  <p className="text-sm text-[var(--color-ink)]">
                    {format(new Date(l.clock_in), "EEE MMM d · h:mm a")}
                    {l.clock_out ? (
                      <>
                        <span className="mx-1.5 text-[var(--color-ink-subtle)]">→</span>
                        <span>{format(new Date(l.clock_out), "h:mm a")}</span>
                      </>
                    ) : (
                      <span className="ml-2 text-xs font-mono uppercase tracking-widest text-[var(--color-brand-700)]">
                        Open
                      </span>
                    )}
                  </p>
                  {l.notes ? (
                    <p className="text-xs text-[var(--color-ink-subtle)] mt-0.5 truncate">
                      {l.notes}
                    </p>
                  ) : null}
                </div>
                <p className="text-sm font-mono tabular-nums text-[var(--color-ink-muted)] sm:w-24 sm:text-right">
                  {l.duration_minutes != null ? formatMinutes(l.duration_minutes) : "—"}
                </p>
              </li>
            ))}
          </ul>
        )}
      </section>
    </PageEnter>
  );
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

function EmptyLogs() {
  return (
    <div className="rounded-lg border border-dashed border-[var(--color-border-strong)] p-10 text-center bg-[var(--color-surface)]">
      <p className="text-[var(--color-ink)] mb-1">No logs yet.</p>
      <p className="text-sm text-[var(--color-ink-muted)]">
        Your first clock-in will show up here.
      </p>
    </div>
  );
}
