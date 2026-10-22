import { NextRequest, NextResponse } from "next/server";
import { jsonError, routeError } from "@/lib/api-route";
import { requireAuth } from "@/lib/middleware";
import { getTokenCount } from "@/lib/token-utils";
import { htmlToKnowledgeText, cleanExtractedText, chunkKnowledgeDocument } from "@/lib/knowledge-text";
import { safeFetch, UnsafeUrlError } from "@/lib/safe-fetch";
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

    let validUrl: URL;
    try {
      validUrl = new URL(url.startsWith("http") ? url : `https://${url}`);
    } catch {
      return jsonError("Invalid URL format provided", 400);
    }

    let res;
    try {
      res = await safeFetch(validUrl.toString(), {
        headers: {
          "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
          Accept: "text/html,text/plain;q=0.9,application/json;q=0.8",
        },
        timeoutMs: 10_000,
        maxRedirects: 5,
      });
    } catch (fetchError) {
      if (fetchError instanceof UnsafeUrlError) return jsonError(fetchError.message, 400);
      console.error("[Parse URL] Fetch failed:", fetchError);
      return jsonError("Could not reach that URL", 400);
    }

    if (!res.ok) {
      return jsonError(`Failed to fetch URL content (Status: ${res.status})`, 400);
    }

    const contentType = String(res.headers["content-type"] || "");
    if (!contentType.includes("text/html") && !contentType.includes("text/plain") && !contentType.includes("application/json")) {
      return jsonError("URL must return HTML or text content", 400);
    }

    const html = res.text;
    const extracted = contentType.includes("text/html")
      ? htmlToKnowledgeText(html)
      : { title: validUrl.hostname, text: cleanExtractedText(html, "plain") };

    const title = extracted.title || validUrl.hostname;
    const cleanedText = extracted.text;

    if (!cleanedText || cleanedText.length < 20) {
      return jsonError("Could not extract readable text content from URL", 400);
    }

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
      sourceUrl: validUrl.toString(),
      tokenCount,
      wordCount: cleanedText.split(/\s+/).filter(Boolean).length,
      chunks,
    });
  } catch (error: any) {
    return routeError("[Parse URL] Error:", error, "Failed to scrape web page URL");
  }
}
