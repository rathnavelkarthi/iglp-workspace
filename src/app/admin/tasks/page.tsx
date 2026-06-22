import { requireAdmin } from "@/lib/auth/session";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { PageEnter } from "@/components/motion";
import { AdminTasksClient } from "./tasks-client";
import type { Task } from "@/lib/tasks/types";

export const dynamic = "force-dynamic";

type TaskRow = Task & {
  assignee: { id: string; full_name: string | null; email: string } | null;
};

export default async function AdminTasksPage() {
  const profile = await requireAdmin();
  const supabase = await createSupabaseServerClient();

  const [{ data: members }, { data: tasks }, { data: myTasks }] = await Promise.all([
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
    supabase
      .from("tasks")
      .select("*")
      .eq("assigned_to", profile.id)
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
        Create tasks for teammates, then jump to your own board to track what&apos;s on your plate.
      </p>

      <AdminTasksClient
        members={memberList}
        allTasks={(tasks ?? []) as TaskRow[]}
        myTasks={(myTasks ?? []) as Task[]}
      />
    </PageEnter>
  );
}
