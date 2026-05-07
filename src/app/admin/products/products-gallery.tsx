"use client";

import { useState, useTransition } from "react";
import { format } from "date-fns";
import { Package, Upload, X, Trash2, FileText } from "lucide-react";
import { toast } from "sonner";
import { StaggerList, StaggerItem } from "@/components/motion";
import { deleteProduct } from "@/lib/products/actions";
import { formatBytes, isImageMime } from "@/lib/products/types";
import { UploadForm } from "./upload-form";
import type { Product } from "@/lib/products/types";

// ── Types ────────────────────────────────────────────────────────────────────

type ProductWithUrl = Product & { signedUrl: string | null };

interface ProductsGalleryProps {
  products: ProductWithUrl[];
  isAdmin: boolean;
}

// ── Styles ───────────────────────────────────────────────────────────────────

const CARD_STYLE = `
.prod-input {
  width: 100%;
  border-radius: 0.375rem;
  border: 1px solid var(--color-border-strong);
  background: var(--color-surface);
  padding: 0.5rem 0.75rem;
  font-size: 0.875rem;
  color: var(--color-ink);
}
.prod-input:focus {
  outline: none;
  border-color: var(--color-brand-500);
  box-shadow: 0 0 0 3px color-mix(in oklab, var(--color-brand-500) 20%, transparent);
}
`;

// ── Sub-component: Product card ───────────────────────────────────────────────

function ProductCard({
  product,
  signedUrl,
  uploaderLabel,
  showUploader,
  confirming,
  isPending,
  onDelete,
}: {
  product: ProductWithUrl;
  signedUrl: string | null;
  uploaderLabel: string;
  showUploader: boolean;
  confirming: boolean;
  isPending: boolean;
  onDelete: (id: string) => void;
}) {
  const isImage = isImageMime(product.mime_type);
  const ext = product.filename.split(".").pop()?.toUpperCase() ?? "FILE";
  const formattedDate = format(new Date(product.created_at), "d MMM yyyy");
  const formattedSize = formatBytes(product.size_bytes);

  return (
    <article className="group rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] overflow-hidden flex flex-col shadow-[var(--shadow-xs)] hover:shadow-[var(--shadow-sm)] transition-shadow">
      {/* ── Thumbnail ── */}
      <div className="relative h-48 bg-[var(--color-surface-muted)] overflow-hidden">
        {isImage && signedUrl ? (
          <img
            src={signedUrl}
            alt={product.name}
            className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
          />
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center gap-2">
            <FileText className="size-10 text-[var(--color-ink-subtle)]" />
            <span className="text-xs font-mono font-semibold text-[var(--color-ink-subtle)] tracking-widest">
              {ext}
            </span>
          </div>
        )}
      </div>

      {/* ── Body ── */}
      <div className="p-3 flex flex-col gap-1 flex-1">
        <p
          className="text-sm font-medium text-[var(--color-ink)] truncate"
          title={product.name}
        >
          {product.name}
        </p>

        {product.description && (
          <p
            className="text-xs text-[var(--color-ink-muted)] line-clamp-2"
            title={product.description}
          >
            {product.description}
          </p>
        )}

        <p className="text-[10px] font-mono text-[var(--color-ink-subtle)] truncate mt-auto pt-1">
          {product.filename}
        </p>

        <div className="flex items-end justify-between gap-2 flex-wrap">
          <div>
            {showUploader && (
              <p className="text-[10px] text-[var(--color-ink-subtle)] truncate">
                {uploaderLabel}
              </p>
            )}
            <p className="text-[10px] font-mono text-[var(--color-ink-subtle)]">
              {formattedDate} · {formattedSize}
            </p>
          </div>

          {/* 2-click delete button */}
          <button
            onClick={() => onDelete(product.id)}
            disabled={isPending}
            title={confirming ? "Click again to confirm" : "Delete product"}
            aria-label="Delete product"
            className={[
              "inline-flex items-center gap-1 h-7 rounded-md border text-xs font-medium transition-colors disabled:opacity-50 shrink-0",
              confirming
                ? "px-2.5 border-[var(--color-danger)] bg-red-50 text-red-700 hover:bg-red-100 dark:bg-red-950/30 dark:text-red-400"
                : "size-7 border-[var(--color-border)] text-[var(--color-ink-subtle)] hover:text-red-600 hover:border-red-300 hover:bg-red-50 dark:hover:bg-red-950/30",
            ].join(" ")}
          >
            <Trash2 className="size-3.5 shrink-0" />
            {confirming && (isPending ? "Deleting…" : "Confirm")}
          </button>
        </div>
      </div>
    </article>
  );
}

// ── Main component ────────────────────────────────────────────────────────────

