import { requireUser } from "@/lib/auth/session";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { UploadForm } from "./upload-form";
import { FileRow } from "./file-row";
import { PageEnter } from "@/components/motion";

export const dynamic = "force-dynamic";

type FileRowData = {
  id: string;
  bucket: string;
  storage_path: string;
  filename: string;
  mime_type: string | null;
  size_bytes: number | null;
  uploaded_by: string;
  created_at: string;
  uploader: { full_name: string | null; email: string } | null;
};

export default async function EmployeeFilesPage() {
  const profile = await requireUser();
  const supabase = await createSupabaseServerClient();

  const { data: taskFiles } = await supabase
    .from("files")
    .select("*, uploader:profiles!files_uploaded_by_fkey(full_name, email)")
    .eq("bucket", "task-files")
    .order("created_at", { ascending: false })
    .limit(50);

  const { data: researchFiles } = await supabase
    .from("files")
    .select("*, uploader:profiles!files_uploaded_by_fkey(full_name, email)")
    .eq("bucket", "research-docs")
    .order("created_at", { ascending: false })
    .limit(50);

  return (
    <PageEnter className="max-w-5xl">
      <p className="text-xs font-mono uppercase tracking-[0.18em] text-[var(--color-brand-700)] mb-3">
        Files
      </p>
      <h2 className="text-3xl mb-2">Upload and share.</h2>
      <p className="text-[var(--color-ink-muted)]">
        Task deliverables for admin review · research docs shared across your department.
      </p>

      <Section
        title="Task deliverables"
        subtitle="Visible to you and admin."
        bucket="task-files"
        files={taskFiles ?? []}
        currentUserId={profile.id}
      />

      <Section
        title="Research docs"
        subtitle={`Visible to your department (${profile.department ?? "—"}) and admin.`}
        bucket="research-docs"
        files={researchFiles ?? []}
        currentUserId={profile.id}
      />
    </PageEnter>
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
  files: FileRowData[];
  currentUserId: string;
}) {
  return (
    <section className="mt-10">
      <div className="mb-4">
        <h3 className="text-xl">{title}</h3>
        <p className="text-sm text-[var(--color-ink-subtle)]">{subtitle}</p>
      </div>
      <UploadForm bucket={bucket} />
      <div className="mt-4">
        {files.length === 0 ? (
          <p className="text-sm text-[var(--color-ink-subtle)] italic px-1">No files yet.</p>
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
                  uploader_name: f.uploader?.full_name ?? f.uploader?.email ?? null,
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
