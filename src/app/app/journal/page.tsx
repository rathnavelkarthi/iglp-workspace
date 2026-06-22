import { requireUser } from "@/lib/auth/session";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { PageEnter } from "@/components/motion";
import { JournalForm } from "./journal-form";
import { MOOD_OPTIONS, type DailyLog } from "@/lib/journal/types";

export const dynamic = "force-dynamic";

function today() {
  return new Date().toISOString().slice(0, 10);
}

export default async function JournalPage() {
  const profile = await requireUser();
  const supabase = await createSupabaseServerClient();
  const todayStr = today();

  const [{ data: todayLog }, { data: history }] = await Promise.all([
    supabase
      .from("daily_logs")
      .select("*")
      .eq("user_id", profile.id)
      .eq("log_date", todayStr)
      .maybeSingle(),
    supabase
      .from("daily_logs")
      .select("*")
      .eq("user_id", profile.id)
      .order("log_date", { ascending: false })
      .limit(60),
  ]);

  const logs = (history ?? []) as DailyLog[];
  const pastLogs = logs.filter((l) => l.log_date !== todayStr);

  const totalHours = logs.reduce((sum, l) => sum + (Number(l.hours) || 0), 0);
  const streak = computeStreak(logs.map((l) => l.log_date));

  return (
    <PageEnter className="max-w-4xl">
      <p className="text-xs font-mono uppercase tracking-[0.18em] text-[var(--color-brand-700)] mb-3">
        Journal
      </p>
      <h2 className="text-3xl mb-2">Today, in your words.</h2>
      <p className="text-[var(--color-ink-muted)]">
        Capture what you shipped, what slowed you down, what's next.
        One entry per day — you can edit today's any time.
      </p>

      <div className="grid grid-cols-3 gap-3 mt-6">
        <Stat label="Streak" value={`${streak} day${streak === 1 ? "" : "s"}`} />
        <Stat label="Entries" value={String(logs.length)} />
        <Stat label="Total hours" value={totalHours ? totalHours.toFixed(1) : "—"} />
      </div>

      <div className="mt-6">
        <JournalForm today={todayStr} existing={(todayLog as DailyLog | null) ?? null} />
      </div>

      <div className="mt-10">
        <h3 className="text-xl mb-4">Past entries</h3>
        {pastLogs.length === 0 ? (
          <p className="text-sm text-[var(--color-ink-subtle)] italic">
            Nothing yet — your history will appear here as you log each day.
          </p>
        ) : (
          <ul className="space-y-3">
            {pastLogs.map((log) => (
              <EntryCard key={log.id} log={log} />
            ))}
          </ul>
        )}
      </div>
    </PageEnter>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] px-4 py-3">
      <p className="text-[10px] font-mono uppercase tracking-wider text-[var(--color-ink-subtle)]">
        {label}
      </p>
      <p className="text-xl font-medium mt-0.5">{value}</p>
    </div>
  );
}

function EntryCard({ log }: { log: DailyLog }) {
  const mood = MOOD_OPTIONS.find((m) => m.value === log.mood);
  return (
    <li className="rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] p-4">
      <div className="flex items-center justify-between gap-3 mb-2">
        <p className="text-sm font-medium">
          {new Date(log.log_date).toLocaleDateString(undefined, {
            weekday: "short",
            month: "short",
            day: "numeric",
            year: "numeric",
          })}
        </p>
        <div className="flex items-center gap-2 text-xs text-[var(--color-ink-subtle)]">
          {log.hours ? <span className="font-mono">{Number(log.hours).toFixed(1)}h</span> : null}
          {mood ? <span title={mood.label}>{mood.emoji}</span> : null}
        </div>
      </div>
      <p className="text-sm text-[var(--color-ink)] whitespace-pre-wrap">
        {log.content}
      </p>
    </li>
  );
}

function computeStreak(dates: string[]): number {
  if (dates.length === 0) return 0;
  const set = new Set(dates);
  let streak = 0;
  const cursor = new Date();
  while (set.has(cursor.toISOString().slice(0, 10))) {
    streak++;
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
}
