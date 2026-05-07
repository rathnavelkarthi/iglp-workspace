"use client";

import { useActionState, useEffect, useRef, useTransition } from "react";
import { toast } from "sonner";
import { Loader2, Plus, Trash2, Star } from "lucide-react";
import {
  addClientContact,
  deleteClientContact,
} from "@/lib/clients/actions";

export function ContactComposer({ clientId }: { clientId: string }) {
  const action = addClientContact.bind(null, clientId);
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
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <input
          name="name"
          required
          placeholder="Name"
          className="input"
        />
        <input
          name="role"
          placeholder="Role / title"
          className="input"
        />
        <input
          name="email"
          type="email"
          placeholder="Email"
          className="input"
        />
        <input name="phone" type="tel" placeholder="Phone" className="input" />
      </div>
      <div className="flex items-center justify-between gap-3">
        <label className="inline-flex items-center gap-2 text-sm text-[var(--color-ink-muted)]">
          <input type="checkbox" name="is_primary" className="size-3.5" />
          Mark as primary
        </label>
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
          Add contact
        </button>
      </div>
    </form>
  );
}

export function ContactRow({
  clientId,
  contact,
}: {
  clientId: string;
  contact: {
    id: string;
    name: string;
    role: string | null;
    email: string | null;
    phone: string | null;
    is_primary: boolean;
  };
}) {
  const [pending, start] = useTransition();
  return (
    <li className="py-3 flex items-center justify-between gap-3">
      <div className="min-w-0">
        <div className="flex items-center gap-2">
          {contact.is_primary ? (
            <Star className="size-3 text-amber-500 fill-amber-500" />
          ) : null}
          <span className="font-medium text-sm">{contact.name}</span>
          {contact.role ? (
            <span className="text-xs text-[var(--color-ink-subtle)]">
              · {contact.role}
            </span>
          ) : null}
        </div>
        <div className="text-xs text-[var(--color-ink-muted)] truncate">
          {contact.email ?? "—"}
          {contact.phone ? ` · ${contact.phone}` : ""}
        </div>
      </div>
      <button
        type="button"
        disabled={pending}
        onClick={() =>
          start(async () => {
            try {
              await deleteClientContact(clientId, contact.id);
              toast.success("Contact removed.");
            } catch (e) {
              toast.error((e as Error).message);
            }
          })
        }
        className="inline-flex items-center justify-center size-8 rounded text-[var(--color-ink-muted)] hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30 transition-colors disabled:opacity-50"
        aria-label="Remove contact"
      >
        {pending ? (
          <Loader2 className="size-3.5 animate-spin" />
        ) : (
          <Trash2 className="size-3.5" />
        )}
      </button>
    </li>
  );
}
