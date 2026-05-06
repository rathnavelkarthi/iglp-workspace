import { requireUser } from "@/lib/auth/session";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { createSupabaseAdminClient } from "@/lib/supabase/server";
import { PageEnter } from "@/components/motion";
import { MediaStudio } from "./media-studio";

export const dynamic = "force-dynamic";

export default async function MediaPage() {
  const profile = await requireUser();
  const supabase = await createSupabaseServerClient();
  const admin = createSupabaseAdminClient();

  const [{ data: media }, { data: batches }, { data: savedResearch }] =
    await Promise.all([
      supabase
        .from("generated_media")
        .select("id, prompt, aspect_ratio, model, storage_path, filename, size_bytes, copy_text, batch_id, created_at")
        .eq("generated_by", profile.id)
        .order("created_at", { ascending: false })
        .limit(50),
      supabase
        .from("media_batches")
        .select("id, title, schedule_type, total_images, completed_images, status, created_at")
        .eq("created_by", profile.id)
        .order("created_at", { ascending: false })
        .limit(20),
      supabase
        .from("research")
        .select("id, title, content, summary")
        .eq("saved_by", profile.id)
        .order("created_at", { ascending: false })
        .limit(50),
    ]);

  // Generate signed URLs for gallery images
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
        Media Studio
      </p>
      <h2 className="text-3xl mb-2">Create visuals with AI.</h2>
      <p className="text-[var(--color-ink-muted)]">
        Generate images for posters and social media. Use reference images,
        batch-generate, or turn research into posts.
      </p>

      <div className="mt-8">
        <MediaStudio
          gallery={mediaWithUrls}
          batches={batches ?? []}
          savedResearch={savedResearch ?? []}
        />
      </div>
    </PageEnter>
  );
}
