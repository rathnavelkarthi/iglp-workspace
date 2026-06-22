"use client";

import { useState } from "react";
import { format } from "date-fns";
import { Pencil } from "lucide-react";
import { DeleteTaskButton } from "./delete-button";
import { EditTaskForm } from "./edit-form";
import type { Task } from "@/lib/tasks/types";

type Member = {
  id: string;
  full_name: string | null;
  email: string;
  department: string | null;
};

type TaskRow = Task & {
  assignee: { id: string; full_name: string | null; email: string } | null;
};

export function TaskTable({
  tasks,
  members,
}: {
  tasks: TaskRow[];
  members: Member[];
}) {
  const [editing, setEditing] = useState<Task | null>(null);

  return (
    <>
      {editing && (
        <EditTaskForm
          task={editing}
          members={members}
          onClose={() => setEditing(null)}
        />
      )}

      {/* Desktop table */}
      <div className="hidden md:block rounded-lg border border-[var(--color-border)] overflow-hidden bg-[var(--color-surface)]">
        <table className="w-full text-sm">
          <thead className="bg-[var(--color-surface-muted)]">
            <tr className="text-left text-xs font-mono uppercase tracking-widest text-[var(--color-ink-subtle)]">
              <th className="px-4 py-2.5 font-medium">Title</th>
              <th className="px-4 py-2.5 font-medium">Assignee</th>
              <th className="px-4 py-2.5 font-medium">Status</th>
              <th className="px-4 py-2.5 font-medium">Priority</th>
              <th className="px-4 py-2.5 font-medium">Due</th>
              <th className="px-4 py-2.5 font-medium" />
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--color-border)]">
            {tasks.map((t) => {
              const overdue = isOverdue(t);
              return (
              <tr
                key={t.id}
                className={`hover:bg-[var(--color-surface-muted)]/50 transition-colors ${
                  overdue ? "bg-red-50/60" : ""
                }`}
              >
                <td className={`px-4 py-3 ${overdue ? "border-l-2 border-l-red-500" : ""}`}>
                  <p className="text-[var(--color-ink)] truncate max-w-md">
                    {t.title}
                  </p>
                  {t.description ? (
                    <p className="text-xs text-[var(--color-ink-subtle)] truncate max-w-md mt-0.5">
                      {t.description}
                    </p>
                  ) : null}
                </td>
                <td className="px-4 py-3 text-xs text-[var(--color-ink-muted)]">
                  {t.assignee?.full_name ?? t.assignee?.email ?? "—"}
                </td>
                <td className="px-4 py-3">
                  <StatusPill status={t.status} />
                </td>
                <td className="px-4 py-3">
                  <PriorityPill priority={t.priority} />
                </td>
                <td className="px-4 py-3 text-xs font-mono">
                  {t.due_date ? (
                    <span className="inline-flex items-center gap-1.5">
                      <span className={overdue ? "text-red-700 font-semibold" : "text-[var(--color-ink-muted)]"}>
                        {format(new Date(t.due_date), "MMM d")}
                      </span>
                      {overdue && (
                        <span className="inline-flex items-center px-1.5 py-0.5 rounded bg-red-100 text-red-800 text-[10px] uppercase tracking-wider">
                          Overdue
                        </span>
                      )}
                    </span>
                  ) : (
                    <span className="text-[var(--color-ink-muted)]">—</span>
                  )}
                </td>
                <td className="px-4 py-3 text-right">
                  <div className="inline-flex items-center gap-2">
                    <button
                      onClick={() => setEditing(t)}
                      className="text-[var(--color-ink-subtle)] hover:text-[var(--color-brand-600)] transition-colors"
                      aria-label="Edit task"
                    >
                      <Pencil className="size-3.5" />
                    </button>
                    <DeleteTaskButton id={t.id} />
                  </div>
                </td>
              </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Mobile cards */}
      <div className="md:hidden space-y-3">
        {tasks.map((t) => {
          const overdue = isOverdue(t);
          return (
          <div
            key={t.id}
            className={`rounded-lg border bg-[var(--color-surface)] p-4 ${
              overdue
                ? "border-red-300 border-l-4 border-l-red-500 bg-red-50/40"
                : "border-[var(--color-border)]"
            }`}
          >
            <div className="flex items-start justify-between gap-3 mb-2">
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium text-[var(--color-ink)] truncate">
                  {t.title}
                </p>
                {t.description ? (
                  <p className="text-xs text-[var(--color-ink-subtle)] truncate mt-0.5">
                    {t.description}
                  </p>
                ) : null}
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setEditing(t)}
                  className="text-[var(--color-ink-subtle)] hover:text-[var(--color-brand-600)] transition-colors"
                >
                  <Pencil className="size-3.5" />
                </button>
                <DeleteTaskButton id={t.id} />
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <StatusPill status={t.status} />
              <PriorityPill priority={t.priority} />
              <span
                className={`font-mono ${
                  overdue ? "text-red-700 font-semibold" : "text-[var(--color-ink-muted)]"
                }`}
              >
                {t.due_date
                  ? format(new Date(t.due_date), "MMM d")
                  : "No due date"}
              </span>
              {overdue && (
                <span className="inline-flex items-center px-1.5 py-0.5 rounded bg-red-100 text-red-800 text-[10px] uppercase tracking-wider">
                  Overdue
                </span>
              )}
            </div>
            <p className="mt-2 text-xs text-[var(--color-ink-subtle)]">
              {t.assignee?.full_name ?? t.assignee?.email ?? "Unassigned"}
            </p>
          </div>
          );
        })}
      </div>
    </>
  );
}

function isOverdue(t: { due_date: string | null; status: Task["status"] }) {
  if (!t.due_date || t.status === "done") return false;
  return new Date(t.due_date) < new Date();
}

function StatusPill({ status }: { status: Task["status"] }) {
  const map: Record<Task["status"], string> = {
    todo: "bg-[var(--color-surface-muted)] text-[var(--color-ink-muted)]",
    in_progress: "bg-[var(--color-brand-100)] text-[var(--color-brand-800)]",
    review: "bg-amber-100 text-amber-900",
    done: "bg-[var(--color-brand-600)] text-white",
  };
  const label: Record<Task["status"], string> = {
    todo: "Todo",
    in_progress: "In progress",
    review: "Review",
    done: "Done",
  };
  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-mono ${map[status]}`}
    >
      {label[status]}
    </span>
  );
}

function PriorityPill({ priority }: { priority: Task["priority"] }) {
  const map: Record<Task["priority"], string> = {
    low: "text-[var(--color-ink-subtle)]",
    normal: "text-[var(--color-ink-muted)]",
    high: "text-[var(--color-danger)]",
  };
  return (
    <span
      className={`text-xs font-mono uppercase tracking-wider ${map[priority]}`}
    >
      {priority}
    </span>
  );
}
