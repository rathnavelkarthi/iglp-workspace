import { NextResponse, type NextRequest } from "next/server";
import { GoogleGenAI } from "@google/genai";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function POST(request: NextRequest) {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { researchContent, platform } = (await request.json()) as {
    researchContent: string;
    platform: string;
  };

  if (!researchContent || !platform) {
    return NextResponse.json(
      { error: "Research content and platform are required" },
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

  const platformGuides: Record<string, string> = {
    instagram:
      "Write an engaging Instagram caption (max 2200 chars). Include relevant hashtags. Tone: visual, lifestyle-oriented.",
    linkedin:
      "Write a professional LinkedIn post (max 3000 chars). Thought-leadership tone. Include a call-to-action.",
    twitter:
      "Write a concise tweet or thread (max 280 chars per tweet). Punchy, shareable. Include 2-3 hashtags.",
    facebook:
      "Write a Facebook post (max 500 words). Conversational, community-focused. Include a question to boost engagement.",
  };

  const guide =
    platformGuides[platform.toLowerCase()] ??
    `Write a social media post for ${platform}.`;

  try {
    const ai = new GoogleGenAI({ apiKey });

    const response = await ai.models.generateContent({
      model: "gemini-2.0-flash",
      contents: [
        {
          role: "user",
          parts: [
            {
              text: `Based on this research content, create social media copy.\n\nPlatform: ${platform}\nGuidelines: ${guide}\n\nResearch:\n${researchContent.slice(0, 8000)}\n\nAlso suggest an image prompt that would pair well with this post for visual content creation.`,
            },
          ],
        },
      ],
    });

    const text =
      response.candidates?.[0]?.content?.parts
        ?.map((p) => p.text)
        .filter(Boolean)
        .join("") ?? "";

    return NextResponse.json({ copy: text, platform });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Copy generation failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
