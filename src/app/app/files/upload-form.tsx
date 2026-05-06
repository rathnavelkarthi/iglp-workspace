"use client";

import { useActionState, useEffect, useRef } from "react";
import { toast } from "sonner";
import { uploadFile, type FileState } from "@/lib/files/actions";
import { UploadCloud } from "lucide-react";

export function UploadForm({ bucket }: { bucket: "task-files" | "research-docs" | "avatars" }) {
  const [state, formAction, isPending] = useActionState<FileState | null, FormData>(uploadFile, null);
  const formRef = useRef<HTMLFormElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!state) return;
    if (state.ok) {
      toast.success(state.message);
      formRef.current?.reset();
    } else {
      toast.error(state.message);
    }
  }, [state]);

  return (
    <form
      ref={formRef}
      action={formAction}
      className="rounded-lg border border-dashed border-[var(--color-border-strong)] bg-[var(--color-surface)] p-6 flex flex-col sm:flex-row items-start sm:items-center gap-4"
    >
      <input type="hidden" name="bucket" value={bucket} />
      <div className="size-10 rounded-md bg-[var(--color-brand-100)] text-[var(--color-brand-800)] grid place-items-center shrink-0">
        <UploadCloud className="size-5" />
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm text-[var(--color-ink)]">Upload a file</p>
        <p className="text-xs text-[var(--color-ink-subtle)] mt-0.5">
          PDF, MD, DOCX, XLSX, ZIP, PNG/JPG/WEBP · max 20MB
        </p>
        <input
          ref={inputRef}
          name="file"
          type="file"
          required
          className="mt-2 block text-xs text-[var(--color-ink-muted)] file:mr-3 file:rounded file:border-0 file:bg-[var(--color-surface-muted)] file:px-3 file:py-1.5 file:text-xs file:font-mono file:uppercase file:tracking-widest file:text-[var(--color-ink-muted)] hover:file:bg-[var(--color-border)] cursor-pointer"
        />
      </div>
      <button
        type="submit"
        disabled={isPending}
        className="inline-flex items-center justify-center h-10 px-5 rounded-md bg-[var(--color-brand-600)] hover:bg-[var(--color-brand-700)] text-white text-sm font-medium transition-colors disabled:opacity-60"
      >
        {isPending ? "Uploading…" : "Upload"}
      </button>
    </form>
  );
}
