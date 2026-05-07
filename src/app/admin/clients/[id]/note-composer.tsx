"use client";

import { useActionState, useEffect, useRef } from "react";
import { toast } from "sonner";
import { Loader2, Send } from "lucide-react";
import { addClientNote } from "@/lib/clients/actions";

export function NoteComposer({ clientId }: { clientId: string }) {
  const action = addClientNote.bind(null, clientId);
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
    <form ref={formRef} action={formAction} className="space-y-2">
      <textarea
        name="body"
        rows={3}
        required
        placeholder="Log a call, meeting, or update…"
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
            <Send className="size-3.5" />
          )}
          Add note
        </button>
      </div>
    </form>
  );
}
