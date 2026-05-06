"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { format } from "date-fns";
import { Search } from "lucide-react";
import { searchAllMessages, type AdminSearchHit } from "@/lib/chat/actions";

export function AdminMessageSearch() {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<AdminSearchHit[] | null>(null);
  const [pending, start] = useTransition();

  function run() {
    const q = query.trim();
    if (!q) {
      setResults(null);
      return;
    }
    start(async () => {
      const hits = await searchAllMessages(q);
      setResults(hits);
    });
  }

  return (
    <div className="px-3 py-3 border-b border-[var(--color-border)] bg-[var(--color-surface)]">
      <div className="flex items-center gap-2">
        <div className="relative flex-1">
          <Search className="size-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-[var(--color-ink-subtle)]" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") run();
            }}
            placeholder="Search all messages…"
            className="w-full rounded-md border border-[var(--color-border)] bg-[var(--color-canvas)] pl-8 pr-3 py-2 text-sm focus:outline-none focus:border-[var(--color-brand-500)]"
          />
        </div>
        <button
          type="button"
          onClick={run}
          disabled={pending}
          className="text-xs font-medium rounded-md bg-[var(--color-brand-700)] text-white px-3 py-2 hover:bg-[var(--color-brand-800)] disabled:opacity-50"
        >
          {pending ? "…" : "Search"}
        </button>
      </div>

      {results !== null ? (
        <div className="mt-3 max-h-72 overflow-y-auto rounded-md border border-[var(--color-border)] divide-y divide-[var(--color-border)] bg-[var(--color-canvas)]">
          {results.length === 0 ? (
            <p className="px-3 py-4 text-xs italic text-[var(--color-ink-subtle)]">
              No matches.
            </p>
          ) : (
            results.map((hit) => (
              <Link
                key={hit.message_id}
                href={`/admin/chat/${hit.conversation_id}#m-${hit.message_id}`}
                className="block px-3 py-2 hover:bg-[var(--color-surface-muted)]"
              >
                <p className="text-xs text-[var(--color-ink)] line-clamp-2">
                  {hit.snippet}
                </p>
                <p className="mt-1 text-[10px] font-mono text-[var(--color-ink-subtle)]">
                  {hit.sender_name ?? "—"} ·{" "}
                  {format(new Date(hit.created_at), "MMM d, h:mm a")}
                </p>
              </Link>
            ))
          )}
        </div>
      ) : null}
    </div>
  );
}
