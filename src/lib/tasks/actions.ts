"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { requireAdmin, requireUser } from "@/lib/auth/session";
import { sendTaskAssignedEmail } from "@/lib/email/send";
import type { TaskStatus } from "./types";

const CreateTaskSchema = z.object({
  title: z.string().trim().min(1, "Title required").max(200),
  description: z.string().trim().max(5000).optional().or(z.literal("")),
  assigned_to: z.string().uuid("Pick an assignee"),
  priority: z.enum(["low", "normal", "high"]).default("normal"),
  due_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional().or(z.literal("")),
  week_of: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional().or(z.literal("")),
});

export type TaskState = { ok: boolean; message: string };

export async function createTask(
  _prev: TaskState | null,
  formData: FormData
): Promise<TaskState> {
  const admin = await requireAdmin();
  const parsed = CreateTaskSchema.safeParse({
    title: formData.get("title") ?? "",
    description: formData.get("description") ?? "",
    assigned_to: formData.get("assigned_to") ?? "",
    priority: (formData.get("priority") ?? "normal") as string,
    due_date: formData.get("due_date") ?? "",
    week_of: formData.get("week_of") ?? "",
  });

  if (!parsed.success) {
    return { ok: false, message: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  const supabase = await createSupabaseServerClient();

  const { data: assignee } = await supabase
    .from("profiles")
    .select("id, email, full_name, department")
    .eq("id", parsed.data.assigned_to)
    .maybeSingle();

  const { data: inserted, error } = await supabase
    .from("tasks")
    .insert({
      title: parsed.data.title,
      description: parsed.data.description || null,
      assigned_to: parsed.data.assigned_to,
      assigned_by: admin.id,
      department: assignee?.department ?? null,
      priority: parsed.data.priority,
      due_date: parsed.data.due_date || null,
      week_of: parsed.data.week_of || null,
    })
    .select("id")
    .single();

  if (error) return { ok: false, message: error.message };

  // Best-effort email (swallowed errors)
  if (assignee?.email) {
    await sendTaskAssignedEmail({
      to: assignee.email,
      recipientName: assignee.full_name,
      taskTitle: parsed.data.title,
      taskDescription: parsed.data.description || null,
      dueDate: parsed.data.due_date || null,
      taskId: inserted.id,
    });
  }

  revalidatePath("/admin/tasks");
  revalidatePath("/app/tasks");
  return { ok: true, message: "Task assigned." };
}

/* ------------------------------------------------------------------ */
/* Admin: full task edit                                               */
/* ------------------------------------------------------------------ */
const UpdateTaskSchema = z.object({
  id: z.string().uuid(),
  title: z.string().trim().min(1, "Title required").max(200),
  description: z.string().trim().max(5000).optional().or(z.literal("")),
  assigned_to: z.string().uuid("Pick an assignee"),
  priority: z.enum(["low", "normal", "high"]).default("normal"),
  status: z.enum(["todo", "in_progress", "review", "done"]).default("todo"),
  due_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional().or(z.literal("")),
  week_of: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional().or(z.literal("")),
});

export async function updateTask(
  _prev: TaskState | null,
  formData: FormData
): Promise<TaskState> {
  await requireAdmin();
  const parsed = UpdateTaskSchema.safeParse({
    id: formData.get("id") ?? "",
    title: formData.get("title") ?? "",
    description: formData.get("description") ?? "",
    assigned_to: formData.get("assigned_to") ?? "",
    priority: (formData.get("priority") ?? "normal") as string,
    status: (formData.get("status") ?? "todo") as string,
    due_date: formData.get("due_date") ?? "",
    week_of: formData.get("week_of") ?? "",
  });

  if (!parsed.success) {
    return { ok: false, message: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  const supabase = await createSupabaseServerClient();
  const { data: assignee } = await supabase
    .from("profiles")
    .select("department")
    .eq("id", parsed.data.assigned_to)
    .maybeSingle();

  const { error } = await supabase
    .from("tasks")
    .update({
      title: parsed.data.title,
      description: parsed.data.description || null,
      assigned_to: parsed.data.assigned_to,
      department: assignee?.department ?? null,
      priority: parsed.data.priority,
      status: parsed.data.status,
      due_date: parsed.data.due_date || null,
      week_of: parsed.data.week_of || null,
      completed_at: parsed.data.status === "done" ? new Date().toISOString() : null,
    })
    .eq("id", parsed.data.id);

  if (error) return { ok: false, message: error.message };

  revalidatePath("/admin/tasks");
  revalidatePath("/app/tasks");
  return { ok: true, message: "Task updated." };
}

const UpdateStatusSchema = z.object({
  id: z.string().uuid(),
  status: z.enum(["todo", "in_progress", "review", "done"]),
});

export async function updateTaskStatus(
  id: string,
  status: TaskStatus
): Promise<TaskState> {
  await requireUser();
  const parsed = UpdateStatusSchema.safeParse({ id, status });
  if (!parsed.success) return { ok: false, message: "Invalid" };

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase
    .from("tasks")
    .update({ status: parsed.data.status })
    .eq("id", parsed.data.id);

  if (error) return { ok: false, message: error.message };

  revalidatePath("/app/tasks");
  revalidatePath("/admin/tasks");
  return { ok: true, message: "Updated" };
}

export async function deleteTask(id: string): Promise<TaskState> {
  await requireAdmin();
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.from("tasks").delete().eq("id", id);
  if (error) return { ok: false, message: error.message };
  revalidatePath("/admin/tasks");
  revalidatePath("/app/tasks");
  return { ok: true, message: "Deleted" };
}
