import { requireAdmin } from "@/lib/auth/session";
import { createSupabaseServerClient, createSupabaseAdminClient } from "@/lib/supabase/server";
import { PageEnter } from "@/components/motion";
import { formatBytes } from "@/lib/files/format";

export const dynamic = "force-dynamic";

export default async function AdminMediaPage() {
  await requireAdmin();
  const supabase = await createSupabaseServerClient();
  const admin = createSupabaseAdminClient();

  const { data: media } = await supabase
    .from("generated_media")
    .select(
      "id, prompt, aspect_ratio, model, storage_path, filename, size_bytes, created_at, creator:profiles!generated_media_generated_by_fkey(full_name, email)"
    )
    .order("created_at", { ascending: false })
    .limit(100);

  // Get signed URLs
  const mediaWithUrls = await Promise.all(
    (media ?? []).map(async (m) => {
      const { data } = await admin.storage
        .from("generated-media")
        .createSignedUrl(m.storage_path, 3600);
      return { ...m, signedUrl: data?.signedUrl ?? null };
    })
  );

  return (
    <PageEnter className="max-w-6xl">
      <p className="text-xs font-mono uppercase tracking-[0.18em] text-[var(--color-brand-700)] mb-3">
        Media
      </p>
      <h2 className="text-3xl mb-2">All generated media.</h2>
      <p className="text-[var(--color-ink-muted)]">
        {(media ?? []).length} images generated across the team.
      </p>

      {(media ?? []).length === 0 ? (
        <div className="mt-10 rounded-lg border border-dashed border-[var(--color-border-strong)] p-10 text-center bg-[var(--color-surface)]">
          <p className="text-[var(--color-ink)]">No generated media yet.</p>
        </div>
      ) : (
        <div className="mt-8 grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {mediaWithUrls.map((m) => {
            const creatorRaw = m.creator as unknown;
            const creator = Array.isArray(creatorRaw) ? creatorRaw[0] as { full_name: string | null; email: string } | undefined : creatorRaw as { full_name: string | null; email: string } | null;
            return (
              <div
                key={m.id}
                className="rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] overflow-hidden"
              >
                {m.signedUrl ? (
                  <img
                    src={m.signedUrl}
                    alt={m.prompt}
                    className="w-full aspect-square object-cover"
                  />
                ) : (
                  <div className="w-full aspect-square grid place-items-center bg-[var(--color-surface-muted)]">
                    <p className="text-xs text-[var(--color-ink-subtle)]">
                      No preview
                    </p>
                  </div>
                )}
                <div className="p-3">
                  <p className="text-xs text-[var(--color-ink)] line-clamp-2">
                    {m.prompt}
                  </p>
                  <p className="text-[10px] text-[var(--color-ink-muted)] mt-1">
                    {creator?.full_name ?? creator?.email ?? "Unknown"}
                  </p>
                  <div className="flex items-center justify-between mt-1">
                    <span className="text-[10px] font-mono text-[var(--color-ink-subtle)]">
                      {m.aspect_ratio} · {formatBytes(m.size_bytes)}
                    </span>
                    <span className="text-[10px] font-mono text-[var(--color-ink-subtle)]">
                      {new Date(m.created_at).toLocaleDateString()}
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </PageEnter>
  );
}
