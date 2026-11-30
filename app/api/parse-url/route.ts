import { NextRequest, NextResponse } from "next/server";
import { jsonError, routeError } from "@/lib/api-route";
import { requireAuth } from "@/lib/middleware";
import { getTokenCount } from "@/lib/token-utils";
import { chunkKnowledgeDocument } from "@/lib/knowledge-text";
import { fetchWebPageText, KnowledgeIngestError } from "@/lib/knowledge-ingest.server";
import { rateLimited } from "@/lib/rate-limit";

export async function POST(req: NextRequest) {
  try {
    const user = await requireAuth(req);
    const limited = await rateLimited(req, `parse-url:${user.userId}`, 20, 60_000);
    if (limited) return limited;

    const { url } = await req.json();

    if (!url || typeof url !== "string") {
      return jsonError("URL parameter is required", 400);
    }

    let page;
    try {
      page = await fetchWebPageText(url);
    } catch (error) {
      if (error instanceof KnowledgeIngestError) return jsonError(error.message, error.status);
      throw error;
    }
    const { title, text: cleanedText, sourceUrl } = page;

    const tokenCount = getTokenCount(cleanedText);
    const chunks = chunkKnowledgeDocument(cleanedText).map((chunk, index) => ({
      index,
      heading: chunk.heading,
      content: chunk.content,
      tokens: getTokenCount(chunk.content),
    }));

    return NextResponse.json({
      title,
      text: cleanedText,
      sourceUrl,
      tokenCount,
      wordCount: cleanedText.split(/\s+/).filter(Boolean).length,
      chunks,
    });
  } catch (error: any) {
    return routeError("[Parse URL] Error:", error, "Failed to scrape web page URL");
  }
}
