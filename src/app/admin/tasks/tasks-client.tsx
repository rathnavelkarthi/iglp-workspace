"use client";

import { useState } from "react";
import { ClipboardList, LayoutGrid } from "lucide-react";
import { AssignTaskForm } from "./assign-form";
import { TaskTable } from "./task-table";
import { Kanban } from "@/app/app/tasks/kanban";
import { STATUS_LANES, type Task } from "@/lib/tasks/types";

type Member = {
  id: string;
  full_name: string | null;
  email: string;
  department: string | null;
};

type TaskRow = Task & {
  assignee: { id: string; full_name: string | null; email: string } | null;
};

export function AdminTasksClient({
  members,
  allTasks,
  myTasks,
}: {
  members: Member[];
  allTasks: TaskRow[];
  myTasks: Task[];
}) {
  const [tab, setTab] = useState<"assign" | "board">("assign");

  const tabs = [
    { key: "assign" as const, label: "Assign & Manage", icon: ClipboardList },
    { key: "board" as const, label: "My Board", icon: LayoutGrid },
  ];

  const openMine = myTasks.filter((t) => t.status !== "done").length;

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
            {t.key === "board" && openMine > 0 ? (
              <span className="text-xs font-mono bg-[var(--color-surface-muted)] px-1.5 py-0.5 rounded">
                {openMine}
              </span>
            ) : null}
          </button>
        ))}
      </div>

      {tab === "assign" && (
        <div>
          <section>
            <h3 className="text-xl mb-4">New task</h3>
            <AssignTaskForm members={members} />
          </section>

          <section className="mt-10">
            <h3 className="text-xl mb-4">All tasks · {allTasks.length}</h3>
            {allTasks.length === 0 ? (
              <div className="rounded-lg border border-dashed border-[var(--color-border-strong)] p-10 text-center bg-[var(--color-surface)]">
                <p className="text-[var(--color-ink)]">No tasks yet.</p>
                <p className="text-sm text-[var(--color-ink-muted)]">
                  Use the form above to assign the first one.
                </p>
              </div>
            ) : (
              <TaskTable tasks={allTasks} members={members} />
            )}
          </section>

          <section className="mt-10">
            <h3 className="text-xl mb-4">By lane</h3>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-px bg-[var(--color-border)] border border-[var(--color-border)] rounded-lg overflow-hidden">
              {STATUS_LANES.map((lane) => {
                const count = allTasks.filter((t) => t.status === lane.value).length;
                return (
                  <div key={lane.value} className="bg-[var(--color-surface)] p-5">
                    <p className="text-xs font-mono uppercase tracking-widest text-[var(--color-ink-subtle)]">
                      {lane.label}
                    </p>
                    <p className="mt-2 text-2xl font-serif">{count}</p>
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      )}

      {tab === "board" && (
        <div>
          <p className="text-sm text-[var(--color-ink-muted)] mb-4">
            {openMine > 0
              ? `${openMine} open · drag cards between lanes to update status.`
              : "Nothing assigned to you right now."}
          </p>
          <Kanban initial={myTasks} />
        </div>
      )}
    </div>
  );
}
