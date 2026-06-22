"use client";

import { useState } from "react";
import { FolderTree, Upload } from "lucide-react";
import { FileTree } from "./file-tree";
import { UploadForm } from "@/app/app/files/upload-form";
import { FileRow } from "@/app/app/files/file-row";

type FileEntry = {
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
  buckets: Record<string, FileEntry[]>;
};

type MyFile = FileEntry & {
  uploaded_by: string;
  uploader: { full_name: string | null; email: string } | null;
};

export function AdminFilesClient({
  users,
  myTaskFiles,
  myResearchFiles,
  currentUserId,
  totalFiles,
}: {
  users: UserNode[];
  myTaskFiles: MyFile[];
  myResearchFiles: MyFile[];
  currentUserId: string;
  totalFiles: number;
}) {
  const [tab, setTab] = useState<"browse" | "uploads">("browse");

  const myCount = myTaskFiles.length + myResearchFiles.length;

  const tabs = [
    { key: "browse" as const, label: "Browse Team Files", icon: FolderTree },
    { key: "uploads" as const, label: "My Uploads", icon: Upload },
  ];

  return (
    <div className="mt-8">
      <div className="flex gap-1 border-b border-[var(--color-border)] mb-6">
        {tabs.map((t) => (
          <button
            key={t.key}
            onClick={() => setTab(t.key)}
            className={`inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium border-b-2 transition-colors -mb-px ${
              tab === t.key
                ? "border-[var(--color-brand-600)] text-[var(--color-brand-700)]"
                : "border-transparent text-[var(--color-ink-muted)] hover:text-[var(--color-ink)]"
            }`}
          >
            <t.icon className="size-4" />
            {t.label}
            {t.key === "browse" && totalFiles > 0 ? (
              <span className="text-xs font-mono bg-[var(--color-surface-muted)] px-1.5 py-0.5 rounded">
                {totalFiles}
              </span>
            ) : null}
            {t.key === "uploads" && myCount > 0 ? (
              <span className="text-xs font-mono bg-[var(--color-surface-muted)] px-1.5 py-0.5 rounded">
                {myCount}
              </span>
            ) : null}
          </button>
        ))}
      </div>

      {tab === "browse" && <FileTree users={users} />}

      {tab === "uploads" && (
        <div>
          <Section
            title="Task deliverables"
            subtitle="Visible to you and other admins."
            bucket="task-files"
            files={myTaskFiles}
            currentUserId={currentUserId}
          />
          <Section
            title="Research docs"
            subtitle="Visible to your department and admins."
            bucket="research-docs"
            files={myResearchFiles}
            currentUserId={currentUserId}
          />
        </div>
      )}
    </div>
  );
}

function Section({
  title,
  subtitle,
  bucket,
  files,
  currentUserId,
}: {
  title: string;
  subtitle: string;
  bucket: "task-files" | "research-docs";
  files: MyFile[];
  currentUserId: string;
}) {
  return (
    <section className="mt-2 first:mt-0 mb-10">
      <div className="mb-4">
        <h3 className="text-xl">{title}</h3>
        <p className="text-sm text-[var(--color-ink-subtle)]">{subtitle}</p>
      </div>
      <UploadForm bucket={bucket} />
      <div className="mt-4">
        {files.length === 0 ? (
          <p className="text-sm text-[var(--color-ink-subtle)] italic px-1">
            No files yet.
          </p>
        ) : (
          <ul className="rounded-lg border border-[var(--color-border)] divide-y divide-[var(--color-border)] overflow-hidden bg-[var(--color-surface)]">
            {files.map((f) => (
              <FileRow
                key={f.id}
                file={{
                  id: f.id,
                  bucket: f.bucket,
                  storage_path: f.storage_path,
                  filename: f.filename,
                  mime_type: f.mime_type,
                  size_bytes: f.size_bytes,
                  created_at: f.created_at,
                  uploader_name:
                    f.uploader?.full_name ?? f.uploader?.email ?? null,
                  can_delete: f.uploaded_by === currentUserId,
                }}
              />
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
