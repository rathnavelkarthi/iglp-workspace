import { NextResponse, type NextRequest } from "next/server";
import { GoogleGenAI } from "@google/genai";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { createSupabaseAdminClient } from "@/lib/supabase/server";
import { isImageModel } from "@/lib/media/models";

export async function POST(request: NextRequest) {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await request.json();
  const { prompt, aspectRatio, referenceImage, model } = body as {
    prompt: string;
    aspectRatio?: string;
    referenceImage?: string; // base64 data URI
    model?: string;
  };
  const selectedModel = model || "gemini-2.5-flash-image-preview";
  const kind = isImageModel(selectedModel) ?? "gemini-image";

  if (!prompt) {
    return NextResponse.json({ error: "Prompt is required" }, { status: 400 });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return NextResponse.json(
      { error: "Gemini API key not configured" },
      { status: 500 }
    );
  }

  try {
    const ai = new GoogleGenAI({ apiKey });
    let imageData: string | null = null;
    let textResponse = "";

    if (kind === "imagen") {
      // Imagen models: dedicated generateImages API.
      // Reference images are not supported by Imagen generation endpoints.
      const result = await ai.models.generateImages({
        model: selectedModel,
        prompt,
        config: {
          numberOfImages: 1,
          ...(aspectRatio ? { aspectRatio: aspectRatio as "1:1" } : {}),
        },
      });
      const first = result.generatedImages?.[0];
      imageData = first?.image?.imageBytes ?? null;
    } else {
      // Gemini image-capable multimodal models via generateContent.
      const parts: Array<
        { text: string } | { inlineData: { mimeType: string; data: string } }
      > = [{ text: prompt }];

      if (referenceImage) {
        const match = referenceImage.match(/^data:(image\/\w+);base64,(.+)$/);
        if (match) {
          parts.push({
            inlineData: {
              mimeType: match[1],
              data: match[2],
            },
          });
        }
      }

      const response = await ai.models.generateContent({
        model: selectedModel,
        contents: [{ role: "user", parts }],
        config: {
          responseModalities: ["IMAGE", "TEXT"],
          ...(aspectRatio
            ? { imageConfig: { aspectRatio: aspectRatio as "1:1" } }
            : {}),
        },
      });

      const candidate = response.candidates?.[0];
      if (candidate?.content?.parts) {
        for (const part of candidate.content.parts) {
          if (part.inlineData?.data) imageData = part.inlineData.data;
          if (part.text) textResponse += part.text;
        }
      }
    }

    if (!imageData) {
      return NextResponse.json(
        { error: "No image in response", textResponse },
        { status: 422 }
      );
    }

    // Upload to Supabase Storage
    const buffer = Buffer.from(imageData, "base64");
    const filename = `gen-${Date.now()}.png`;
    const storagePath = `${user.id}/${filename}`;

    const admin = createSupabaseAdminClient();
    const { error: uploadError } = await admin.storage
      .from("generated-media")
      .upload(storagePath, buffer, {
        contentType: "image/png",
        upsert: false,
      });

    if (uploadError) {
      return NextResponse.json(
        { error: `Upload failed: ${uploadError.message}` },
        { status: 500 }
      );
    }

    const { data: media, error: metaError } = await admin
      .from("generated_media")
      .insert({
        prompt,
        aspect_ratio: aspectRatio ?? "1:1",
        model: selectedModel,
        storage_path: storagePath,
        filename,
        size_bytes: buffer.length,
        reference_image_path: referenceImage ? "provided" : null,
        generated_by: user.id,
      })
      .select("id")
      .single();

    if (metaError) {
      return NextResponse.json(
        { error: `Metadata save failed: ${metaError.message}` },
        { status: 500 }
      );
    }

    const { data: signed } = await admin.storage
      .from("generated-media")
      .createSignedUrl(storagePath, 3600);

    return NextResponse.json({
      id: media.id,
      url: signed?.signedUrl ?? null,
      filename,
      textResponse,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Generation failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
