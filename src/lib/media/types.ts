export const ASPECT_RATIOS = [
  { value: "1:1", label: "1:1 (Square)" },
  { value: "4:5", label: "4:5 (Portrait)" },
  { value: "9:16", label: "9:16 (Story)" },
  { value: "16:9", label: "16:9 (Landscape)" },
  { value: "3:4", label: "3:4 (Poster)" },
] as const;

export type AspectRatio = (typeof ASPECT_RATIOS)[number]["value"];

export const GEMINI_MODELS = [
  { value: "gemini-2.5-flash-image", label: "Gemini 2.5 Flash (Fast)" },
  { value: "gemini-3-pro-image-preview", label: "Gemini 3 Pro (Best quality)" },
] as const;

export type GeminiModel = (typeof GEMINI_MODELS)[number]["value"];

export const PLATFORMS = [
  { value: "instagram", label: "Instagram" },
  { value: "linkedin", label: "LinkedIn" },
  { value: "twitter", label: "Twitter / X" },
  { value: "facebook", label: "Facebook" },
] as const;

export type Platform = (typeof PLATFORMS)[number]["value"];

export type GeneratedMedia = {
  id: string;
  prompt: string;
  aspect_ratio: string;
  model: string;
  storage_path: string;
  filename: string;
  size_bytes: number | null;
  copy_text: string | null;
  batch_id: string | null;
  created_at: string;
};

export type MediaBatch = {
  id: string;
  title: string;
  schedule_type: string;
  total_images: number;
  completed_images: number;
  status: string;
  created_at: string;
};
