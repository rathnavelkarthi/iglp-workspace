"use client";

import { useTransition } from "react";
import { toast } from "sonner";
import { Download, Trash2 } from "lucide-react";
import { deleteGeneratedMedia } from "@/lib/media/actions";
import { formatBytes } from "@/lib/files/format";
import type { GeneratedMedia } from "@/lib/media/types";

type MediaWithUrl = GeneratedMedia & { signedUrl: string | null };

export function ImageGallery({ items }: { items: MediaWithUrl[] }) {
  if (items.length === 0) {
    return (
      <div className="rounded-lg border border-dashed border-[var(--color-border-strong)] p-10 text-center bg-[var(--color-surface)]">
        <p className="text-[var(--color-ink)]">No generated images yet.</p>
        <p className="text-sm text-[var(--color-ink-muted)]">
          Use the Generate tab to create your first image.
        </p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
      {items.map((item) => (
        <GalleryCard key={item.id} item={item} />
      ))}
    </div>
  );
}

function GalleryCard({ item }: { item: MediaWithUrl }) {
  const [isPending, startTransition] = useTransition();

  const handleDelete = () => {
    if (!confirm("Delete this image?")) return;
    startTransition(async () => {
      const r = await deleteGeneratedMedia(item.id);
      if (r.ok) toast.success(r.message);
      else toast.error(r.message);
    });
  };

  return (
    <div className="rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] overflow-hidden group">
      {item.signedUrl ? (
        <img
          src={item.signedUrl}
          alt={item.prompt}
          className="w-full aspect-square object-cover"
        />
      ) : (
        <div className="w-full aspect-square grid place-items-center bg-[var(--color-surface-muted)]">
          <p className="text-xs text-[var(--color-ink-subtle)]">No preview</p>
        </div>
      )}
      <div className="p-3">
        <p className="text-xs text-[var(--color-ink)] line-clamp-2">{item.prompt}</p>
        <div className="flex items-center justify-between mt-2">
          <span className="text-[10px] font-mono text-[var(--color-ink-subtle)]">
            {item.aspect_ratio} · {formatBytes(item.size_bytes)}
          </span>
          <div className="flex items-center gap-1.5 opacity-0 group-hover:opacity-100 transition-opacity">
            {item.signedUrl && (
              <a
                href={item.signedUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-[var(--color-ink-subtle)] hover:text-[var(--color-brand-600)] transition-colors"
              >
                <Download className="size-3.5" />
              </a>
            )}
            <button
              onClick={handleDelete}
              disabled={isPending}
              className="text-[var(--color-ink-subtle)] hover:text-[var(--color-danger)] transition-colors"
            >
              <Trash2 className="size-3.5" />
            </button>
          </div>
        </div>
        <p className="text-[10px] font-mono text-[var(--color-ink-subtle)] mt-1">
          {new Date(item.created_at).toLocaleDateString()}
        </p>
      </div>
    </div>
  );
}
