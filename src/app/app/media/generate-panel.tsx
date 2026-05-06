"use client";

import { useState, useRef } from "react";
import { Loader2, Upload, X } from "lucide-react";
import { toast } from "sonner";
import { ASPECT_RATIOS, GEMINI_MODELS } from "@/lib/media/types";

export function GeneratePanel() {
  const [prompt, setPrompt] = useState("");
  const [aspectRatio, setAspectRatio] = useState("1:1");
  const [model, setModel] = useState("gemini-2.5-flash-image");
  const [referencePreview, setReferencePreview] = useState<string | null>(null);
  const [referenceData, setReferenceData] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<{
    url: string;
    id: string;
    textResponse: string;
  } | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const handleReferenceUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 10 * 1024 * 1024) {
      toast.error("Reference image must be under 10MB");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = reader.result as string;
      setReferencePreview(dataUrl);
      setReferenceData(dataUrl);
    };
    reader.readAsDataURL(file);
  };

  const handleGenerate = async () => {
    if (!prompt.trim()) return;
    setLoading(true);
    setResult(null);
    try {
      const res = await fetch("/api/media/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          prompt,
          aspectRatio,
          referenceImage: referenceData,
          model,
        }),
      });
      const data = await res.json();
      if (data.error) {
        toast.error(data.error);
      } else {
        setResult({
          url: data.url,
          id: data.id,
          textResponse: data.textResponse ?? "",
        });
        toast.success("Image generated and saved!");
      }
    } catch {
      toast.error("Generation failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-[1fr_400px] gap-8">
      {/* Controls */}
      <div className="space-y-4">
        <label className="block">
          <span className="text-xs font-mono uppercase tracking-widest text-[var(--color-ink-subtle)]">
            Prompt
          </span>
          <textarea
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            rows={4}
            placeholder="A modern minimalist poster for a tech startup launch event, clean typography, emerald accent colors…"
            className="mt-1.5 w-full rounded-md border border-[var(--color-border)] bg-[var(--color-canvas)] px-3 py-2 text-sm focus:border-[var(--color-brand-500)] focus:outline-none"
          />
        </label>

        <div className="grid grid-cols-3 gap-4">
          <label className="block">
            <span className="text-xs font-mono uppercase tracking-widest text-[var(--color-ink-subtle)]">
              Model
            </span>
            <select
              value={model}
              onChange={(e) => setModel(e.target.value)}
              className="mt-1.5 w-full h-10 rounded-md border border-[var(--color-border)] bg-[var(--color-canvas)] px-3 text-sm focus:border-[var(--color-brand-500)] focus:outline-none"
            >
              {GEMINI_MODELS.map((m) => (
                <option key={m.value} value={m.value}>
                  {m.label}
                </option>
              ))}
            </select>
          </label>

          <label className="block">
            <span className="text-xs font-mono uppercase tracking-widest text-[var(--color-ink-subtle)]">
              Aspect ratio
            </span>
            <select
              value={aspectRatio}
              onChange={(e) => setAspectRatio(e.target.value)}
              className="mt-1.5 w-full h-10 rounded-md border border-[var(--color-border)] bg-[var(--color-canvas)] px-3 text-sm focus:border-[var(--color-brand-500)] focus:outline-none"
            >
              {ASPECT_RATIOS.map((ar) => (
                <option key={ar.value} value={ar.value}>
                  {ar.label}
                </option>
              ))}
            </select>
          </label>

          <div>
            <span className="text-xs font-mono uppercase tracking-widest text-[var(--color-ink-subtle)] block">
              Reference image
            </span>
            <div className="mt-1.5">
              {referencePreview ? (
                <div className="relative inline-block">
                  <img
                    src={referencePreview}
                    alt="Reference"
                    className="h-10 w-10 rounded object-cover border border-[var(--color-border)]"
                  />
                  <button
                    onClick={() => {
                      setReferencePreview(null);
                      setReferenceData(null);
                      if (fileRef.current) fileRef.current.value = "";
                    }}
                    className="absolute -top-1 -right-1 size-4 rounded-full bg-[var(--color-danger)] text-white grid place-items-center"
                  >
                    <X className="size-2.5" />
                  </button>
                </div>
              ) : (
                <button
                  onClick={() => fileRef.current?.click()}
                  className="h-10 px-3 rounded-md border border-dashed border-[var(--color-border-strong)] text-xs text-[var(--color-ink-muted)] hover:bg-[var(--color-surface-muted)] transition-colors inline-flex items-center gap-1.5"
                >
                  <Upload className="size-3.5" />
                  Upload
                </button>
              )}
              <input
                ref={fileRef}
                type="file"
                accept="image/*"
                onChange={handleReferenceUpload}
                className="hidden"
              />
            </div>
          </div>
        </div>

        <button
          onClick={handleGenerate}
          disabled={loading || !prompt.trim()}
          className="h-10 px-6 rounded-md bg-[var(--color-brand-600)] hover:bg-[var(--color-brand-700)] text-white text-sm font-medium transition-colors disabled:opacity-60 inline-flex items-center gap-2"
        >
          {loading ? (
            <>
              <Loader2 className="size-4 animate-spin" />
              Generating…
            </>
          ) : (
            "Generate image"
          )}
        </button>
      </div>

      {/* Preview */}
      <div className="rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] p-4 min-h-[300px] flex items-center justify-center">
        {loading ? (
          <div className="text-center">
            <Loader2 className="size-8 animate-spin text-[var(--color-brand-600)] mx-auto" />
            <p className="text-sm text-[var(--color-ink-muted)] mt-3">
              Generating your image…
            </p>
          </div>
        ) : result?.url ? (
          <div className="w-full">
            <img
              src={result.url}
              alt={prompt}
              className="w-full rounded-md"
            />
            {result.textResponse && (
              <p className="text-xs text-[var(--color-ink-muted)] mt-2">
                {result.textResponse}
              </p>
            )}
          </div>
        ) : (
          <p className="text-sm text-[var(--color-ink-subtle)]">
            Your generated image will appear here.
          </p>
        )}
      </div>
    </div>
  );
}
