import { NextResponse, type NextRequest } from "next/server";
import { GoogleGenAI } from "@google/genai";
import { createSupabaseAdminClient } from "@/lib/supabase/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function POST(request: NextRequest) {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { prompts, aspectRatio, batchTitle, scheduleType, model } = (await request.json()) as {
    prompts: string[];
    aspectRatio?: string;
    batchTitle: string;
    scheduleType?: string;
    model?: string;
  };
  const selectedModel = model || "gemini-2.5-flash-image";

  if (!prompts?.length || !batchTitle) {
    return NextResponse.json(
      { error: "Prompts array and batchTitle are required" },
      { status: 400 }
    );
  }

  if (prompts.length > 20) {
    return NextResponse.json(
      { error: "Maximum 20 images per batch" },
      { status: 400 }
    );
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return NextResponse.json(
      { error: "Gemini API key not configured" },
      { status: 500 }
    );
  }

  const admin = createSupabaseAdminClient();

  // Create batch record
  const { data: batch, error: batchErr } = await admin
    .from("media_batches")
    .insert({
      title: batchTitle,
      schedule_type: scheduleType ?? "one-time",
      total_images: prompts.length,
      completed_images: 0,
      status: "generating",
      created_by: user.id,
    })
    .select("id")
    .single();

  if (batchErr || !batch) {
    return NextResponse.json(
      { error: "Failed to create batch" },
      { status: 500 }
    );
  }

  const ai = new GoogleGenAI({ apiKey });
  const results: Array<{
    prompt: string;
    success: boolean;
    id?: string;
    url?: string;
    error?: string;
  }> = [];

  // Generate images sequentially (rate limit friendly)
  for (const prompt of prompts) {
    try {
      const response = await ai.models.generateContent({
        model: selectedModel,
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: {
          responseModalities: ["IMAGE", "TEXT"],
          ...(aspectRatio
            ? { imageConfig: { aspectRatio: aspectRatio as "1:1" } }
            : {}),
        },
      });

      const candidate = response.candidates?.[0];
      let imageData: string | null = null;

      for (const part of candidate?.content?.parts ?? []) {
        if (part.inlineData?.data) {
          imageData = part.inlineData.data;
          break;
        }
      }

      if (!imageData) {
        results.push({ prompt, success: false, error: "No image generated" });
        continue;
      }

      const buffer = Buffer.from(imageData, "base64");
      const filename = `batch-${Date.now()}-${results.length}.png`;
      const storagePath = `${user.id}/${filename}`;

      await admin.storage
        .from("generated-media")
        .upload(storagePath, buffer, {
          contentType: "image/png",
          upsert: false,
        });

      const { data: media } = await admin
        .from("generated_media")
        .insert({
          prompt,
          aspect_ratio: aspectRatio ?? "1:1",
          model: selectedModel,
          storage_path: storagePath,
          filename,
          size_bytes: buffer.length,
          batch_id: batch.id,
          generated_by: user.id,
        })
        .select("id")
        .single();

      const { data: signed } = await admin.storage
        .from("generated-media")
        .createSignedUrl(storagePath, 3600);

      // Update batch progress
      await admin
        .from("media_batches")
        .update({ completed_images: results.filter((r) => r.success).length + 1 })
        .eq("id", batch.id);

      results.push({
        prompt,
        success: true,
        id: media?.id,
        url: signed?.signedUrl ?? undefined,
      });
    } catch (err) {
      results.push({
        prompt,
        success: false,
        error: err instanceof Error ? err.message : "Failed",
      });
    }
  }

  // Finalize batch
  const completedCount = results.filter((r) => r.success).length;
  await admin
    .from("media_batches")
    .update({
      completed_images: completedCount,
      status: completedCount === prompts.length ? "done" : completedCount > 0 ? "done" : "failed",
    })
    .eq("id", batch.id);

  return NextResponse.json({
    batchId: batch.id,
    total: prompts.length,
    completed: completedCount,
    results,
  });
}
