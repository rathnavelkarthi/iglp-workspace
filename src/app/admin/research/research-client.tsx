"use client";

import { useState } from "react";
import { FlaskConical, Newspaper } from "lucide-react";
import { ResearchTabs } from "@/app/app/research/research-tabs";

type SavedItem = {
  id: string;
  title: string;
  url: string | null;
  query: string | null;
  summary: string | null;
  created_at: string;
};

type ReportRow = {
  id: string;
  user_id: string;
  topic: string | null;
  query: string | null;
  report_md: string | null;
  sources: unknown;
  created_at: string;
  user: { id: string; full_name: string | null; email: string } | null;
};

export function AdminResearchClient({
  saved,
  reports,
}: {
  saved: SavedItem[];
  reports: ReportRow[];
}) {
  const [tab, setTab] = useState<"studio" | "team">("studio");

  const tabs = [
    { key: "studio" as const, label: "Research Studio", icon: FlaskConical },
    { key: "team" as const, label: "Team Reports", icon: Newspaper },
  ];

  return (
    <div className="mt-8">
      <div className="flex gap-1 border-b border-[var(--color-border)] mb-6">
        {tabs.map((t) => (
          <button
            key={t.key}
            onClick={() => setTab(t.key)}
            className={`inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium border-b-2 transition-colors -mb-px ${
              tab === t.key
                ? "border-[var(--color-brand-600)] text-[var(--color-brand-700)]"
                : "border-transparent text-[var(--color-ink-muted)] hover:text-[var(--color-ink)]"
            }`}
          >
            <t.icon className="size-4" />
            {t.label}
            {t.key === "team" && reports.length > 0 ? (
              <span className="text-xs font-mono bg-[var(--color-surface-muted)] px-1.5 py-0.5 rounded">
                {reports.length}
              </span>
            ) : null}
          </button>
        ))}
      </div>

      {tab === "studio" && <ResearchTabs saved={saved} />}

      {tab === "team" && (
        <div>
          {reports.length === 0 ? (
            <div className="rounded-lg border border-dashed border-[var(--color-border-strong)] p-10 text-center bg-[var(--color-surface)]">
              <p className="text-[var(--color-ink)]">No research reports yet.</p>
              <p className="text-sm text-[var(--color-ink-muted)]">
                Employees can generate them from{" "}
                <span className="font-mono">/app/research</span>.
              </p>
            </div>
          ) : (
            <ul className="space-y-3 max-h-[70vh] overflow-y-auto pr-1">
              {reports.map((item) => {
                const sourceCount = Array.isArray(item.sources)
                  ? item.sources.length
                  : 0;
                const preview = (item.report_md ?? "").slice(0, 220);
                return (
                  <li
                    key={item.id}
                    className="rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] p-4"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-medium text-[var(--color-ink)]">
                          {item.topic ?? item.query ?? "Untitled report"}
                        </p>
                        {item.query && item.topic ? (
                          <p className="text-xs font-mono text-[var(--color-ink-subtle)] mt-0.5 truncate">
                            Query: {item.query}
                          </p>
                        ) : null}
                        {preview ? (
                          <p className="text-sm text-[var(--color-ink-muted)] mt-2 line-clamp-3">
                            {preview}
                            {(item.report_md?.length ?? 0) > 220 ? "…" : ""}
                          </p>
                        ) : null}
                        {sourceCount > 0 ? (
                          <p className="text-[10px] uppercase tracking-wider font-mono text-[var(--color-ink-subtle)] mt-2">
                            {sourceCount} source{sourceCount === 1 ? "" : "s"}
                          </p>
                        ) : null}
                      </div>
                      <div className="text-right shrink-0">
                        <p className="text-xs text-[var(--color-ink-muted)]">
                          {item.user?.full_name ?? item.user?.email ?? "Unknown"}
                        </p>
                        <p className="text-[10px] font-mono text-[var(--color-ink-subtle)]">
                          {new Date(item.created_at).toLocaleDateString()}
                        </p>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
