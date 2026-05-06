"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Search, Globe, Bookmark, Loader2, Trash2, ExternalLink } from "lucide-react";
import { deleteResearch } from "@/lib/research/actions";

type SavedItem = {
  id: string;
  title: string;
  url: string | null;
  query: string | null;
  summary: string | null;
  created_at: string;
};

type SearchResult = {
  title: string;
  url: string;
  description: string;
  content: string;
};

export function ResearchTabs({ saved }: { saved: SavedItem[] }) {
  const [tab, setTab] = useState<"search" | "scrape" | "saved">("search");

  const tabs = [
    { key: "search" as const, label: "Search", icon: Search },
    { key: "scrape" as const, label: "Scrape URL", icon: Globe },
    { key: "saved" as const, label: "Saved", icon: Bookmark },
  ];

  return (
    <div>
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
            {t.key === "saved" && saved.length > 0 && (
              <span className="text-xs font-mono bg-[var(--color-surface-muted)] px-1.5 py-0.5 rounded">
                {saved.length}
              </span>
            )}
          </button>
        ))}
      </div>

      {tab === "search" && <SearchPanel />}
      {tab === "scrape" && <ScrapePanel />}
      {tab === "saved" && <SavedPanel items={saved} />}
    </div>
  );
}

function SearchPanel() {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [saving, startSave] = useTransition();

  const handleSearch = async () => {
    if (!query.trim()) return;
    setLoading(true);
    try {
      const res = await fetch("/api/research/search", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query }),
      });
      const data = await res.json();
      if (data.error) {
        toast.error(data.error);
      } else {
        setResults(data.results ?? []);
      }
    } catch {
      toast.error("Search failed");
    } finally {
      setLoading(false);
    }
  };

  const handleSave = (r: SearchResult) => {
    startSave(async () => {
      const form = new FormData();
      form.set("title", r.title);
      form.set("url", r.url);
      form.set("query", query);
      form.set("content", r.content || r.description);
      form.set("summary", r.description);

      const res = await fetch("/api/research/search", { method: "HEAD" }).catch(() => null);
      void res;

      // Use server action via form submission
      const { saveResearch } = await import("@/lib/research/actions");
      const result = await saveResearch(null, form);
      if (result.ok) toast.success("Saved!");
      else toast.error(result.message);
    });
  };

  return (
    <div className="space-y-4">
      <div className="flex gap-3">
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && handleSearch()}
          placeholder="Search any topic…"
          className="flex-1 h-10 rounded-md border border-[var(--color-border)] bg-[var(--color-canvas)] px-3 text-sm focus:border-[var(--color-brand-500)] focus:outline-none"
        />
        <button
          onClick={handleSearch}
          disabled={loading || !query.trim()}
          className="h-10 px-5 rounded-md bg-[var(--color-brand-600)] hover:bg-[var(--color-brand-700)] text-white text-sm font-medium transition-colors disabled:opacity-60"
        >
          {loading ? <Loader2 className="size-4 animate-spin" /> : "Search"}
        </button>
      </div>

      {results.length > 0 && (
        <ul className="space-y-3">
          {results.map((r, i) => (
            <li
              key={i}
              className="rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] p-4"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <a
                    href={r.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-sm font-medium text-[var(--color-brand-700)] hover:underline inline-flex items-center gap-1"
                  >
                    {r.title}
                    <ExternalLink className="size-3" />
                  </a>
                  <p className="text-xs text-[var(--color-ink-subtle)] font-mono mt-0.5 truncate">
                    {r.url}
                  </p>
                  <p className="text-sm text-[var(--color-ink-muted)] mt-1 line-clamp-2">
                    {r.description}
                  </p>
                </div>
                <button
                  onClick={() => handleSave(r)}
                  disabled={saving}
                  className="shrink-0 text-xs text-[var(--color-brand-600)] hover:underline"
                >
                  Save
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function ScrapePanel() {
  const [url, setUrl] = useState("");
  const [result, setResult] = useState<{
    title: string;
    content: string;
  } | null>(null);
  const [loading, setLoading] = useState(false);
  const [saving, startSave] = useTransition();

  const handleScrape = async () => {
    if (!url.trim()) return;
    setLoading(true);
    try {
      const res = await fetch("/api/research/scrape", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url }),
      });
      const data = await res.json();
      if (data.error) {
        toast.error(data.error);
      } else {
        setResult({ title: data.title, content: data.content });
      }
    } catch {
      toast.error("Scrape failed");
    } finally {
      setLoading(false);
    }
  };

  const handleSave = () => {
    if (!result) return;
    startSave(async () => {
      const form = new FormData();
      form.set("title", result.title);
      form.set("url", url);
      form.set("content", result.content);
      const { saveResearch } = await import("@/lib/research/actions");
      const r = await saveResearch(null, form);
      if (r.ok) toast.success("Saved!");
      else toast.error(r.message);
    });
  };

  return (
    <div className="space-y-4">
      <div className="flex gap-3">
        <input
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && handleScrape()}
          placeholder="https://example.com/article"
          className="flex-1 h-10 rounded-md border border-[var(--color-border)] bg-[var(--color-canvas)] px-3 text-sm focus:border-[var(--color-brand-500)] focus:outline-none"
        />
        <button
          onClick={handleScrape}
          disabled={loading || !url.trim()}
          className="h-10 px-5 rounded-md bg-[var(--color-brand-600)] hover:bg-[var(--color-brand-700)] text-white text-sm font-medium transition-colors disabled:opacity-60"
        >
          {loading ? <Loader2 className="size-4 animate-spin" /> : "Scrape"}
        </button>
      </div>

      {result && (
        <div className="rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] overflow-hidden">
          <div className="flex items-center justify-between border-b border-[var(--color-border)] px-4 py-3">
            <h4 className="text-sm font-medium text-[var(--color-ink)] truncate">
              {result.title}
            </h4>
            <button
              onClick={handleSave}
              disabled={saving}
              className="text-xs text-[var(--color-brand-600)] hover:underline shrink-0"
            >
              {saving ? "Saving…" : "Save research"}
            </button>
          </div>
          <div className="p-4 max-h-96 overflow-y-auto">
            <pre className="text-sm text-[var(--color-ink-muted)] whitespace-pre-wrap font-sans leading-relaxed">
              {result.content.slice(0, 10000)}
            </pre>
          </div>
        </div>
      )}
    </div>
  );
}

function SavedPanel({ items }: { items: SavedItem[] }) {
  const [deleting, startDelete] = useTransition();

  const handleDelete = (id: string) => {
    if (!confirm("Delete this saved research?")) return;
    startDelete(async () => {
      const r = await deleteResearch(id);
      if (r.ok) toast.success(r.message);
      else toast.error(r.message);
    });
  };

  if (items.length === 0) {
    return (
      <div className="rounded-lg border border-dashed border-[var(--color-border-strong)] p-10 text-center bg-[var(--color-surface)]">
        <p className="text-[var(--color-ink)]">No saved research yet.</p>
        <p className="text-sm text-[var(--color-ink-muted)]">
          Search or scrape content and save it here.
        </p>
      </div>
    );
  }

  return (
    <ul className="space-y-3">
      {items.map((item) => (
        <li
          key={item.id}
          className="rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] p-4"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium text-[var(--color-ink)]">
                {item.title}
              </p>
              {item.url && (
                <a
                  href={item.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs text-[var(--color-brand-600)] hover:underline inline-flex items-center gap-1 mt-0.5"
                >
                  {item.url.slice(0, 60)}
                  <ExternalLink className="size-3" />
                </a>
              )}
              {item.summary && (
                <p className="text-sm text-[var(--color-ink-muted)] mt-1 line-clamp-2">
                  {item.summary}
                </p>
              )}
              <p className="text-[10px] font-mono text-[var(--color-ink-subtle)] mt-1">
                {new Date(item.created_at).toLocaleDateString()}
              </p>
            </div>
            <button
              onClick={() => handleDelete(item.id)}
              disabled={deleting}
              className="text-[var(--color-ink-subtle)] hover:text-[var(--color-danger)] transition-colors shrink-0"
            >
              <Trash2 className="size-3.5" />
            </button>
          </div>
        </li>
      ))}
    </ul>
  );
}
