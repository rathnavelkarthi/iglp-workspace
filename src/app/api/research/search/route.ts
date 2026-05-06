import { NextResponse, type NextRequest } from "next/server";
import Firecrawl from "@mendable/firecrawl-js";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function POST(request: NextRequest) {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { query } = await request.json();
  if (!query || typeof query !== "string") {
    return NextResponse.json({ error: "Query is required" }, { status: 400 });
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
    // v4 SDK: search() returns SearchData ({ web?, news?, images? }) directly. Errors throw.
    const data = await firecrawl.search(query, { limit: 10 });

    const webResults = data.web ?? [];

    const results = webResults.map((item) => {
      // Items are SearchResultWeb | Document; pick whichever fields exist.
      const title =
        ("title" in item && item.title) ||
        ("metadata" in item && item.metadata?.title) ||
        "";
      const itemUrl =
        ("url" in item && item.url) ||
        ("metadata" in item && item.metadata?.sourceURL) ||
        "";
      const description =
        ("description" in item && item.description) ||
        ("metadata" in item && item.metadata?.description) ||
        "";
      const markdown =
        "markdown" in item && typeof item.markdown === "string"
          ? item.markdown.slice(0, 2000)
          : "";

      return {
        title,
        url: itemUrl,
        description,
        content: markdown,
      };
    });

    return NextResponse.json({ results });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Search failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
