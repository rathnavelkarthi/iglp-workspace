"use client";

import { useState } from "react";
import { Loader2, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { ASPECT_RATIOS, GEMINI_MODELS } from "@/lib/media/types";

export function BatchPanel() {
  const [title, setTitle] = useState("");
  const [aspectRatio, setAspectRatio] = useState("1:1");
  const [model, setModel] = useState("gemini-2.5-flash-image");
  const [scheduleType, setScheduleType] = useState("one-time");
  const [prompts, setPrompts] = useState<string[]>([""]);
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState<
    Array<{ prompt: string; success: boolean; url?: string; error?: string }>
  >([]);

  const addPrompt = () => setPrompts([...prompts, ""]);
  const removePrompt = (i: number) =>
    setPrompts(prompts.filter((_, idx) => idx !== i));
  const updatePrompt = (i: number, v: string) =>
    setPrompts(prompts.map((p, idx) => (idx === i ? v : p)));

  const handleGenerate = async () => {
    const validPrompts = prompts.filter((p) => p.trim());
    if (!validPrompts.length || !title.trim()) {
      toast.error("Add a title and at least one prompt");
      return;
    }
    setLoading(true);
    setResults([]);
    try {
      const res = await fetch("/api/media/batch", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          prompts: validPrompts,
          aspectRatio,
          batchTitle: title,
          scheduleType,
          model,
        }),
      });
      const data = await res.json();
      if (data.error) {
        toast.error(data.error);
      } else {
        setResults(data.results ?? []);
        toast.success(
          `Batch complete: ${data.completed}/${data.total} generated`
        );
      }
    } catch {
      toast.error("Batch generation failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <label className="block">
          <span className="text-xs font-mono uppercase tracking-widest text-[var(--color-ink-subtle)]">
            Batch title
          </span>
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Weekly Instagram posts"
            className="mt-1.5 w-full h-10 rounded-md border border-[var(--color-border)] bg-[var(--color-canvas)] px-3 text-sm focus:border-[var(--color-brand-500)] focus:outline-none"
          />
        </label>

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

        <label className="block">
          <span className="text-xs font-mono uppercase tracking-widest text-[var(--color-ink-subtle)]">
            Schedule
          </span>
          <select
            value={scheduleType}
            onChange={(e) => setScheduleType(e.target.value)}
            className="mt-1.5 w-full h-10 rounded-md border border-[var(--color-border)] bg-[var(--color-canvas)] px-3 text-sm focus:border-[var(--color-brand-500)] focus:outline-none"
          >
            <option value="one-time">One-time</option>
            <option value="weekly">Weekly</option>
            <option value="monthly">Monthly</option>
          </select>
        </label>
      </div>

      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-xs font-mono uppercase tracking-widest text-[var(--color-ink-subtle)]">
            Prompts ({prompts.length} / 20)
          </span>
          <button
            onClick={addPrompt}
            disabled={prompts.length >= 20}
            className="text-xs text-[var(--color-brand-600)] hover:underline inline-flex items-center gap-1 disabled:opacity-40"
          >
            <Plus className="size-3" />
            Add prompt
          </button>
        </div>
        {prompts.map((p, i) => (
          <div key={i} className="flex gap-2">
            <span className="text-xs font-mono text-[var(--color-ink-subtle)] mt-3 w-6 shrink-0">
              {i + 1}.
            </span>
            <input
              value={p}
              onChange={(e) => updatePrompt(i, e.target.value)}
              placeholder="Describe the image…"
              className="flex-1 h-10 rounded-md border border-[var(--color-border)] bg-[var(--color-canvas)] px-3 text-sm focus:border-[var(--color-brand-500)] focus:outline-none"
            />
            {prompts.length > 1 && (
              <button
                onClick={() => removePrompt(i)}
                className="text-[var(--color-ink-subtle)] hover:text-[var(--color-danger)] transition-colors"
              >
                <Trash2 className="size-3.5" />
              </button>
            )}
          </div>
        ))}
      </div>

      <button
        onClick={handleGenerate}
        disabled={loading || !title.trim() || !prompts.some((p) => p.trim())}
        className="h-10 px-6 rounded-md bg-[var(--color-brand-600)] hover:bg-[var(--color-brand-700)] text-white text-sm font-medium transition-colors disabled:opacity-60 inline-flex items-center gap-2"
      >
        {loading ? (
          <>
            <Loader2 className="size-4 animate-spin" />
            Generating batch…
          </>
        ) : (
          `Generate ${prompts.filter((p) => p.trim()).length} images`
        )}
      </button>

      {/* Results grid */}
      {results.length > 0 && (
        <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
          {results.map((r, i) => (
            <div
              key={i}
              className="rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] overflow-hidden"
            >
              {r.success && r.url ? (
                <img
                  src={r.url}
                  alt={r.prompt}
                  className="w-full aspect-square object-cover"
                />
              ) : (
                <div className="w-full aspect-square grid place-items-center bg-[var(--color-surface-muted)]">
                  <p className="text-xs text-[var(--color-danger)] px-3 text-center">
                    {r.error ?? "Failed"}
                  </p>
                </div>
              )}
              <p className="px-3 py-2 text-xs text-[var(--color-ink-muted)] truncate">
                {r.prompt}
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
