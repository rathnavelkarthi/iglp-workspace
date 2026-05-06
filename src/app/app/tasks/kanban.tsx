"use client";

import { useOptimistic, useTransition } from "react";
import { toast } from "sonner";
import { updateTaskStatus } from "@/lib/tasks/actions";
import { STATUS_LANES, type Task, type TaskStatus } from "@/lib/tasks/types";
import { format } from "date-fns";

export function Kanban({ initial }: { initial: Task[] }) {
  const [tasks, addOptimistic] = useOptimistic<
    Task[],
    { id: string; status: TaskStatus }
  >(initial, (curr, action) =>
    curr.map((t) => (t.id === action.id ? { ...t, status: action.status } : t))
  );
  const [isPending, startTransition] = useTransition();

  function move(id: string, status: TaskStatus) {
    startTransition(async () => {
      addOptimistic({ id, status });
      const r = await updateTaskStatus(id, status);
      if (!r.ok) toast.error(r.message);
    });
  }

  function onDragStart(e: React.DragEvent, id: string) {
    e.dataTransfer.setData("text/task-id", id);
    e.dataTransfer.effectAllowed = "move";
  }
  function onDragOver(e: React.DragEvent) {
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
  }
  function onDrop(e: React.DragEvent, status: TaskStatus) {
    e.preventDefault();
    const id = e.dataTransfer.getData("text/task-id");
    if (id) move(id, status);
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
      {STATUS_LANES.map((lane) => {
        const laneTasks = tasks.filter((t) => t.status === lane.value);
        return (
          <div
            key={lane.value}
            onDragOver={onDragOver}
            onDrop={(e) => onDrop(e, lane.value)}
            className="rounded-lg border border-[var(--color-border)] bg-[var(--color-surface-muted)]/50 p-3 min-h-[16rem]"
          >
            <div className="flex items-center justify-between px-1 mb-3">
              <p className="text-xs font-mono uppercase tracking-widest text-[var(--color-ink-subtle)]">
                {lane.label}
              </p>
              <span className="text-xs font-mono text-[var(--color-ink-subtle)]">
                {laneTasks.length}
              </span>
            </div>
            <div className="space-y-2">
              {laneTasks.map((t) => (
                <article
                  key={t.id}
                  draggable
                  onDragStart={(e) => onDragStart(e, t.id)}
                  className="rounded-md border border-[var(--color-border)] bg-[var(--color-surface)] p-3 cursor-grab active:cursor-grabbing hover:border-[var(--color-border-strong)] transition-colors"
                >
                  <p className="text-sm text-[var(--color-ink)] leading-snug">{t.title}</p>
                  {t.description ? (
                    <p className="text-xs text-[var(--color-ink-subtle)] mt-1 line-clamp-2">
                      {t.description}
                    </p>
                  ) : null}
                  <div className="mt-3 flex items-center justify-between">
                    <PriorityDot priority={t.priority} />
                    {t.due_date ? (
                      <p className="text-xs font-mono text-[var(--color-ink-subtle)]">
                        {format(new Date(t.due_date), "MMM d")}
                      </p>
                    ) : null}
                  </div>

                  {/* Fallback mobile status picker */}
                  <select
                    value={t.status}
                    onChange={(e) => move(t.id, e.target.value as TaskStatus)}
                    disabled={isPending}
                    aria-label="Change status"
                    className="mt-2 w-full h-8 text-xs rounded border border-[var(--color-border)] bg-[var(--color-canvas)] px-2 md:hidden"
                  >
                    {STATUS_LANES.map((o) => (
                      <option key={o.value} value={o.value}>
                        {o.label}
                      </option>
                    ))}
                  </select>
                </article>
              ))}
              {laneTasks.length === 0 ? (
                <p className="text-xs text-[var(--color-ink-subtle)] italic px-2 py-4">
                  Nothing here.
                </p>
              ) : null}
            </div>
          </div>
        );
      })}
    </div>
  );
}

function PriorityDot({ priority }: { priority: Task["priority"] }) {
  const map = {
    low: "bg-[var(--color-ink-subtle)]",
    normal: "bg-[var(--color-brand-500)]",
    high: "bg-[var(--color-danger)]",
  } as const;
  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-mono uppercase tracking-wider text-[var(--color-ink-subtle)]">
      <span className={`size-1.5 rounded-full ${map[priority]}`} />
      {priority}
    </span>
  );
}
