import { NextResponse } from "next/server";
import { GoogleGenAI } from "@google/genai";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import {
  CURATED_IMAGE_MODELS,
  type ImageModel,
  deriveLabel,
  isImageModel,
} from "@/lib/media/models";

type CacheEntry = { at: number; models: ImageModel[] };
let cache: CacheEntry | null = null;
const TTL_MS = 60 * 60 * 1000; // 1 hour

async function fetchLiveModels(apiKey: string): Promise<ImageModel[]> {
  const ai = new GoogleGenAI({ apiKey });
  const list: ImageModel[] = [];
  // Pager API from @google/genai
  const pager = await ai.models.list();
  for await (const m of pager) {
    const name = (m.name ?? "").replace(/^models\//, "");
    if (!name) continue;
    const kind = isImageModel(name);
    if (!kind) continue;
    // Skip deprecated variants where possible
    const methods = (m.supportedActions ?? []) as string[];
    if (
      kind === "imagen" &&
      !methods.includes("generateImages") &&
      !methods.includes("predict")
    ) {
      // Still include — Imagen models historically respond to generateImages
    }
    list.push({ id: name, label: deriveLabel(name), kind });
  }
  // De-dupe by id, keep first occurrence
  const seen = new Set<string>();
  return list.filter((m) => (seen.has(m.id) ? false : (seen.add(m.id), true)));
}

export async function GET() {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return NextResponse.json({ models: CURATED_IMAGE_MODELS, source: "curated" });
  }

  const now = Date.now();
  if (cache && now - cache.at < TTL_MS) {
    return NextResponse.json({ models: cache.models, source: "cache" });
  }

  try {
    const live = await fetchLiveModels(apiKey);
    // Merge live + curated, preferring live entries but keeping curated fallbacks
    const byId = new Map<string, ImageModel>();
    for (const m of CURATED_IMAGE_MODELS) byId.set(m.id, m);
    for (const m of live) byId.set(m.id, m);
    const models = Array.from(byId.values());
    cache = { at: now, models };
    return NextResponse.json({ models, source: "live" });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Model list failed";
    return NextResponse.json({
      models: CURATED_IMAGE_MODELS,
      source: "curated",
      warning: message,
    });
  }
}
