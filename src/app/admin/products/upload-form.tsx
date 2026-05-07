"use client";

import { useActionState, useEffect, useRef, useState, useCallback } from "react";
import { toast } from "sonner";
import { UploadCloud, X, FileIcon } from "lucide-react";
import { uploadProduct, type ProductActionState } from "@/lib/products/actions";

const STYLE = `
.products-input {
  width: 100%;
  border-radius: 0.375rem;
  border: 1px solid var(--color-border-strong);
  background: var(--color-surface);
  padding: 0.5rem 0.75rem;
  font-size: 0.875rem;
  color: var(--color-ink);
}
.products-input:focus {
  outline: none;
  border-color: var(--color-brand-500);
  box-shadow: 0 0 0 3px color-mix(in oklab, var(--color-brand-500) 20%, transparent);
}
`;

export function UploadForm() {
  const [state, formAction, isPending] = useActionState<ProductActionState | null, FormData>(
    uploadProduct,
    null
  );
  const formRef = useRef<HTMLFormElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState(false);

  // Toast on result + clear form on success
  useEffect(() => {
    if (!state) return;
    if (state.ok) {
      toast.success(state.message);
      clearSelection();
      formRef.current?.reset();
    } else {
      toast.error(state.message);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state]);

  // Revoke object URL on unmount / change
  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  function handleFileChange(file: File | null) {
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
      setPreviewUrl(null);
    }
    setSelectedFile(file);
    if (file?.type.startsWith("image/")) {
      setPreviewUrl(URL.createObjectURL(file));
    }
  }

  function clearSelection() {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setPreviewUrl(null);
    setSelectedFile(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  }

  const onDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(true);
  }, []);

  const onDragLeave = useCallback(() => setDragOver(false), []);

  const onDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files[0] ?? null;
    if (file) {
      // Sync with the hidden file input
      const dt = new DataTransfer();
      dt.items.add(file);
      if (fileInputRef.current) fileInputRef.current.files = dt.files;
      handleFileChange(file);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [previewUrl]);

  return (
    <>
      <style>{STYLE}</style>
      <form
        ref={formRef}
        action={formAction}
        className="rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] p-5 space-y-4"
      >
        {/* ── Drop zone ── */}
        <div
          onDragOver={onDragOver}
          onDragLeave={onDragLeave}
          onDrop={onDrop}
          onClick={() => fileInputRef.current?.click()}
          className={`relative rounded-md border-2 border-dashed transition-colors cursor-pointer flex flex-col items-center justify-center gap-3 p-6 min-h-[160px] ${
            dragOver
              ? "border-[var(--color-brand-500)] bg-[var(--color-brand-50)]"
              : "border-[var(--color-border-strong)] hover:bg-[var(--color-surface-hover)]"
          }`}
        >
          <input
            ref={fileInputRef}
            type="file"
            name="file"
            accept="image/*,application/pdf"
            required
            className="sr-only"
            onChange={(e) => handleFileChange(e.target.files?.[0] ?? null)}
          />

          {/* Preview or placeholder */}
          {previewUrl ? (
            <>
              <img
                src={previewUrl}
                alt="Preview"
                className="max-h-28 max-w-full rounded object-contain shadow-sm"
              />
              <p className="text-xs text-[var(--color-ink-muted)] truncate max-w-[200px]">
                {selectedFile?.name}
              </p>
            </>
          ) : selectedFile ? (
            <>
              <FileIcon className="size-10 text-[var(--color-ink-subtle)]" />
              <p className="text-xs text-[var(--color-ink-muted)] truncate max-w-[200px]">
                {selectedFile.name}
              </p>
            </>
          ) : (
            <>
              <div className="size-10 rounded-md bg-[var(--color-brand-100)] text-[var(--color-brand-700)] grid place-items-center">
                <UploadCloud className="size-5" />
              </div>
              <div className="text-center">
                <p className="text-sm text-[var(--color-ink)]">
                  Drag &amp; drop or{" "}
                  <span className="text-[var(--color-brand-600)] font-medium">
                    browse
                  </span>
                </p>
                <p className="text-xs text-[var(--color-ink-subtle)] mt-0.5">
                  Images (JPEG, PNG, WebP, GIF) or PDF · max 10 MB
                </p>
              </div>
            </>
          )}

          {/* Clear button */}
          {selectedFile && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                clearSelection();
              }}
              className="absolute top-2 right-2 size-6 rounded-full bg-[var(--color-surface-muted)] text-[var(--color-ink-subtle)] hover:text-[var(--color-danger)] hover:bg-red-50 grid place-items-center transition-colors"
              aria-label="Clear selection"
            >
              <X className="size-3.5" />
            </button>
          )}
        </div>

        {/* ── Name ── */}
        <div>
          <label
            htmlFor="product-name"
            className="block text-xs font-medium text-[var(--color-ink)] mb-1.5"
          >
            Product name <span className="text-[var(--color-danger)]">*</span>
          </label>
          <input
            id="product-name"
            name="name"
            type="text"
            placeholder="e.g. Summer Collection Hoodie"
            required
            className="products-input"
          />
        </div>

        {/* ── Description ── */}
        <div>
          <label
            htmlFor="product-description"
            className="block text-xs font-medium text-[var(--color-ink)] mb-1.5"
          >
            Description{" "}
            <span className="text-[var(--color-ink-subtle)] font-normal">
              (optional)
            </span>
          </label>
          <textarea
            id="product-description"
            name="description"
            rows={2}
            placeholder="Short description of the product…"
            className="products-input resize-none"
          />
        </div>

        {/* ── Actions ── */}
        <div className="flex items-center justify-between gap-3 pt-1">
          {state && !state.ok && (
            <p className="text-xs text-[var(--color-danger)]">{state.message}</p>
          )}
          <div className="flex-1" />
          <button
            type="button"
            onClick={() => {
              clearSelection();
              formRef.current?.reset();
            }}
            disabled={isPending}
            className="h-9 px-4 rounded-md border border-[var(--color-border-strong)] text-sm text-[var(--color-ink)] hover:bg-[var(--color-surface-hover)] transition-colors disabled:opacity-50"
          >
            Reset
          </button>
          <button
            type="submit"
            disabled={isPending}
            className="h-9 px-5 rounded-md bg-[var(--color-brand-600)] hover:bg-[var(--color-brand-700)] text-white text-sm font-medium transition-colors disabled:opacity-60"
          >
            {isPending ? "Uploading…" : "Upload product"}
          </button>
        </div>
      </form>
    </>
  );
}
