import { NextResponse, type NextRequest } from "next/server";
import Firecrawl from "@mendable/firecrawl-js";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function POST(request: NextRequest) {
  // Auth check
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { url } = await request.json();
  if (!url || typeof url !== "string") {
    return NextResponse.json({ error: "URL is required" }, { status: 400 });
  }

  const apiKey = process.env.FIRECRAWL_API_KEY;
  if (!apiKey) {
    return NextResponse.json(
      { error: "FireCrawl API key not configured" },
      { status: 500 }
    );
  }

  try {
    const firecrawl = new Firecrawl({ apiKey });
    // v4 SDK: scrape() returns a Document directly. Errors throw.
    const doc = await firecrawl.scrape(url, {
      formats: ["markdown"],
    });

    return NextResponse.json({
      title: doc.metadata?.title ?? url,
      content: doc.markdown ?? "",
      url,
      metadata: {
        description: doc.metadata?.description,
        ogImage: doc.metadata?.ogImage,
      },
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Scrape failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
