"use client";

import { useState } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { PLATFORMS, ASPECT_RATIOS, GEMINI_MODELS } from "@/lib/media/types";

type SavedResearch = {
  id: string;
  title: string;
  content: string;
  summary: string | null;
};

export function ResearchToPostPanel({
  savedResearch,
}: {
  savedResearch: SavedResearch[];
}) {
  const [selectedResearch, setSelectedResearch] = useState("");
  const [platform, setPlatform] = useState("instagram");
  const [aspectRatio, setAspectRatio] = useState("1:1");
  const [model, setModel] = useState("gemini-2.5-flash-image");
  const [copy, setCopy] = useState("");
  const [loadingCopy, setLoadingCopy] = useState(false);
  const [loadingImage, setLoadingImage] = useState(false);
  const [imageUrl, setImageUrl] = useState<string | null>(null);

  const selectedItem = savedResearch.find((r) => r.id === selectedResearch);

  const handleGenerateCopy = async () => {
    if (!selectedItem) {
      toast.error("Select a research item first");
      return;
    }
    setLoadingCopy(true);
    setCopy("");
    try {
      const res = await fetch("/api/media/copy", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          researchContent: selectedItem.content,
          platform,
        }),
      });
      const data = await res.json();
      if (data.error) {
        toast.error(data.error);
      } else {
        setCopy(data.copy);
        toast.success("Copy generated!");
      }
    } catch {
      toast.error("Copy generation failed");
    } finally {
      setLoadingCopy(false);
    }
  };

  const handleGenerateImage = async () => {
    if (!copy.trim()) {
      toast.error("Generate copy first");
      return;
    }
    setLoadingImage(true);
    setImageUrl(null);
    try {
      const imagePrompt = `Create a professional ${platform} post image based on this context:\n\n${copy.slice(0, 2000)}\n\nStyle: modern, clean, professional social media visual. High quality.`;

      const res = await fetch("/api/media/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt: imagePrompt, aspectRatio, model }),
      });
      const data = await res.json();
      if (data.error) {
        toast.error(data.error);
      } else {
        setImageUrl(data.url);
        toast.success("Image generated and saved!");
      }
    } catch {
      toast.error("Image generation failed");
    } finally {
      setLoadingImage(false);
    }
  };

  return (
    <div className="space-y-6">
      {savedResearch.length === 0 ? (
        <div className="rounded-lg border border-dashed border-[var(--color-border-strong)] p-10 text-center bg-[var(--color-surface)]">
          <p className="text-[var(--color-ink)]">No saved research yet.</p>
          <p className="text-sm text-[var(--color-ink-muted)]">
            Go to the Research tab, search or scrape content, and save it first.
          </p>
        </div>
      ) : (
        <>
          {/* Step 1: Select research & platform */}
          <div className="rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] p-5 space-y-4">
            <p className="text-xs font-mono uppercase tracking-widest text-[var(--color-ink-subtle)]">
              Step 1 — Pick research & platform
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              <label className="block">
                <span className="text-xs text-[var(--color-ink-muted)]">
                  Research
                </span>
                <select
                  value={selectedResearch}
                  onChange={(e) => setSelectedResearch(e.target.value)}
                  className="mt-1 w-full h-10 rounded-md border border-[var(--color-border)] bg-[var(--color-canvas)] px-3 text-sm focus:border-[var(--color-brand-500)] focus:outline-none"
                >
                  <option value="">Pick saved research…</option>
                  {savedResearch.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.title.slice(0, 60)}
                    </option>
                  ))}
                </select>
              </label>

              <label className="block">
                <span className="text-xs text-[var(--color-ink-muted)]">
                  Platform
                </span>
                <select
                  value={platform}
                  onChange={(e) => setPlatform(e.target.value)}
                  className="mt-1 w-full h-10 rounded-md border border-[var(--color-border)] bg-[var(--color-canvas)] px-3 text-sm focus:border-[var(--color-brand-500)] focus:outline-none"
                >
                  {PLATFORMS.map((p) => (
                    <option key={p.value} value={p.value}>
                      {p.label}
                    </option>
                  ))}
                </select>
              </label>

              <label className="block">
                <span className="text-xs text-[var(--color-ink-muted)]">
                  Model
                </span>
                <select
                  value={model}
                  onChange={(e) => setModel(e.target.value)}
                  className="mt-1 w-full h-10 rounded-md border border-[var(--color-border)] bg-[var(--color-canvas)] px-3 text-sm focus:border-[var(--color-brand-500)] focus:outline-none"
                >
                  {GEMINI_MODELS.map((m) => (
                    <option key={m.value} value={m.value}>
                      {m.label}
                    </option>
                  ))}
                </select>
              </label>

              <label className="block">
                <span className="text-xs text-[var(--color-ink-muted)]">
                  Aspect ratio
                </span>
                <select
                  value={aspectRatio}
                  onChange={(e) => setAspectRatio(e.target.value)}
                  className="mt-1 w-full h-10 rounded-md border border-[var(--color-border)] bg-[var(--color-canvas)] px-3 text-sm focus:border-[var(--color-brand-500)] focus:outline-none"
                >
                  {ASPECT_RATIOS.map((ar) => (
                    <option key={ar.value} value={ar.value}>
                      {ar.label}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <button
              onClick={handleGenerateCopy}
              disabled={loadingCopy || !selectedResearch}
              className="h-10 px-5 rounded-md bg-[var(--color-brand-600)] hover:bg-[var(--color-brand-700)] text-white text-sm font-medium transition-colors disabled:opacity-60 inline-flex items-center gap-2"
            >
              {loadingCopy ? (
                <>
                  <Loader2 className="size-4 animate-spin" />
                  Writing copy…
                </>
              ) : (
                "Generate copy"
              )}
            </button>
          </div>

          {/* Step 2: Edit copy */}
          {copy && (
            <div className="rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] p-5 space-y-4">
              <p className="text-xs font-mono uppercase tracking-widest text-[var(--color-ink-subtle)]">
                Step 2 — Edit copy & generate image
              </p>
              <textarea
                value={copy}
                onChange={(e) => setCopy(e.target.value)}
                rows={8}
                className="w-full rounded-md border border-[var(--color-border)] bg-[var(--color-canvas)] px-3 py-2 text-sm focus:border-[var(--color-brand-500)] focus:outline-none"
              />
              <button
                onClick={handleGenerateImage}
                disabled={loadingImage || !copy.trim()}
                className="h-10 px-5 rounded-md bg-[var(--color-brand-600)] hover:bg-[var(--color-brand-700)] text-white text-sm font-medium transition-colors disabled:opacity-60 inline-flex items-center gap-2"
              >
                {loadingImage ? (
                  <>
                    <Loader2 className="size-4 animate-spin" />
                    Generating image…
                  </>
                ) : (
                  "Generate matching image"
                )}
              </button>
            </div>
          )}

          {/* Step 3: Preview */}
          {imageUrl && (
            <div className="rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] p-5">
              <p className="text-xs font-mono uppercase tracking-widest text-[var(--color-ink-subtle)] mb-3">
                Step 3 — Preview
              </p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <img
                  src={imageUrl}
                  alt="Generated"
                  className="w-full rounded-md"
                />
                <div className="text-sm text-[var(--color-ink-muted)] whitespace-pre-wrap">
                  {copy}
                </div>
              </div>
              <p className="mt-3 text-xs text-[var(--color-brand-600)]">
                Image saved to your gallery and file explorer.
              </p>
            </div>
          )}
        </>
      )}
    </div>
  );
}
