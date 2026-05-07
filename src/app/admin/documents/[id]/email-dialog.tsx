"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Loader2, Mail } from "lucide-react";
import { emailDocument } from "@/lib/documents/actions";

export function EmailDialog({
  documentId,
  defaultTo,
  defaultSubject,
  defaultBody,
}: {
  documentId: string;
  defaultTo: string;
  defaultSubject: string;
  defaultBody: string;
}) {
  const [open, setOpen] = useState(false);
  const [to, setTo] = useState(defaultTo);
  const [subject, setSubject] = useState(defaultSubject);
  const [body, setBody] = useState(defaultBody);
  const [pending, start] = useTransition();

  const submit = () => {
    if (!to.trim()) {
      toast.error("Add a recipient email.");
      return;
    }
    start(async () => {
      try {
        await emailDocument(documentId, to.trim(), subject, body);
        toast.success("Email sent.");
        setOpen(false);
      } catch (e) {
        toast.error((e as Error).message);
      }
    });
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex items-center gap-2 rounded-md bg-[var(--color-brand-600)] hover:bg-[var(--color-brand-700)] px-3 py-2 text-sm font-medium text-white transition-colors"
      >
        <Mail className="size-3.5" />
        Email
      </button>

      {open ? (
        <div
          className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
          onClick={() => setOpen(false)}
        >
          <div
            className="w-full max-w-lg rounded-lg bg-[var(--color-surface)] border border-[var(--color-border)] shadow-xl p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-lg mb-1">Send document</h3>
            <p className="text-xs text-[var(--color-ink-muted)] mb-5">
              The PDF will be attached automatically.
            </p>

            <div className="space-y-4">
              <Field label="To">
                <input
                  type="email"
                  value={to}
                  onChange={(e) => setTo(e.target.value)}
                  className="input"
                />
              </Field>
              <Field label="Subject">
                <input
                  type="text"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  className="input"
                />
              </Field>
              <Field label="Message">
                <textarea
                  rows={6}
                  value={body}
                  onChange={(e) => setBody(e.target.value)}
                  className="input"
                />
              </Field>
            </div>

            <div className="mt-6 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="rounded-md border border-[var(--color-border)] hover:bg-[var(--color-surface-hover)] px-3 py-2 text-sm transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={pending}
                onClick={submit}
                className="inline-flex items-center gap-2 rounded-md bg-[var(--color-brand-600)] hover:bg-[var(--color-brand-700)] disabled:opacity-60 px-3 py-2 text-sm font-medium text-white transition-colors"
              >
                {pending ? (
                  <Loader2 className="size-3.5 animate-spin" />
                ) : (
                  <Mail className="size-3.5" />
                )}
                Send
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}

function Field({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block">
      <span className="text-xs font-medium text-[var(--color-ink-muted)] mb-1.5 inline-block">
        {label}
      </span>
      {children}
    </label>
  );
}
