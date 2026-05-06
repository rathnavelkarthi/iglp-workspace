"use client";

import { useActionState, useEffect, useRef } from "react";
import { toast } from "sonner";
import { createTask, type TaskState } from "@/lib/tasks/actions";
import { mondayOf } from "@/lib/tasks/types";

type Member = { id: string; full_name: string | null; email: string; department: string | null };

export function AssignTaskForm({ members }: { members: Member[] }) {
  const [state, formAction, isPending] = useActionState<TaskState | null, FormData>(createTask, null);
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (!state) return;
    if (state.ok) {
      toast.success(state.message);
      formRef.current?.reset();
    } else {
      toast.error(state.message);
    }
  }, [state]);

  return (
    <form
      ref={formRef}
      action={formAction}
      className="grid grid-cols-1 md:grid-cols-2 gap-4 rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] p-6"
    >
      <label className="md:col-span-2">
        <span className="text-xs font-mono uppercase tracking-widest text-[var(--color-ink-subtle)]">Title</span>
        <input
          name="title"
          required
          maxLength={200}
          placeholder="What needs to get done?"
          className="mt-1.5 w-full h-10 rounded-md border border-[var(--color-border)] bg-[var(--color-canvas)] px-3 text-sm focus:border-[var(--color-brand-500)] focus:outline-none"
        />
      </label>

      <label className="md:col-span-2">
        <span className="text-xs font-mono uppercase tracking-widest text-[var(--color-ink-subtle)]">Description (markdown OK)</span>
        <textarea
          name="description"
          rows={4}
          maxLength={5000}
          className="mt-1.5 w-full rounded-md border border-[var(--color-border)] bg-[var(--color-canvas)] px-3 py-2 text-sm focus:border-[var(--color-brand-500)] focus:outline-none"
        />
      </label>

      <label>
        <span className="text-xs font-mono uppercase tracking-widest text-[var(--color-ink-subtle)]">Assign to</span>
        <select
          name="assigned_to"
          required
          className="mt-1.5 w-full h-10 rounded-md border border-[var(--color-border)] bg-[var(--color-canvas)] px-3 text-sm focus:border-[var(--color-brand-500)] focus:outline-none"
        >
          <option value="">Pick a teammate…</option>
          {members.map((m) => (
            <option key={m.id} value={m.id}>
              {(m.full_name ?? m.email)}{m.department ? ` · ${m.department}` : ""}
            </option>
          ))}
        </select>
      </label>

      <label>
        <span className="text-xs font-mono uppercase tracking-widest text-[var(--color-ink-subtle)]">Priority</span>
        <select
          name="priority"
          defaultValue="normal"
          className="mt-1.5 w-full h-10 rounded-md border border-[var(--color-border)] bg-[var(--color-canvas)] px-3 text-sm focus:border-[var(--color-brand-500)] focus:outline-none"
        >
          <option value="low">Low</option>
          <option value="normal">Normal</option>
          <option value="high">High</option>
        </select>
      </label>

      <label>
        <span className="text-xs font-mono uppercase tracking-widest text-[var(--color-ink-subtle)]">Due date</span>
        <input
          name="due_date"
          type="date"
          className="mt-1.5 w-full h-10 rounded-md border border-[var(--color-border)] bg-[var(--color-canvas)] px-3 text-sm focus:border-[var(--color-brand-500)] focus:outline-none"
        />
      </label>

      <label>
        <span className="text-xs font-mono uppercase tracking-widest text-[var(--color-ink-subtle)]">Week of (Monday)</span>
        <input
          name="week_of"
          type="date"
          defaultValue={mondayOf()}
          className="mt-1.5 w-full h-10 rounded-md border border-[var(--color-border)] bg-[var(--color-canvas)] px-3 text-sm focus:border-[var(--color-brand-500)] focus:outline-none"
        />
      </label>

      <div className="md:col-span-2 flex justify-end">
        <button
          type="submit"
          disabled={isPending}
          className="inline-flex items-center justify-center h-10 px-6 rounded-md bg-[var(--color-brand-600)] hover:bg-[var(--color-brand-700)] text-white text-sm font-medium transition-colors disabled:opacity-60"
        >
          {isPending ? "Assigning…" : "Assign task"}
        </button>
      </div>
    </form>
  );
}
