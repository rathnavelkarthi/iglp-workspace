export type ImageModelKind = "imagen" | "gemini-image";

export type ImageModel = {
  id: string;
  label: string;
  kind: ImageModelKind;
  description?: string;
};

/**
 * Curated fallback list used when Gemini models.list() fails or is unavailable.
 * Ordered by recency / quality — newest/best first.
 */
export const CURATED_IMAGE_MODELS: ImageModel[] = [
  {
    id: "imagen-4.0-generate-preview-06-06",
    label: "Imagen 4 (preview)",
    kind: "imagen",
    description: "Highest-quality photoreal generation",
  },
  {
    id: "imagen-3.0-generate-002",
    label: "Imagen 3",
    kind: "imagen",
    description: "Stable photoreal generation",
  },
  {
    id: "gemini-2.5-flash-image-preview",
    label: "Nano Banana (Gemini 2.5 Flash Image)",
    kind: "gemini-image",
    description: "Fast image generation + editing with prompt context",
  },
  {
    id: "gemini-2.5-flash-image",
    label: "Gemini 2.5 Flash Image",
    kind: "gemini-image",
    description: "Multimodal generation + reference-image conditioning",
  },
  {
    id: "gemini-2.0-flash-exp",
    label: "Gemini 2.0 Flash (experimental)",
    kind: "gemini-image",
    description: "Experimental multimodal output",
  },
];

/**
 * Heuristic: decide whether an API model entry is image-capable.
 * Gemini's models.list() returns a lot of entries; we filter by name patterns
 * and by supported generation methods if the SDK returns them.
 */
export function isImageModel(modelName: string): ImageModelKind | null {
  const name = modelName.toLowerCase();
  if (name.includes("imagen")) return "imagen";
  if (name.includes("image")) return "gemini-image";
  return null;
}

export function deriveLabel(modelName: string): string {
  const bare = modelName.replace(/^models\//, "");
  const friendly: Record<string, string> = {
    "gemini-2.5-flash-image-preview": "Nano Banana (Gemini 2.5 Flash Image)",
    "gemini-2.5-flash-image": "Gemini 2.5 Flash Image",
    "gemini-2.0-flash-exp": "Gemini 2.0 Flash (experimental)",
  };
  if (friendly[bare]) return friendly[bare];
  if (bare.startsWith("imagen-4")) return `Imagen 4 (${bare})`;
  if (bare.startsWith("imagen-3")) return `Imagen 3 (${bare})`;
  if (bare.startsWith("imagen-")) return `Imagen (${bare})`;
  return bare;
}
