"use client";

import { useMemo, useState } from "react";
import { Calendar, Filter, Users } from "lucide-react";
import { MOOD_OPTIONS, type DailyLog } from "@/lib/journal/types";

type Member = {
  id: string;
  full_name: string | null;
  email: string;
  department: string | null;
  role: string;
};

type LogWithUser = DailyLog & {
  user: (Member & { id: string }) | null;
};

export function AdminJournalClient({
  logs,
  members,
  totalEntries,
  todayCount,
  missingToday,
}: {
  logs: LogWithUser[];
  members: Member[];
  totalEntries: number;
  todayCount: number;
  missingToday: Member[];
}) {
  const [userFilter, setUserFilter] = useState<string>("all");
  const [deptFilter, setDeptFilter] = useState<string>("all");
  const [dateFilter, setDateFilter] = useState<string>("");

  const departments = useMemo(() => {
    const set = new Set<string>();
    for (const m of members) if (m.department) set.add(m.department);
    return Array.from(set).sort();
  }, [members]);

  const filtered = useMemo(() => {
    return logs.filter((l) => {
      if (userFilter !== "all" && l.user_id !== userFilter) return false;
      if (deptFilter !== "all" && l.user?.department !== deptFilter) return false;
      if (dateFilter && l.log_date !== dateFilter) return false;
      return true;
    });
  }, [logs, userFilter, deptFilter, dateFilter]);

  // Group filtered logs by date
  const grouped = useMemo(() => {
    const map = new Map<string, LogWithUser[]>();
    for (const l of filtered) {
      if (!map.has(l.log_date)) map.set(l.log_date, []);
      map.get(l.log_date)!.push(l);
    }
    return Array.from(map.entries());
  }, [filtered]);

  return (
    <div className="mt-8">
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
        <Stat label="Total entries" value={String(totalEntries)} />
        <Stat label="Logged today" value={String(todayCount)} />
        <Stat label="Missing today" value={String(missingToday.length)} accent={missingToday.length > 0} />
        <Stat label="Active team" value={String(members.length)} />
      </div>

      {missingToday.length > 0 && (
        <div className="mb-6 rounded-lg border border-amber-200 bg-amber-50/60 p-4">
          <p className="text-xs font-mono uppercase tracking-wider text-amber-900 mb-2">
            Haven't logged today
          </p>
          <div className="flex flex-wrap gap-1.5">
            {missingToday.map((m) => (
              <span
                key={m.id}
                className="inline-flex items-center px-2 py-0.5 rounded bg-amber-100 text-amber-900 text-xs"
              >
                {m.full_name ?? m.email}
              </span>
            ))}
          </div>
        </div>
      )}

      <div className="rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] p-4 mb-6">
        <div className="flex items-center gap-2 mb-3 text-xs font-mono uppercase tracking-wider text-[var(--color-ink-subtle)]">
          <Filter className="size-3.5" />
          Filters
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div>
            <label className="text-[10px] font-mono uppercase tracking-wider text-[var(--color-ink-subtle)] mb-1 block">
              <Users className="inline size-3 mr-1" /> Person
            </label>
            <select
              value={userFilter}
              onChange={(e) => setUserFilter(e.target.value)}
              className="w-full rounded-md border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-1.5 text-sm"
            >
              <option value="all">Everyone</option>
              {members.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.full_name ?? m.email}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="text-[10px] font-mono uppercase tracking-wider text-[var(--color-ink-subtle)] mb-1 block">
              Department
            </label>
            <select
              value={deptFilter}
              onChange={(e) => setDeptFilter(e.target.value)}
              className="w-full rounded-md border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-1.5 text-sm"
            >
              <option value="all">All departments</option>
              {departments.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="text-[10px] font-mono uppercase tracking-wider text-[var(--color-ink-subtle)] mb-1 block">
              <Calendar className="inline size-3 mr-1" /> Date
            </label>
            <input
              type="date"
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value)}
              className="w-full rounded-md border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-1.5 text-sm"
            />
          </div>
        </div>
        {(userFilter !== "all" || deptFilter !== "all" || dateFilter) && (
          <button
            onClick={() => {
              setUserFilter("all");
              setDeptFilter("all");
              setDateFilter("");
            }}
            className="mt-3 text-xs text-[var(--color-brand-700)] hover:underline"
          >
            Clear filters
          </button>
        )}
      </div>

      {grouped.length === 0 ? (
        <p className="text-sm text-[var(--color-ink-subtle)] italic px-1">
          No journal entries match the current filters.
        </p>
      ) : (
        <div className="space-y-8">
          {grouped.map(([date, entries]) => (
            <section key={date}>
              <div className="flex items-center gap-3 mb-3">
                <h3 className="text-sm font-mono uppercase tracking-wider text-[var(--color-ink-muted)]">
                  {new Date(date).toLocaleDateString(undefined, {
                    weekday: "long",
                    month: "long",
                    day: "numeric",
                    year: "numeric",
                  })}
                </h3>
                <span className="text-xs font-mono bg-[var(--color-surface-muted)] px-1.5 py-0.5 rounded">
                  {entries.length}
                </span>
                <div className="flex-1 border-t border-[var(--color-border)]" />
              </div>
              <ul className="space-y-3">
                {entries.map((log) => (
                  <EntryCard key={log.id} log={log} />
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}

function Stat({
  label,
  value,
  accent = false,
}: {
  label: string;
  value: string;
  accent?: boolean;
}) {
  return (
    <div
      className={`rounded-lg border px-4 py-3 ${
        accent
          ? "border-amber-200 bg-amber-50/40"
          : "border-[var(--color-border)] bg-[var(--color-surface)]"
      }`}
    >
      <p className="text-[10px] font-mono uppercase tracking-wider text-[var(--color-ink-subtle)]">
        {label}
      </p>
      <p className={`text-xl font-medium mt-0.5 ${accent ? "text-amber-900" : ""}`}>
        {value}
      </p>
    </div>
  );
}

function EntryCard({ log }: { log: LogWithUser }) {
  const mood = MOOD_OPTIONS.find((m) => m.value === log.mood);
  const name = log.user?.full_name ?? log.user?.email ?? "Unknown";
  const initials = name
    .split(" ")
    .map((s) => s[0])
    .filter(Boolean)
    .slice(0, 2)
    .join("")
    .toUpperCase();
  return (
    <li className="rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] p-4">
      <div className="flex items-start justify-between gap-3 mb-2">
        <div className="flex items-center gap-3 min-w-0">
          <div className="flex-shrink-0 size-9 rounded-full bg-[var(--color-brand-100)] text-[var(--color-brand-800)] flex items-center justify-center text-xs font-medium">
            {initials || "?"}
          </div>
          <div className="min-w-0">
            <p className="text-sm font-medium truncate">{name}</p>
            <p className="text-[10px] font-mono uppercase tracking-wider text-[var(--color-ink-subtle)]">
              {log.user?.department ?? log.user?.role ?? ""}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 text-xs text-[var(--color-ink-subtle)] flex-shrink-0">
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
