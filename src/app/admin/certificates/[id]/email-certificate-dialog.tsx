"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Loader2, Mail } from "lucide-react";
import { emailCertificate } from "@/lib/certificates/actions";

export function EmailCertificateDialog({
  certificateId,
  defaultTo,
  recipientName,
  certNumber,
  certTypeLabel,
}: {
  certificateId: string;
  defaultTo: string;
  recipientName: string;
  certNumber: string;
  certTypeLabel: string;
}) {
  const [open, setOpen] = useState(false);
  const [to, setTo] = useState(defaultTo);
  const [subject, setSubject] = useState(
    `Your ${certTypeLabel.toLowerCase()} from INTERNNATIONAL GARUDAS`
  );
  const [body, setBody] = useState(
    `Hi ${recipientName.split(" ")[0] || "there"},\n\nCongratulations! Please find attached your ${certTypeLabel} (${certNumber}) from INTERNNATIONAL GARUDAS.\n\nWishing you the very best.\n\nINTERNNATIONAL GARUDAS`
  );
  const [pending, start] = useTransition();

  const submit = () => {
    if (!to.trim()) {
      toast.error("Add a recipient email.");
      return;
    }
    start(async () => {
      try {
        await emailCertificate(certificateId, to.trim(), subject, body);
        toast.success("Certificate emailed.");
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
            <h3 className="text-lg mb-1">Send certificate</h3>
            <p className="text-xs text-[var(--color-ink-muted)] mb-5">
              The PDF will be attached automatically.
            </p>

            <div className="space-y-4">
              <label className="block">
                <span className="text-xs font-medium text-[var(--color-ink-muted)] mb-1.5 inline-block">
                  To
                </span>
                <input
                  type="email"
                  value={to}
                  onChange={(e) => setTo(e.target.value)}
                  className="input"
                />
              </label>
              <label className="block">
                <span className="text-xs font-medium text-[var(--color-ink-muted)] mb-1.5 inline-block">
                  Subject
                </span>
                <input
                  type="text"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  className="input"
                />
              </label>
              <label className="block">
                <span className="text-xs font-medium text-[var(--color-ink-muted)] mb-1.5 inline-block">
                  Message
                </span>
                <textarea
                  rows={6}
                  value={body}
                  onChange={(e) => setBody(e.target.value)}
                  className="input"
                />
              </label>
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
