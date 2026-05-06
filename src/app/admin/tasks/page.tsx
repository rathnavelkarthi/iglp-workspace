import { requireAdmin } from "@/lib/auth/session";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { AssignTaskForm } from "./assign-form";
import { TaskTable } from "./task-table";
import { STATUS_LANES } from "@/lib/tasks/types";
import type { Task } from "@/lib/tasks/types";
import { PageEnter } from "@/components/motion";

export const dynamic = "force-dynamic";

type TaskRow = Task & {
  assignee: { id: string; full_name: string | null; email: string } | null;
};

export default async function AdminTasksPage() {
  await requireAdmin();
  const supabase = await createSupabaseServerClient();

  const [{ data: members }, { data: tasks }] = await Promise.all([
    supabase
      .from("profiles")
      .select("id, full_name, email, department")
      .eq("is_active", true)
      .order("full_name", { ascending: true, nullsFirst: false }),
    supabase
      .from("tasks")
      .select("*, assignee:profiles!tasks_assigned_to_fkey(id, full_name, email)")
      .order("created_at", { ascending: false })
      .limit(100),
  ]);

  const memberList = (members ?? []) as {
    id: string;
    full_name: string | null;
    email: string;
    department: string | null;
  }[];

  return (
    <PageEnter className="max-w-6xl">
      <p className="text-xs font-mono uppercase tracking-[0.18em] text-[var(--color-brand-700)] mb-3">
        Tasks
      </p>
      <h2 className="text-3xl mb-2">Assign the week.</h2>
      <p className="text-[var(--color-ink-muted)]">
        Create tasks for teammates. They&apos;ll see them on their kanban board.
      </p>

      <section className="mt-8">
        <h3 className="text-xl mb-4">New task</h3>
        <AssignTaskForm members={memberList} />
      </section>

      <section className="mt-10">
        <h3 className="text-xl mb-4">All tasks · {(tasks ?? []).length}</h3>
        {!tasks || tasks.length === 0 ? (
          <div className="rounded-lg border border-dashed border-[var(--color-border-strong)] p-10 text-center bg-[var(--color-surface)]">
            <p className="text-[var(--color-ink)]">No tasks yet.</p>
            <p className="text-sm text-[var(--color-ink-muted)]">
              Use the form above to assign the first one.
            </p>
          </div>
        ) : (
          <TaskTable
            tasks={tasks as TaskRow[]}
            members={memberList}
          />
        )}
      </section>

      {/* Status summary */}
      <section className="mt-10">
        <h3 className="text-xl mb-4">By lane</h3>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-px bg-[var(--color-border)] border border-[var(--color-border)] rounded-lg overflow-hidden">
          {STATUS_LANES.map((lane) => {
            const count = (tasks ?? []).filter(
              (t) => t.status === lane.value
            ).length;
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
    </PageEnter>
  );
}
