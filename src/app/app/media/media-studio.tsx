"use client";

import { useState } from "react";
import { Image, Layers, BookOpen, Grid3X3 } from "lucide-react";
import { GeneratePanel } from "./generate-panel";
import { BatchPanel } from "./batch-panel";
import { ResearchToPostPanel } from "./research-to-post-panel";
import { ImageGallery } from "./image-gallery";
import type { GeneratedMedia, MediaBatch } from "@/lib/media/types";

type MediaWithUrl = GeneratedMedia & { signedUrl: string | null };
type SavedResearch = { id: string; title: string; content: string; summary: string | null };

export function MediaStudio({
  gallery,
  batches,
  savedResearch,
}: {
  gallery: MediaWithUrl[];
  batches: MediaBatch[];
  savedResearch: SavedResearch[];
}) {
  const [tab, setTab] = useState<"generate" | "batch" | "research" | "gallery">("generate");

  const tabs = [
    { key: "generate" as const, label: "Generate", icon: Image },
    { key: "batch" as const, label: "Batch", icon: Layers },
    { key: "research" as const, label: "Research to Post", icon: BookOpen },
    { key: "gallery" as const, label: "Gallery", icon: Grid3X3 },
  ];

  return (
    <div>
      <div className="flex gap-1 border-b border-[var(--color-border)] mb-6 overflow-x-auto">
        {tabs.map((t) => (
          <button
            key={t.key}
            onClick={() => setTab(t.key)}
            className={`inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium border-b-2 transition-colors -mb-px whitespace-nowrap ${
              tab === t.key
                ? "border-[var(--color-brand-600)] text-[var(--color-brand-700)]"
                : "border-transparent text-[var(--color-ink-muted)] hover:text-[var(--color-ink)]"
            }`}
          >
            <t.icon className="size-4" />
            {t.label}
            {t.key === "gallery" && gallery.length > 0 && (
              <span className="text-xs font-mono bg-[var(--color-surface-muted)] px-1.5 py-0.5 rounded">
                {gallery.length}
              </span>
            )}
          </button>
        ))}
      </div>

      {tab === "generate" && <GeneratePanel />}
      {tab === "batch" && <BatchPanel />}
      {tab === "research" && <ResearchToPostPanel savedResearch={savedResearch} />}
      {tab === "gallery" && <ImageGallery items={gallery} />}
    </div>
  );
}
