"use client";

import { useActionState, useEffect, useRef, useTransition } from "react";
import { toast } from "sonner";
import { Loader2, Plus, Check, Clock } from "lucide-react";
import { format, formatDistanceToNow } from "date-fns";
import { createFollowup, completeFollowup } from "@/lib/clients/actions";

type Owner = { id: string; full_name: string | null; email: string };

export function FollowupComposer({
  clientId,
  owners,
}: {
  clientId: string;
  owners: Owner[];
}) {
  const action = createFollowup.bind(null, clientId);
  const [state, formAction, pending] = useActionState(action, null);
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (!state) return;
    if (state.ok) {
      toast.success(state.message);
      formRef.current?.reset();
    } else toast.error(state.message);
  }, [state]);

  return (
    <form ref={formRef} action={formAction} className="space-y-3">
      <input
        name="title"
        required
        placeholder="What needs doing? e.g. Send updated quote"
        className="input"
      />
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <input
          name="due_at"
          type="datetime-local"
          required
          className="input"
        />
        <select name="assigned_to" defaultValue="" className="input">
          <option value="">Unassigned</option>
          {owners.map((o) => (
            <option key={o.id} value={o.id}>
              {o.full_name ?? o.email}
            </option>
          ))}
        </select>
      </div>
      <textarea
        name="body"
        rows={2}
        placeholder="Optional context"
        className="input"
      />
      <div className="flex justify-end">
        <button
          type="submit"
          disabled={pending}
          className="inline-flex items-center gap-2 rounded-md bg-[var(--color-brand-600)] hover:bg-[var(--color-brand-700)] disabled:opacity-60 px-3 py-1.5 text-white text-sm font-medium transition-colors"
        >
          {pending ? (
            <Loader2 className="size-3.5 animate-spin" />
          ) : (
            <Plus className="size-3.5" />
          )}
          Schedule
        </button>
      </div>
    </form>
  );
}

export function FollowupRow({
  clientId,
  followup,
}: {
  clientId: string;
  followup: {
    id: string;
    title: string;
    body: string | null;
    due_at: string;
    status: "open" | "done" | "snoozed";
    assignee: { full_name: string | null; email: string } | null;
    completed_at: string | null;
  };
}) {
  const [pending, start] = useTransition();
  const due = new Date(followup.due_at);
  const isPast = due < new Date() && followup.status === "open";
  const isDone = followup.status === "done";

  return (
    <div className="py-3 flex items-start justify-between gap-3">
      <div className="min-w-0">
        <div className="flex items-center gap-2 flex-wrap">
          <span
            className={`text-sm font-medium ${
              isDone ? "line-through text-[var(--color-ink-subtle)]" : ""
            }`}
          >
            {followup.title}
          </span>
          {isPast ? (
            <span className="text-[10px] font-mono uppercase tracking-wider px-1.5 py-0.5 rounded bg-red-100 text-red-700 dark:bg-red-950/40 dark:text-red-300">
              Overdue
            </span>
          ) : null}
          {isDone ? (
            <span className="text-[10px] font-mono uppercase tracking-wider px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300">
              Done
            </span>
          ) : null}
        </div>
        <div className="text-xs text-[var(--color-ink-muted)] mt-1 flex items-center gap-2 flex-wrap">
          <Clock className="size-3" />
          {format(due, "EEE d MMM, h:mm a")}
          <span>·</span>
          <span>{formatDistanceToNow(due, { addSuffix: true })}</span>
          {followup.assignee ? (
            <>
              <span>·</span>
              <span>
                {followup.assignee.full_name ?? followup.assignee.email}
              </span>
            </>
          ) : null}
        </div>
        {followup.body ? (
          <p className="text-sm text-[var(--color-ink-muted)] mt-2 whitespace-pre-wrap">
            {followup.body}
          </p>
        ) : null}
      </div>
      {!isDone ? (
        <button
          type="button"
          disabled={pending}
          onClick={() =>
            start(async () => {
              try {
                await completeFollowup(clientId, followup.id);
                toast.success("Marked done.");
              } catch (e) {
                toast.error((e as Error).message);
              }
            })
          }
          className="inline-flex items-center justify-center size-8 rounded text-[var(--color-ink-muted)] hover:text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-950/30 transition-colors disabled:opacity-50"
          aria-label="Mark done"
        >
          {pending ? (
            <Loader2 className="size-3.5 animate-spin" />
          ) : (
            <Check className="size-3.5" />
          )}
        </button>
      ) : null}
    </div>
  );
}
