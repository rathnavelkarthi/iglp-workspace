import { requireAdmin } from "@/lib/auth/session";
import { createSupabaseServerClient, createSupabaseAdminClient } from "@/lib/supabase/server";
import { PageEnter } from "@/components/motion";
import { AdminMediaClient } from "./media-client";

export const dynamic = "force-dynamic";

export default async function AdminMediaPage() {
  const profile = await requireAdmin();
  const supabase = await createSupabaseServerClient();
  const admin = createSupabaseAdminClient();

  const [
    { data: myMedia },
    { data: myBatches },
    { data: savedResearch },
    { data: teamMedia },
  ] = await Promise.all([
    supabase
      .from("generated_media")
      .select(
        "id, prompt, aspect_ratio, model, storage_path, filename, size_bytes, copy_text, batch_id, created_at"
      )
      .eq("generated_by", profile.id)
      .order("created_at", { ascending: false })
      .limit(50),
    supabase
      .from("media_batches")
      .select(
        "id, title, schedule_type, total_images, completed_images, status, created_at"
      )
      .eq("created_by", profile.id)
      .order("created_at", { ascending: false })
      .limit(20),
    supabase
      .from("research")
      .select("id, title, content, summary")
      .eq("saved_by", profile.id)
      .order("created_at", { ascending: false })
      .limit(50),
    supabase
      .from("generated_media")
      .select(
        "id, prompt, aspect_ratio, model, storage_path, filename, size_bytes, created_at, creator:profiles!generated_media_generated_by_fkey(full_name, email)"
      )
      .order("created_at", { ascending: false })
      .limit(100),
  ]);

  const myGallery = await Promise.all(
    (myMedia ?? []).map(async (m) => {
      const { data } = await admin.storage
        .from("generated-media")
        .createSignedUrl(m.storage_path, 3600);
      return { ...m, signedUrl: data?.signedUrl ?? null };
    })
  );

  const teamGallery = await Promise.all(
    (teamMedia ?? []).map(async (m) => {
      const { data } = await admin.storage
        .from("generated-media")
        .createSignedUrl(m.storage_path, 3600);
      const creatorRaw = m.creator as unknown;
      const creator = Array.isArray(creatorRaw)
        ? (creatorRaw[0] as { full_name: string | null; email: string } | undefined) ?? null
        : (creatorRaw as { full_name: string | null; email: string } | null);
      return {
        id: m.id,
        prompt: m.prompt,
        aspect_ratio: m.aspect_ratio,
        size_bytes: m.size_bytes,
        created_at: m.created_at,
        signedUrl: data?.signedUrl ?? null,
        creator,
      };
    })
  );

  return (
    <PageEnter className="max-w-6xl">
      <p className="text-xs font-mono uppercase tracking-[0.18em] text-[var(--color-brand-700)] mb-3">
        Media
      </p>
      <h2 className="text-3xl mb-2">Design and oversee team visuals.</h2>
      <p className="text-[var(--color-ink-muted)]">
        Generate promotional designs, run batch campaigns, and turn research into
        posts — or browse {teamGallery.length} image
        {teamGallery.length === 1 ? "" : "s"} created across the team.
      </p>

      <AdminMediaClient
        myGallery={myGallery}
        myBatches={myBatches ?? []}
        savedResearch={savedResearch ?? []}
        teamGallery={teamGallery}
      />
    </PageEnter>
  );
}
