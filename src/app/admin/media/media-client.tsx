"use client";

import { useState } from "react";
import { Sparkles, Images } from "lucide-react";
import { MediaStudio } from "@/app/app/media/media-studio";
import { formatBytes } from "@/lib/files/format";
import type { GeneratedMedia, MediaBatch } from "@/lib/media/types";

type MediaWithUrl = GeneratedMedia & { signedUrl: string | null };
type SavedResearch = { id: string; title: string; content: string; summary: string | null };

type GalleryRow = {
  id: string;
  prompt: string;
  aspect_ratio: string;
  size_bytes: number | null;
  created_at: string;
  signedUrl: string | null;
  creator?: { full_name: string | null; email: string } | null;
};

export function AdminMediaClient({
  myGallery,
  myBatches,
  savedResearch,
  teamGallery,
}: {
  myGallery: MediaWithUrl[];
  myBatches: MediaBatch[];
  savedResearch: SavedResearch[];
  teamGallery: GalleryRow[];
}) {
  const [tab, setTab] = useState<"studio" | "team">("studio");

  const tabs = [
    { key: "studio" as const, label: "Media Studio", icon: Sparkles },
    { key: "team" as const, label: "Team Gallery", icon: Images },
  ];

  return (
    <div className="mt-8">
      <div className="flex gap-1 border-b border-[var(--color-border)] mb-6">
        {tabs.map((t) => (
          <button
            key={t.key}
            onClick={() => setTab(t.key)}
            className={`inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium border-b-2 transition-colors -mb-px ${
              tab === t.key
                ? "border-[var(--color-brand-600)] text-[var(--color-brand-700)]"
                : "border-transparent text-[var(--color-ink-muted)] hover:text-[var(--color-ink)]"
            }`}
          >
            <t.icon className="size-4" />
            {t.label}
            {t.key === "team" && teamGallery.length > 0 ? (
              <span className="text-xs font-mono bg-[var(--color-surface-muted)] px-1.5 py-0.5 rounded">
                {teamGallery.length}
              </span>
            ) : null}
          </button>
        ))}
      </div>

      {tab === "studio" && (
        <MediaStudio
          gallery={myGallery}
          batches={myBatches}
          savedResearch={savedResearch}
        />
      )}

      {tab === "team" && (
        <div>
          {teamGallery.length === 0 ? (
            <div className="rounded-lg border border-dashed border-[var(--color-border-strong)] p-10 text-center bg-[var(--color-surface)]">
              <p className="text-[var(--color-ink)]">No team media yet.</p>
            </div>
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
              {teamGallery.map((m) => (
                <div
                  key={m.id}
                  className="rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] overflow-hidden"
                >
                  {m.signedUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={m.signedUrl}
                      alt={m.prompt}
                      className="w-full aspect-square object-cover"
                    />
                  ) : (
                    <div className="w-full aspect-square grid place-items-center bg-[var(--color-surface-muted)]">
                      <p className="text-xs text-[var(--color-ink-subtle)]">No preview</p>
                    </div>
                  )}
                  <div className="p-3">
                    <p className="text-xs text-[var(--color-ink)] line-clamp-2">{m.prompt}</p>
                    <p className="text-[10px] text-[var(--color-ink-muted)] mt-1">
                      {m.creator?.full_name ?? m.creator?.email ?? "Unknown"}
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
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
