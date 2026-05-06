import { requireAdmin } from "@/lib/auth/session";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { FileTree } from "./file-tree";
import { PageEnter } from "@/components/motion";

export const dynamic = "force-dynamic";

export default async function AdminFilesPage() {
  await requireAdmin();
  const supabase = await createSupabaseServerClient();

  const { data: files } = await supabase
    .from("files")
    .select(
      "id, bucket, storage_path, filename, mime_type, size_bytes, created_at, uploaded_by, uploader:profiles!files_uploaded_by_fkey(id, full_name, email)"
    )
    .order("created_at", { ascending: false })
    .limit(500);

  // Group: user → bucket → files
  type UserNode = {
    userId: string;
    name: string;
    email: string;
    buckets: Record<
      string,
      {
        id: string;
        bucket: string;
        storage_path: string;
        filename: string;
        mime_type: string | null;
        size_bytes: number | null;
        created_at: string;
      }[]
    >;
  };

  const userMap = new Map<string, UserNode>();

  for (const f of files ?? []) {
    const uid = f.uploaded_by;
    const uploaderRaw = f.uploader as unknown;
    const uploader = Array.isArray(uploaderRaw) ? uploaderRaw[0] as { id: string; full_name: string | null; email: string } | undefined : uploaderRaw as { id: string; full_name: string | null; email: string } | null;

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

  return (
    <PageEnter className="max-w-6xl">
      <p className="text-xs font-mono uppercase tracking-[0.18em] text-[var(--color-brand-700)] mb-3">
        File explorer
      </p>
      <h2 className="text-3xl mb-2">All uploads.</h2>
      <p className="text-[var(--color-ink-muted)]">
        Browse files by team member. {totalFiles} files across{" "}
        {users.length} users.
      </p>

      <section className="mt-8">
        <FileTree users={users} />
      </section>
    </PageEnter>
  );
}
