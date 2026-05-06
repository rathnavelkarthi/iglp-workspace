"use client";

import { useActionState, useEffect, useRef } from "react";
import { toast } from "sonner";
import { X } from "lucide-react";
import { updateTask, type TaskState } from "@/lib/tasks/actions";
import type { Task } from "@/lib/tasks/types";

type Member = {
  id: string;
  full_name: string | null;
  email: string;
  department: string | null;
};

export function EditTaskForm({
  task,
  members,
  onClose,
}: {
  task: Task;
  members: Member[];
  onClose: () => void;
}) {
  const [state, formAction, isPending] = useActionState<TaskState | null, FormData>(
    updateTask,
    null
  );
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (!state) return;
    if (state.ok) {
      toast.success(state.message);
      onClose();
    } else {
      toast.error(state.message);
    }
  }, [state, onClose]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
      <div className="w-full max-w-lg rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] shadow-lg">
        <div className="flex items-center justify-between border-b border-[var(--color-border)] px-5 py-3">
          <h3 className="text-sm font-medium">Edit task</h3>
          <button
            onClick={onClose}
            className="text-[var(--color-ink-subtle)] hover:text-[var(--color-ink)] transition-colors"
          >
            <X className="size-4" />
          </button>
        </div>

        <form ref={formRef} action={formAction} className="p-5 space-y-4">
          <input type="hidden" name="id" value={task.id} />

          <label className="block">
            <span className="text-xs font-mono uppercase tracking-widest text-[var(--color-ink-subtle)]">
              Title
            </span>
            <input
              name="title"
              required
              maxLength={200}
              defaultValue={task.title}
              className="mt-1.5 w-full h-10 rounded-md border border-[var(--color-border)] bg-[var(--color-canvas)] px-3 text-sm focus:border-[var(--color-brand-500)] focus:outline-none"
            />
          </label>

          <label className="block">
            <span className="text-xs font-mono uppercase tracking-widest text-[var(--color-ink-subtle)]">
              Description
            </span>
            <textarea
              name="description"
              rows={3}
              maxLength={5000}
              defaultValue={task.description ?? ""}
              className="mt-1.5 w-full rounded-md border border-[var(--color-border)] bg-[var(--color-canvas)] px-3 py-2 text-sm focus:border-[var(--color-brand-500)] focus:outline-none"
            />
          </label>

          <div className="grid grid-cols-2 gap-4">
            <label>
              <span className="text-xs font-mono uppercase tracking-widest text-[var(--color-ink-subtle)]">
                Assign to
              </span>
              <select
                name="assigned_to"
                required
                defaultValue={task.assigned_to}
                className="mt-1.5 w-full h-10 rounded-md border border-[var(--color-border)] bg-[var(--color-canvas)] px-3 text-sm focus:border-[var(--color-brand-500)] focus:outline-none"
              >
                {members.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.full_name ?? m.email}
                    {m.department ? ` · ${m.department}` : ""}
                  </option>
                ))}
              </select>
            </label>

            <label>
              <span className="text-xs font-mono uppercase tracking-widest text-[var(--color-ink-subtle)]">
                Status
              </span>
              <select
                name="status"
                defaultValue={task.status}
                className="mt-1.5 w-full h-10 rounded-md border border-[var(--color-border)] bg-[var(--color-canvas)] px-3 text-sm focus:border-[var(--color-brand-500)] focus:outline-none"
              >
                <option value="todo">Todo</option>
                <option value="in_progress">In progress</option>
                <option value="review">Review</option>
                <option value="done">Done</option>
              </select>
            </label>

            <label>
              <span className="text-xs font-mono uppercase tracking-widest text-[var(--color-ink-subtle)]">
                Priority
              </span>
              <select
                name="priority"
                defaultValue={task.priority}
                className="mt-1.5 w-full h-10 rounded-md border border-[var(--color-border)] bg-[var(--color-canvas)] px-3 text-sm focus:border-[var(--color-brand-500)] focus:outline-none"
              >
                <option value="low">Low</option>
                <option value="normal">Normal</option>
                <option value="high">High</option>
              </select>
            </label>

            <label>
              <span className="text-xs font-mono uppercase tracking-widest text-[var(--color-ink-subtle)]">
                Due date
              </span>
              <input
                name="due_date"
                type="date"
                defaultValue={task.due_date ?? ""}
                className="mt-1.5 w-full h-10 rounded-md border border-[var(--color-border)] bg-[var(--color-canvas)] px-3 text-sm focus:border-[var(--color-brand-500)] focus:outline-none"
              />
            </label>
          </div>

          <input type="hidden" name="week_of" value={task.week_of ?? ""} />

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="h-10 px-4 rounded-md text-sm text-[var(--color-ink-muted)] hover:bg-[var(--color-surface-muted)] transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isPending}
              className="h-10 px-6 rounded-md bg-[var(--color-brand-600)] hover:bg-[var(--color-brand-700)] text-white text-sm font-medium transition-colors disabled:opacity-60"
            >
              {isPending ? "Saving…" : "Save changes"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
