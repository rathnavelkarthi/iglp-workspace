"use client";

import { useTransition } from "react";
import { toast } from "sonner";
import { Download, Trash2 } from "lucide-react";
import { deleteFile, getDownloadUrl } from "@/lib/files/actions";
import { formatBytes, fileIconHint } from "@/lib/files/format";
import { formatDistanceToNow } from "date-fns";

type Row = {
  id: string;
  bucket: string;
  storage_path: string;
  filename: string;
  mime_type: string | null;
  size_bytes: number | null;
  created_at: string;
  uploader_name: string | null;
  can_delete: boolean;
};

export function FileRow({ file }: { file: Row }) {
  const [isPending, startTransition] = useTransition();

  function onDownload() {
    startTransition(async () => {
      const r = await getDownloadUrl(file.bucket, file.storage_path);
      if (r.url) window.open(r.url, "_blank");
      else toast.error(r.error ?? "Could not get download link.");
    });
  }

  function onDelete() {
    if (!confirm(`Delete ${file.filename}?`)) return;
    startTransition(async () => {
      const r = await deleteFile(file.id);
      if (r.ok) toast.success(r.message);
      else toast.error(r.message);
    });
  }

  return (
    <li className="px-4 py-3 flex items-center gap-4">
      <span className="text-xl select-none">{fileIconHint(file.mime_type)}</span>
      <div className="flex-1 min-w-0">
        <button
          onClick={onDownload}
          disabled={isPending}
          className="text-sm text-[var(--color-ink)] hover:text-[var(--color-brand-700)] transition-colors truncate text-left block w-full"
        >
          {file.filename}
        </button>
        <p className="text-xs font-mono text-[var(--color-ink-subtle)] truncate">
          {formatBytes(file.size_bytes)} · {formatDistanceToNow(new Date(file.created_at))} ago
          {file.uploader_name ? ` · ${file.uploader_name}` : ""}
        </p>
      </div>
      <button
        onClick={onDownload}
        disabled={isPending}
        className="text-[var(--color-ink-subtle)] hover:text-[var(--color-ink)] transition-colors"
        aria-label="Download"
      >
        <Download className="size-4" />
      </button>
      {file.can_delete ? (
        <button
          onClick={onDelete}
          disabled={isPending}
          className="text-[var(--color-ink-subtle)] hover:text-[var(--color-danger)] transition-colors"
          aria-label="Delete"
        >
          <Trash2 className="size-4" />
        </button>
      ) : null}
    </li>
  );
}
