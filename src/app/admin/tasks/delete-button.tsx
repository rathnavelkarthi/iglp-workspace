"use client";

import { useTransition } from "react";
import { toast } from "sonner";
import { Trash2 } from "lucide-react";
import { deleteTask } from "@/lib/tasks/actions";

export function DeleteTaskButton({ id }: { id: string }) {
  const [isPending, startTransition] = useTransition();
  return (
    <button
      onClick={() => {
        if (!confirm("Delete this task?")) return;
        startTransition(async () => {
          const r = await deleteTask(id);
          if (r.ok) toast.success(r.message);
          else toast.error(r.message);
        });
      }}
      disabled={isPending}
      className="text-[var(--color-ink-subtle)] hover:text-[var(--color-danger)] transition-colors"
      aria-label="Delete task"
    >
      <Trash2 className="size-3.5" />
    </button>
  );
}