export function ProductsGallery({ products, isAdmin }: ProductsGalleryProps) {
  const [filterUploader, setFilterUploader] = useState<string | null>(null);
  const [showUpload, setShowUpload] = useState(false);
  const [confirming, setConfirming] = useState<string | null>(null);
  const [deletePending, startDelete] = useTransition();

  // ── Derive unique uploaders for filter chips ─────────────────────────────
  const uploaderMap = new Map<string, { id: string; name: string }>();
  for (const p of products) {
    if (p.uploader && !uploaderMap.has(p.uploader.id)) {
      uploaderMap.set(p.uploader.id, {
        id: p.uploader.id,
        name: p.uploader.full_name ?? p.uploader.email,
      });
    }
  }
  const uploaders = Array.from(uploaderMap.values()).sort((a, b) =>
    a.name.localeCompare(b.name),
  );

  // ── Filtered list ─────────────────────────────────────────────────────────
  const filtered = filterUploader
    ? products.filter((p) => p.uploader?.id === filterUploader)
    : products;

  // ── Delete handler (2-click confirm) ─────────────────────────────────────
  function handleDelete(id: string) {
    if (confirming !== id) {
      setConfirming(id);
      // Auto-cancel confirmation after 3 s if user doesn't click again
      setTimeout(
        () => setConfirming((current) => (current === id ? null : current)),
        3000,
      );
      return;
    }
    startDelete(async () => {
      const res = await deleteProduct(id);
      if (res.ok) toast.success(res.message);
      else toast.error(res.message);
      setConfirming(null);
    });
  }

  // ── Chip helper ───────────────────────────────────────────────────────────
  function chipClass(active: boolean) {
    return [
      "inline-flex items-center h-7 px-3 rounded-full text-xs font-medium transition-colors",
      active
        ? "bg-[var(--color-brand-600)] text-white"
        : "border border-[var(--color-border-strong)] bg-[var(--color-surface)] text-[var(--color-ink)] hover:bg-[var(--color-surface-hover)]",
    ].join(" ");
  }

  return (
    <>
      <style>{CARD_STYLE}</style>

      <div className="space-y-6">
        {/* ── Tool bar ── */}
        <div className="flex flex-wrap items-center gap-3">
          {/* Filter chips — admin only when multiple uploaders exist */}
          {isAdmin && uploaders.length > 1 && (
            <div className="flex flex-wrap gap-2 items-center flex-1 min-w-0">
              <span className="text-xs text-[var(--color-ink-subtle)] shrink-0">
                Filter:
              </span>
              <button
                onClick={() => setFilterUploader(null)}
                className={chipClass(filterUploader === null)}
              >
                All
                <span className="ml-1.5 opacity-60">
                  ({products.length})
                </span>
              </button>
              {uploaders.map((u) => {
                const count = products.filter(
                  (p) => p.uploader?.id === u.id,
                ).length;
                return (
                  <button
                    key={u.id}
                    onClick={() =>
                      setFilterUploader((prev) =>
                        prev === u.id ? null : u.id,
                      )
                    }
                    className={chipClass(filterUploader === u.id)}
                  >
                    {u.name}
                    <span className="ml-1.5 opacity-60">({count})</span>
                  </button>
                );
              })}
            </div>
          )}

          {/* Spacer */}
          <div className="flex-1" />

          {/* Upload toggle button */}
          <button
            onClick={() => setShowUpload((v) => !v)}
            className={[
              "inline-flex items-center gap-1.5 h-9 px-4 rounded-md text-sm font-medium transition-colors shrink-0",
              showUpload
                ? "border border-[var(--color-border-strong)] bg-[var(--color-surface)] text-[var(--color-ink)] hover:bg-[var(--color-surface-hover)]"
                : "bg-[var(--color-brand-600)] hover:bg-[var(--color-brand-700)] text-white",
            ].join(" ")}
          >
            {showUpload ? (
              <>
                <X className="size-4" />
                Close
              </>
            ) : (
              <>
                <Upload className="size-4" />
                Upload product +
              </>
            )}
          </button>
        </div>

        {/* ── Upload form (collapsible) ── */}
        {showUpload && (
          <section className="rounded-lg border border-[var(--color-border-strong)] bg-[var(--color-surface-muted)] p-1">
            <UploadForm />
          </section>
        )}

        {/* ── Product grid ── */}
        {filtered.length === 0 ? (
          <div className="rounded-lg border border-dashed border-[var(--color-border-strong)] p-16 text-center bg-[var(--color-surface)]">
            <Package className="size-10 text-[var(--color-ink-subtle)] mx-auto mb-3" />
            <p className="text-[var(--color-ink-muted)] mb-1">
              No products uploaded yet.
            </p>
            <p className="text-sm text-[var(--color-ink-subtle)]">
              Use the &ldquo;Upload product +&rdquo; button above to add your
              first product image or PDF.
            </p>
          </div>
        ) : (
          <StaggerList className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
            {filtered.map((p) => (
              <StaggerItem key={p.id}>
                <ProductCard
                  product={p}
                  signedUrl={p.signedUrl}
                  uploaderLabel={
                    p.uploader?.full_name ?? p.uploader?.email ?? "Unknown"
                  }
                  showUploader={isAdmin}
                  confirming={confirming === p.id}
                  isPending={deletePending && confirming === p.id}
                  onDelete={handleDelete}
                />
              </StaggerItem>
            ))}
          </StaggerList>
        )}
      </div>
    </>
  );
}
