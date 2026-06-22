"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { saveJournalEntry } from "@/lib/journal/actions";
import { MOOD_OPTIONS, type DailyLog, type JournalMood } from "@/lib/journal/types";

export function JournalForm({
  today,
  existing,
}: {
  today: string;
  existing: DailyLog | null;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [mood, setMood] = useState<JournalMood | "">(existing?.mood ?? "");

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    startTransition(async () => {
      const result = await saveJournalEntry({}, formData);
      if (result.error) {
        toast.error(result.error);
        return;
      }
      toast.success(existing ? "Entry updated." : "Logged. Nice work today.");
      router.refresh();
    });
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-5"
    >
      <input type="hidden" name="log_date" value={today} />

      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="text-lg">
            {existing ? "Today's entry" : "What did you do today?"}
          </h3>
          <p className="text-xs text-[var(--color-ink-subtle)]">
            {new Date(today).toLocaleDateString(undefined, {
              weekday: "long",
              month: "long",
              day: "numeric",
            })}
          </p>
        </div>
        {existing && (
          <span className="text-[10px] font-mono uppercase tracking-wider text-[var(--color-brand-700)] bg-[var(--color-brand-100)] px-2 py-1 rounded">
            Editing
          </span>
        )}
      </div>

      <textarea
        name="content"
        required
        defaultValue={existing?.content ?? ""}
        rows={8}
        placeholder="Wrapped the dashboard refactor, reviewed two PRs, drafted the Q3 plan…"
        className="w-full rounded-md border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--color-brand-300)] resize-y"
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-4">
        <div>
          <label className="text-xs font-mono uppercase tracking-wider text-[var(--color-ink-subtle)] mb-1.5 block">
            Hours worked (optional)
          </label>
          <input
            type="number"
            name="hours"
            step="0.25"
            min="0"
            max="24"
            defaultValue={existing?.hours ?? ""}
            placeholder="e.g. 7.5"
            className="w-full rounded-md border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--color-brand-300)]"
          />
        </div>
        <div>
          <label className="text-xs font-mono uppercase tracking-wider text-[var(--color-ink-subtle)] mb-1.5 block">
            How was the day?
          </label>
          <div className="flex gap-1.5">
            {MOOD_OPTIONS.map((m) => (
              <button
                key={m.value}
                type="button"
                onClick={() => setMood(mood === m.value ? "" : m.value)}
                className={`flex-1 rounded-md border px-2 py-2 text-xs transition-colors ${
                  mood === m.value
                    ? "border-[var(--color-brand-600)] bg-[var(--color-brand-100)] text-[var(--color-brand-800)]"
                    : "border-[var(--color-border)] hover:border-[var(--color-brand-400)]"
                }`}
                aria-pressed={mood === m.value}
              >
                <span className="block text-base">{m.emoji}</span>
                <span className="block">{m.label}</span>
              </button>
            ))}
          </div>
          <input type="hidden" name="mood" value={mood} />
        </div>
      </div>

      <div className="flex justify-end mt-4">
        <button
          type="submit"
          disabled={pending}
          className="inline-flex items-center justify-center rounded-md bg-[var(--color-brand-600)] px-4 py-2 text-sm font-medium text-white hover:bg-[var(--color-brand-700)] transition-colors disabled:opacity-60"
        >
          {pending ? "Saving…" : existing ? "Update entry" : "Log today"}
        </button>
      </div>
    </form>
  );
}
