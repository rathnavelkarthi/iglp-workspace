import { requireUser } from "@/lib/auth/session";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { PageEnter } from "@/components/motion";
// Reuse the shared gallery component from admin — it handles filtering,
// upload form toggling, delete confirmations, and the responsive grid.
import { ProductsGallery } from "@/app/admin/products/products-gallery";
import type { Product } from "@/lib/products/types";

export const dynamic = "force-dynamic";

export default async function EmployeeProductsPage() {
  const profile = await requireUser();
  const supabase = await createSupabaseServerClient();

  const { data: rawProducts } = await supabase
    .from("products")
    .select(
      "*, uploader:profiles!products_uploaded_by_fkey(id, full_name, email)",
    )
    .eq("uploaded_by", profile.id)
    .order("created_at", { ascending: false })
    .limit(200);

  // Normalise the uploader join (Supabase may return an array for FK joins)
  // and generate short-lived signed URLs for each product in parallel.
  const products: (Product & { signedUrl: string | null })[] =
    await Promise.all(
      (rawProducts ?? []).map(async (p) => {
        const uploaderRaw = p.uploader as unknown;
        const uploader = Array.isArray(uploaderRaw)
          ? ((uploaderRaw[0] as
              | { id: string; full_name: string | null; email: string }
              | undefined) ?? null)
          : (uploaderRaw as {
              id: string;
              full_name: string | null;
              email: string;
            } | null);

        const { data: urlData } = await supabase.storage
          .from("products")
          .createSignedUrl(p.storage_path, 3600);

        return { ...p, uploader, signedUrl: urlData?.signedUrl ?? null };
      }),
    );

  return (
    <PageEnter className="max-w-6xl">
      {/* ── Page header ── */}
      <div className="mb-8">
        <p className="text-xs font-mono uppercase tracking-[0.18em] text-[var(--color-brand-700)] mb-3">
          Products
        </p>
        <h2 className="text-3xl mb-1">
          My products{" "}
          <span className="text-[var(--color-ink-subtle)] text-xl font-mono">
            · {products.length}
          </span>
        </h2>
        <p className="text-[var(--color-ink-muted)]">
          Your uploaded product images and assets.
        </p>
      </div>

      {/* ── Gallery (upload form + grid) ── */}
      {/* isAdmin={false} hides the uploader chip filter and per-card uploader label */}
      <ProductsGallery products={products} isAdmin={false} />
    </PageEnter>
  );
}
