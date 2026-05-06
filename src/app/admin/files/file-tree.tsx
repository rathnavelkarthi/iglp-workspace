"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import {
  ChevronRight,
  ChevronDown,
  User,
  Folder,
  Download,
  Trash2,
} from "lucide-react";
import { formatBytes, fileIconHint } from "@/lib/files/format";
import { getDownloadUrl, deleteFile } from "@/lib/files/actions";
import { format } from "date-fns";

type FileItem = {
  id: string;
  bucket: string;
  storage_path: string;
  filename: string;
  mime_type: string | null;
  size_bytes: number | null;
  created_at: string;
};

type UserNode = {
  userId: string;
  name: string;
  email: string;
  buckets: Record<string, FileItem[]>;
};

export function FileTree({ users }: { users: UserNode[] }) {
  return (
    <div className="rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] divide-y divide-[var(--color-border)] overflow-hidden">
      {users.length === 0 ? (
        <div className="p-10 text-center text-sm text-[var(--color-ink-muted)]">
          No files uploaded yet.
        </div>
      ) : (
        users.map((u) => <UserFolder key={u.userId} user={u} />)
      )}
    </div>
  );
}

function UserFolder({ user }: { user: UserNode }) {
  const [open, setOpen] = useState(false);
  const totalFiles = Object.values(user.buckets).reduce(
    (s, arr) => s + arr.length,
    0
  );

  return (
    <div>
      <button
        onClick={() => setOpen(!open)}
        className="w-full flex items-center gap-3 px-4 py-3 hover:bg-[var(--color-surface-muted)] transition-colors text-left"
      >
        {open ? (
          <ChevronDown className="size-4 text-[var(--color-ink-subtle)] shrink-0" />
        ) : (
          <ChevronRight className="size-4 text-[var(--color-ink-subtle)] shrink-0" />
        )}
        <User className="size-4 text-[var(--color-brand-600)] shrink-0" />
        <span className="text-sm font-medium text-[var(--color-ink)] truncate">
          {user.name}
        </span>
        <span className="text-xs font-mono text-[var(--color-ink-subtle)] truncate">
          {user.email}
        </span>
        <span className="ml-auto text-xs font-mono text-[var(--color-ink-subtle)] shrink-0">
          {totalFiles} files
        </span>
      </button>

      {open && (
        <div className="pl-8 pb-2">
          {Object.entries(user.buckets).map(([bucket, files]) => (
            <BucketFolder key={bucket} bucket={bucket} files={files} />
          ))}
        </div>
      )}
    </div>
  );
}

function BucketFolder({ bucket, files }: { bucket: string; files: FileItem[] }) {
  const [open, setOpen] = useState(false);

  return (
    <div>
      <button
        onClick={() => setOpen(!open)}
        className="w-full flex items-center gap-2 px-3 py-2 hover:bg-[var(--color-surface-muted)] transition-colors rounded text-left"
      >
        {open ? (
          <ChevronDown className="size-3.5 text-[var(--color-ink-subtle)]" />
        ) : (
          <ChevronRight className="size-3.5 text-[var(--color-ink-subtle)]" />
        )}
        <Folder className="size-3.5 text-amber-500" />
        <span className="text-xs font-mono uppercase tracking-wider text-[var(--color-ink-muted)]">
          {bucket}
        </span>
        <span className="ml-auto text-xs font-mono text-[var(--color-ink-subtle)]">
          {files.length}
        </span>
      </button>

      {open && (
        <ul className="pl-6 space-y-0.5 pb-1">
          {files.map((f) => (
            <FileLeaf key={f.id} file={f} />
          ))}
        </ul>
      )}
    </div>
  );
}

function FileLeaf({ file }: { file: FileItem }) {
  const [isPending, startTransition] = useTransition();

  const handleDownload = () => {
    startTransition(async () => {
      const { url, error } = await getDownloadUrl(file.bucket, file.storage_path);
      if (error || !url) {
        toast.error(error ?? "Failed to get download URL");
        return;
      }
      window.open(url, "_blank");
    });
  };

  const handleDelete = () => {
    if (!confirm(`Delete "${file.filename}"?`)) return;
    startTransition(async () => {
      const r = await deleteFile(file.id);
      if (r.ok) toast.success(r.message);
      else toast.error(r.message);
    });
  };

  return (
    <li className="flex items-center gap-2 px-3 py-1.5 rounded hover:bg-[var(--color-surface-muted)] transition-colors group">
      <span className="text-sm shrink-0">{fileIconHint(file.mime_type)}</span>
      <span className="text-sm text-[var(--color-ink)] truncate flex-1">
        {file.filename}
      </span>
      <span className="text-[10px] font-mono text-[var(--color-ink-subtle)] shrink-0">
        {formatBytes(file.size_bytes)}
      </span>
      <span className="text-[10px] font-mono text-[var(--color-ink-subtle)] shrink-0 hidden sm:inline">
        {format(new Date(file.created_at), "MMM d")}
      </span>
      <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity shrink-0">
        <button
          onClick={handleDownload}
          disabled={isPending}
          className="text-[var(--color-ink-subtle)] hover:text-[var(--color-brand-600)] transition-colors p-0.5"
          aria-label="Download"
        >
          <Download className="size-3.5" />
        </button>
        <button
          onClick={handleDelete}
          disabled={isPending}
          className="text-[var(--color-ink-subtle)] hover:text-[var(--color-danger)] transition-colors p-0.5"
          aria-label="Delete"
        >
          <Trash2 className="size-3.5" />
        </button>
      </div>
    </li>
  );
}
