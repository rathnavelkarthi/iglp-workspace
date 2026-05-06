import { requireUser } from "@/lib/auth/session";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { Kanban } from "./kanban";
import type { Task } from "@/lib/tasks/types";
import { format } from "date-fns";
import { PageEnter, StaggerList, StaggerItem } from "@/components/motion";

export const dynamic = "force-dynamic";

export default async function EmployeeTasksPage() {
  const profile = await requireUser();
  const supabase = await createSupabaseServerClient();

  const { data: tasks } = await supabase
    .from("tasks")
    .select("*")
    .eq("assigned_to", profile.id)
    .order("due_date", { ascending: true, nullsFirst: false })
    .order("created_at", { ascending: false });

  const thisWeek = (tasks ?? []) as Task[];
  const openCount = thisWeek.filter((t) => t.status !== "done").length;

  return (
    <PageEnter className="max-w-7xl">
      <p className="text-xs font-mono uppercase tracking-[0.18em] text-[var(--color-brand-700)] mb-3">
        Tasks
      </p>
      <h2 className="text-3xl mb-2">Your board.</h2>
      <p className="text-[var(--color-ink-muted)]">
        {openCount > 0
          ? `${openCount} open · drag cards between lanes to update status.`
          : "Nothing open — nice work. New assignments land here."}
      </p>

      <div className="mt-8">
        <Kanban initial={thisWeek} />
      </div>

      {/* Upcoming dates section — quick glance */}
      {thisWeek.some((t) => t.due_date && t.status !== "done") ? (
        <section className="mt-10">
          <h3 className="text-xl mb-4">Coming up</h3>
          <StaggerList className="rounded-lg border border-[var(--color-border)] divide-y divide-[var(--color-border)] overflow-hidden bg-[var(--color-surface)]">
            {thisWeek
              .filter((t) => t.due_date && t.status !== "done")
              .slice(0, 8)
              .map((t) => (
                <StaggerItem key={t.id}>
                  <div className="px-4 py-3 flex items-center gap-4">
                    <div className="flex-1 min-w-0">
                      <p className="text-sm text-[var(--color-ink)] truncate">{t.title}</p>
                      <p className="text-xs font-mono text-[var(--color-ink-subtle)] mt-0.5">
                        {t.status.replace("_", " ")}
                      </p>
                    </div>
                    <p className="text-xs font-mono text-[var(--color-ink-muted)]">
                      {t.due_date ? format(new Date(t.due_date), "EEE MMM d") : ""}
                    </p>
                  </div>
                </StaggerItem>
              ))}
          </StaggerList>
        </section>
      ) : null}
    </PageEnter>
  );
}
