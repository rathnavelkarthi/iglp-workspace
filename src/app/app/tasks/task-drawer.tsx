"use client";

import { useTransition } from "react";
import { AnimatePresence, motion } from "motion/react";
import { X } from "lucide-react";
import { format, formatDistanceToNow } from "date-fns";
import { toast } from "sonner";
import { updateTaskStatus } from "@/lib/tasks/actions";
import type { Task, TaskStatus } from "@/lib/tasks/types";
import { STATUS_LANES } from "@/lib/tasks/types";

type TaskDrawerProps = {
  task: Task | null;
  onClose: () => void;
  onStatusChange: (id: string, status: TaskStatus) => void;
};

export function TaskDrawer({ task, onClose, onStatusChange }: TaskDrawerProps) {
  const [isPending, startTransition] = useTransition();

  function handleStatusChange(status: TaskStatus) {
    if (!task) return;
    startTransition(async () => {
      onStatusChange(task.id, status); // optimistic — parent (kanban move()) handles server call
      const r = await updateTaskStatus(task.id, status);
      if (!r.ok) toast.error(r.message);
    });
  }

  const STATUS_STYLES: Record<TaskStatus, string> = {
    todo: "bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300",
    in_progress:
      "bg-blue-100 text-blue-700 dark:bg-blue-950/40 dark:text-blue-300",
    review:
      "bg-amber-100 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300",
    done: "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300",
  };

  return (
    <AnimatePresence>
      {task && (
        <>
          {/* Backdrop */}
          <motion.div
            key="backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={onClose}
            aria-hidden="true"
            className="fixed inset-0 z-40 bg-black/40"
          />

          {/* Drawer */}
          <motion.aside
            key="drawer"
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "spring", damping: 28, stiffness: 300 }}
            role="dialog"
            aria-modal="true"
            aria-label={task.title}
            className="fixed right-0 top-0 bottom-0 z-50 w-full max-w-md flex flex-col bg-[var(--color-surface)] border-l border-[var(--color-border)] shadow-2xl overflow-y-auto"
          >
            {/* Header */}
            <div className="flex items-start justify-between gap-3 p-5 border-b border-[var(--color-border)]">
              <div className="flex-1 min-w-0">
                <p className="text-xs font-mono uppercase tracking-widest text-[var(--color-ink-subtle)] mb-1">
                  Task
                </p>
                <h3 className="text-xl leading-snug">{task.title}</h3>
              </div>
              <button
                autoFocus
                onClick={onClose}
                aria-label="Close"
                className="mt-1 p-1.5 rounded-md text-[var(--color-ink-subtle)] hover:text-[var(--color-ink)] hover:bg-[var(--color-surface-muted)] transition-colors"
              >
                <X className="size-4" />
              </button>
            </div>

            {/* Priority badge */}
            <div className="px-5 pt-4">
              <PriorityBadge priority={task.priority} />
            </div>

            {/* Status selector */}
            <div className="px-5 pt-4">
              <p className="text-xs font-mono uppercase tracking-widest text-[var(--color-ink-subtle)] mb-2">
                Status
              </p>
              <div className="flex flex-wrap gap-2">
                {STATUS_LANES.map((lane) => {
                  const isActive = task.status === lane.value;
                  return (
                    <button
                      key={lane.value}
                      onClick={() => handleStatusChange(lane.value)}
                      disabled={isPending || isActive}
                      className={`px-3 py-1.5 rounded-md text-xs font-medium transition-all ${STATUS_STYLES[lane.value]} ${
                        isActive
                          ? "ring-2 ring-current ring-offset-1"
                          : "opacity-70 hover:opacity-100"
                      }`}
                    >
                      {lane.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Meta fields */}
            <div className="px-5 pt-5 space-y-4">
              <MetaRow
                label="Due date"
                value={
                  task.due_date
                    ? format(new Date(task.due_date), "EEE, MMM d yyyy")
                    : "—"
                }
              />
              <MetaRow
                label="Week of"
                value={
                  task.week_of
                    ? format(new Date(task.week_of), "MMM d yyyy")
                    : "—"
                }
              />
              <MetaRow label="Department" value={task.department ?? "—"} />
              {task.completed_at && (
                <MetaRow
                  label="Completed"
                  value={format(new Date(task.completed_at), "MMM d, h:mm a")}
                />
              )}
            </div>

            {/* Description */}
            <div className="px-5 pt-5">
              <p className="text-xs font-mono uppercase tracking-widest text-[var(--color-ink-subtle)] mb-2">
                Description
              </p>
              {task.description ? (
                <p className="text-sm text-[var(--color-ink)] leading-relaxed whitespace-pre-wrap">
                  {task.description}
                </p>
              ) : (
                <p className="text-sm italic text-[var(--color-ink-subtle)]">
                  No description.
                </p>
              )}
            </div>

            {/* Footer */}
            <div className="mt-auto px-5 py-4 border-t border-[var(--color-border)] text-xs text-[var(--color-ink-subtle)] font-mono">
              Created{" "}
              {formatDistanceToNow(new Date(task.created_at), {
                addSuffix: true,
              })}
            </div>
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}

function MetaRow({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-xs font-mono uppercase tracking-widest text-[var(--color-ink-subtle)] mb-0.5">
        {label}
      </p>
      <p className="text-sm text-[var(--color-ink)]">{value}</p>
    </div>
  );
}

function PriorityBadge({ priority }: { priority: Task["priority"] }) {
  const styles = {
    low: {
      dot: "bg-[var(--color-ink-subtle)]",
      text: "text-[var(--color-ink-subtle)]",
      label: "Low priority",
    },
    normal: {
      dot: "bg-[var(--color-brand-500)]",
      text: "text-[var(--color-brand-700)]",
      label: "Normal priority",
    },
    high: {
      dot: "bg-[var(--color-danger)]",
      text: "text-[var(--color-danger)]",
      label: "High priority",
    },
  }[priority];
  return (
    <span
      className={`inline-flex items-center gap-1.5 text-xs font-mono uppercase tracking-wider ${styles.text}`}
    >
      <span className={`size-2 rounded-full ${styles.dot}`} />
      {styles.label}
    </span>
  );
}
