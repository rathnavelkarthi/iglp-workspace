"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Trash2, FileIcon } from "lucide-react";
import { deleteProduct } from "@/lib/products/actions";
import type { Product } from "@/lib/products/types";

type Props = {
  product: Product;
  signedUrl: string | null;
  canDelete: boolean;
  uploaderName: string;
  formattedDate: string;
  formattedSize: string;
};

export function ProductCard({
  product,
  signedUrl,
  canDelete,
  uploaderName,
  formattedDate,
  formattedSize,
}: Props) {
  const [confirming, setConfirming] = useState(false);
  const [isPending, startTransition] = useTransition();

  const isImage = product.mime_type?.startsWith("image/") ?? false;
  const ext = product.filename.split(".").pop()?.toUpperCase() ?? "FILE";

  function onDelete() {
    if (!confirming) {
      setConfirming(true);
      // Auto-reset confirm state after 3 s if user doesn't click again
      setTimeout(() => setConfirming(false), 3000);
      return;
    }
    startTransition(async () => {
      const res = await deleteProduct(product.id);
      if (res.ok) toast.success(res.message);
      else toast.error(res.message);
      setConfirming(false);
    });
  }

  return (
    <article className="group rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] overflow-hidden flex flex-col">
      {/* Thumbnail */}
      <div className="relative h-48 bg-[var(--color-surface-muted)] overflow-hidden">
        {isImage && signedUrl ? (
          <img
            src={signedUrl}
            alt={product.name}
            className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
          />
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center gap-2">
            <FileIcon className="size-10 text-[var(--color-ink-subtle)]" />
            <span className="text-xs font-mono font-semibold text-[var(--color-ink-subtle)] tracking-widest">
              {ext}
            </span>
          </div>
        )}
      </div>

      {/* Card body */}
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
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div>
            <p className="text-[10px] text-[var(--color-ink-subtle)]">
              {uploaderName}
            </p>
            <p className="text-[10px] font-mono text-[var(--color-ink-subtle)]">
              {formattedDate} · {formattedSize}
            </p>
          </div>

          {canDelete && (
            <button
              onClick={onDelete}
              disabled={isPending}
              title={confirming ? "Click again to confirm deletion" : "Delete product"}
              aria-label="Delete product"
              className={`inline-flex items-center gap-1 h-7 rounded-md border text-xs font-medium transition-colors disabled:opacity-50 ${
                confirming
                  ? "px-2.5 border-red-300 bg-red-50 text-red-700 hover:bg-red-100 dark:bg-red-950/30 dark:border-red-800 dark:text-red-300"
                  : "size-7 border-[var(--color-border)] text-[var(--color-ink-subtle)] hover:text-red-600 hover:border-red-300 hover:bg-red-50 dark:hover:bg-red-950/30"
              }`}
            >
              <Trash2 className="size-3.5 shrink-0" />
              {confirming && (isPending ? "Deleting…" : "Confirm")}
            </button>
          )}
        </div>
      </div>
    </article>
  );
}
