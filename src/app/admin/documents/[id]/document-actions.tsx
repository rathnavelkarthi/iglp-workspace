"use client";

import { useTransition } from "react";
import { toast } from "sonner";
import {
  Loader2,
  ArrowRight,
  CheckCircle2,
  XCircle,
  Ban,
  IndianRupee,
} from "lucide-react";
import {
  convertDocument,
  setDocumentStatus,
} from "@/lib/documents/actions";
import type { DocumentStatus, DocumentType } from "@/lib/documents/types";

const CONVERSION_PATHS: Record<DocumentType, DocumentType[]> = {
  budgetary_quote: ["quote"],
  quote: ["po", "invoice"],
  po: ["invoice"],
  invoice: [],
};

const TYPE_LABEL: Record<DocumentType, string> = {
  budgetary_quote: "Budgetary",
  quote: "Quote",
  po: "PO",
  invoice: "Invoice",
};

export function DocumentActions({
  id,
  type,
  status,
}: {
  id: string;
  type: DocumentType;
  status: DocumentStatus;
}) {
  const [pending, start] = useTransition();
  const conversions = CONVERSION_PATHS[type];

  const updateStatus = (next: DocumentStatus) =>
    start(async () => {
      try {
        await setDocumentStatus(id, next);
        toast.success(`Marked as ${next}.`);
      } catch (e) {
        toast.error((e as Error).message);
      }
    });

  const convert = (next: DocumentType) =>
    start(async () => {
      try {
        await convertDocument(id, next);
      } catch (e) {
        toast.error((e as Error).message);
      }
    });

  return (
    <section className="rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] p-5 space-y-4">
      <div>
        <h3 className="text-xs font-medium uppercase tracking-wider text-[var(--color-ink-muted)] mb-3">
          Status
        </h3>
        <div className="grid grid-cols-2 gap-2">
          {type === "invoice" ? (
            <ActionBtn
              icon={<IndianRupee className="size-3.5" />}
              label="Mark paid"
              disabled={pending || status === "paid"}
              onClick={() => updateStatus("paid")}
            />
          ) : (
            <ActionBtn
              icon={<CheckCircle2 className="size-3.5" />}
              label="Accepted"
              disabled={pending || status === "accepted"}
              onClick={() => updateStatus("accepted")}
            />
          )}
          <ActionBtn
            icon={<XCircle className="size-3.5" />}
            label="Rejected"
            disabled={pending || status === "rejected"}
            onClick={() => updateStatus("rejected")}
          />
          <ActionBtn
            icon={<Ban className="size-3.5" />}
            label="Void"
            disabled={pending || status === "void"}
            onClick={() => updateStatus("void")}
          />
        </div>
      </div>

      {conversions.length > 0 ? (
        <div className="pt-4 border-t border-[var(--color-border)]">
          <h3 className="text-xs font-medium uppercase tracking-wider text-[var(--color-ink-muted)] mb-3">
            Convert
          </h3>
          <div className="space-y-2">
            {conversions.map((target) => (
              <button
                key={target}
                type="button"
                disabled={pending}
                onClick={() => convert(target)}
                className="w-full inline-flex items-center justify-between gap-2 rounded-md border border-[var(--color-border)] hover:bg-[var(--color-surface-hover)] px-3 py-2 text-sm transition-colors disabled:opacity-60"
              >
                <span>Convert to {TYPE_LABEL[target]}</span>
                {pending ? (
                  <Loader2 className="size-3.5 animate-spin" />
                ) : (
                  <ArrowRight className="size-3.5" />
                )}
              </button>
            ))}
          </div>
        </div>
      ) : null}
    </section>
  );
}

function ActionBtn({
  icon,
  label,
  disabled,
  onClick,
}: {
  icon: React.ReactNode;
  label: string;
  disabled: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className="inline-flex items-center justify-center gap-1.5 rounded-md border border-[var(--color-border)] hover:bg-[var(--color-surface-hover)] px-2.5 py-1.5 text-xs transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
    >
      {icon}
      {label}
    </button>
  );
}
