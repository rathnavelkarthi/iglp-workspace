"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useState, useTransition } from "react";
import { Search } from "lucide-react";

const STATUSES = [
  { value: "all", label: "All" },
  { value: "lead", label: "Lead" },
  { value: "contacted", label: "Contacted" },
  { value: "onboarded", label: "Onboarded" },
  { value: "converted", label: "Converted" },
  { value: "dormant", label: "Dormant" },
];

export function ClientsFilter({
  initialQ,
  initialStatus,
}: {
  initialQ: string;
  initialStatus: string;
}) {
  const router = useRouter();
  const sp = useSearchParams();
  const [q, setQ] = useState(initialQ);
  const [status, setStatus] = useState(initialStatus);
  const [, start] = useTransition();

  const apply = (nextQ: string, nextStatus: string) => {
    const params = new URLSearchParams(sp.toString());
    if (nextQ.trim()) params.set("q", nextQ.trim());
    else params.delete("q");
    if (nextStatus && nextStatus !== "all") params.set("status", nextStatus);
    else params.delete("status");
    start(() => router.push(`/admin/clients?${params.toString()}`));
  };

  return (
    <div className="flex items-center gap-3 flex-wrap">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          apply(q, status);
        }}
        className="relative flex-1 min-w-[260px] max-w-md"
      >
        <Search className="size-4 absolute left-3 top-1/2 -translate-y-1/2 text-[var(--color-ink-subtle)]" />
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search company, contact, or email"
          className="input pl-9"
        />
      </form>
      <div className="flex items-center gap-1 rounded-md border border-[var(--color-border)] p-0.5 bg-[var(--color-surface)]">
        {STATUSES.map((s) => {
          const active = s.value === status;
          return (
            <button
              key={s.value}
              type="button"
              onClick={() => {
                setStatus(s.value);
                apply(q, s.value);
              }}
              className={`text-xs px-3 py-1.5 rounded transition-colors ${
                active
                  ? "bg-[var(--color-brand-600)] text-white"
                  : "text-[var(--color-ink-muted)] hover:text-[var(--color-ink)]"
              }`}
            >
              {s.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}
