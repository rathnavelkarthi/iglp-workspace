import { requireAdmin } from "@/lib/auth/session";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { PageEnter } from "@/components/motion";
import { AdminFilesClient } from "./files-client";

export const dynamic = "force-dynamic";

type UploaderJoin = { id: string; full_name: string | null; email: string };

export default async function AdminFilesPage() {
  const profile = await requireAdmin();
  const supabase = await createSupabaseServerClient();

  const [{ data: files }, { data: myTaskFiles }, { data: myResearchFiles }] =
    await Promise.all([
      supabase
        .from("files")
        .select(
          "id, bucket, storage_path, filename, mime_type, size_bytes, created_at, uploaded_by, uploader:profiles!files_uploaded_by_fkey(id, full_name, email)"
        )
        .order("created_at", { ascending: false })
        .limit(500),
      supabase
        .from("files")
        .select(
          "id, bucket, storage_path, filename, mime_type, size_bytes, created_at, uploaded_by, uploader:profiles!files_uploaded_by_fkey(full_name, email)"
        )
        .eq("bucket", "task-files")
        .eq("uploaded_by", profile.id)
        .order("created_at", { ascending: false })
        .limit(50),
      supabase
        .from("files")
        .select(
          "id, bucket, storage_path, filename, mime_type, size_bytes, created_at, uploaded_by, uploader:profiles!files_uploaded_by_fkey(full_name, email)"
        )
        .eq("bucket", "research-docs")
        .eq("uploaded_by", profile.id)
        .order("created_at", { ascending: false })
        .limit(50),
    ]);

  // Group: user → bucket → files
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

  const userMap = new Map<string, UserNode>();

  for (const f of files ?? []) {
    const uid = f.uploaded_by;
    const uploaderRaw = f.uploader as unknown;
    const uploader = Array.isArray(uploaderRaw)
      ? (uploaderRaw[0] as UploaderJoin | undefined)
      : (uploaderRaw as UploaderJoin | null);

    if (!userMap.has(uid)) {
      userMap.set(uid, {
        userId: uid,
        name: uploader?.full_name ?? "Unknown",
        email: uploader?.email ?? "",
        buckets: {},
      });
    }

    const node = userMap.get(uid)!;
    if (!node.buckets[f.bucket]) node.buckets[f.bucket] = [];
    node.buckets[f.bucket].push({
      id: f.id,
      bucket: f.bucket,
      storage_path: f.storage_path,
      filename: f.filename,
      mime_type: f.mime_type,
      size_bytes: f.size_bytes,
      created_at: f.created_at,
    });
  }

  const users = Array.from(userMap.values()).sort((a, b) =>
    a.name.localeCompare(b.name)
  );

  const totalFiles = (files ?? []).length;

  const normalizeMy = (rows: unknown[]) =>
    rows.map((r) => {
      const row = r as {
        id: string;
        bucket: string;
        storage_path: string;
        filename: string;
        mime_type: string | null;
        size_bytes: number | null;
        created_at: string;
        uploaded_by: string;
        uploader: unknown;
      };
      const upRaw = row.uploader;
      const uploader = Array.isArray(upRaw)
        ? (upRaw[0] as { full_name: string | null; email: string } | undefined) ?? null
        : (upRaw as { full_name: string | null; email: string } | null);
      return {
        id: row.id,
        bucket: row.bucket,
        storage_path: row.storage_path,
        filename: row.filename,
        mime_type: row.mime_type,
        size_bytes: row.size_bytes,
        created_at: row.created_at,
        uploaded_by: row.uploaded_by,
        uploader,
      };
    });

  return (
    <PageEnter className="max-w-6xl">
      <p className="text-xs font-mono uppercase tracking-[0.18em] text-[var(--color-brand-700)] mb-3">
        File explorer
      </p>
      <h2 className="text-3xl mb-2">All uploads.</h2>
      <p className="text-[var(--color-ink-muted)]">
        Browse files by team member, or upload your own. {totalFiles} file
        {totalFiles === 1 ? "" : "s"} across {users.length} user
        {users.length === 1 ? "" : "s"}.
      </p>

      <AdminFilesClient
        users={users}
        myTaskFiles={normalizeMy(myTaskFiles ?? [])}
        myResearchFiles={normalizeMy(myResearchFiles ?? [])}
        currentUserId={profile.id}
        totalFiles={totalFiles}
      />
    </PageEnter>
  );
}
