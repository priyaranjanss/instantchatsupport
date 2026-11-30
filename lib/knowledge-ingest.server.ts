import { createHash } from "crypto";
import { prisma } from "@/lib/prisma";
import {
  createEmbeddings,
  getTokenCount,
  getEmbeddingProvider,
  getEmbeddingVersion,
} from "@/lib/embeddings";
import {
  chunkKnowledgeDocument,
  buildEmbeddingText,
  cleanExtractedText,
  htmlToKnowledgeText,
  RAG_CHUNK_TOKENS,
  RAG_CHUNK_OVERLAP,
} from "@/lib/knowledge-text";
import { criticalNeedles } from "@/lib/rag-rank";
import { invalidateRagCache } from "@/lib/rag";
import { safeFetch, UnsafeUrlError } from "@/lib/safe-fetch";

/**
 * Shared knowledge-base ingest: chunk, embed and store one document.
 * Used by the dashboard (POST /api/chatbots/[id]/knowledge) and by the daily
 * refresh of web-page sources (/api/cron/refresh-knowledge).
 */

export class KnowledgeIngestError extends Error {
  constructor(message: string, public status: number) {
    super(message);
  }
}

export async function ingestKnowledgeDocument(id: string, data: any) {
    const embeddingProvider = getEmbeddingProvider();
    console.log(`[Knowledge Base] Creating entry with ${embeddingProvider} embeddings`);

    const sourceType = data.sourceType || data.metadata?.sourceType || "text";
    const cleanedContent = cleanExtractedText(
      data.content,
      sourceType === "csv" ? "csv" : sourceType === "pdf" ? "pdf" : sourceType === "web" ? "html" : "plain"
    ) || String(data.content || "").trim();

    if (!cleanedContent) throw new KnowledgeIngestError("Content is required", 400);

    const maxTokensPerChunk = RAG_CHUNK_TOKENS;
    const overlapTokens = RAG_CHUNK_OVERLAP;
    const totalTokens = getTokenCount(cleanedContent);
    console.log(`[Knowledge Base] Content has ${totalTokens} tokens`);

    const knowledgeChunks = chunkKnowledgeDocument(cleanedContent, maxTokensPerChunk, overlapTokens);
    console.log(`[Knowledge Base] Content split into ${knowledgeChunks.length} chunk(s) (${maxTokensPerChunk} tokens/chunk, ${overlapTokens} overlap)`);

    const entries = [];
    const failedChunks: { index: number; error: string | null }[] = [];
    const docId = data.docId || data.metadata?.docId || `doc_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
    const embeddingVersion = getEmbeddingVersion();
    const texts = knowledgeChunks.map((chunk) =>
      buildEmbeddingText({
        title: data.title,
        content: chunk.content,
        category: data.category || null,
        heading: chunk.heading,
        sourceType,
      })
    );
    const vectors = await createEmbeddings(texts);

    for (let i = 0; i < knowledgeChunks.length; i++) {
      const chunk = knowledgeChunks[i];
      const embedding = vectors[i];
      if (!embedding) {
        failedChunks.push({
          index: i + 1,
          error: "Embedding failed. The passage was saved and can be reindexed.",
        });
      }

      const metadataObj = {
        ...(data.metadata || {}),
        sourceType,
        fileName: data.fileName || data.metadata?.fileName || null,
        fileType: data.fileType || data.metadata?.fileType || null,
        docId: docId,
        parentTitle: data.title,
        heading: chunk.heading,
        embedding_model: embedding ? embeddingProvider : null,
        embedding_version: embedding ? embeddingVersion : null,
        embedding_status: embedding ? "ready" : "pending",
        embedding_error: embedding ? null : "Embedding failed. Reindex to retry.",
        embedding_created_at: embedding ? new Date().toISOString() : null,
        content_hash: createHash("sha256").update(chunk.content).digest("hex").slice(0, 20),
        exact_tokens: criticalNeedles(chunk.content).slice(0, 24),
        chunk_total: knowledgeChunks.length > 1 ? knowledgeChunks.length : null,
        chunk_tokens: getTokenCount(chunk.content),
        chunk_max_tokens: maxTokensPerChunk,
        chunk_overlap_tokens: overlapTokens,
        content_length: chunk.content.length,
      };

      const createdEntry = await prisma.knowledgeBase.create({
        data: {
          chatbotId: id,
          title: knowledgeChunks.length > 1 ? `${data.title} (Part ${i + 1}/${knowledgeChunks.length})` : data.title,
          content: chunk.content,
          category: data.category || null,
          isActive: data.isActive !== undefined ? data.isActive : true,
          embedding: embedding || [],
          chunkIndex: knowledgeChunks.length > 1 ? i : null,
          sourceUrl: data.sourceUrl || null,
          metadata: metadataObj,
        },
      });

      entries.push(createdEntry);
    }

    if (entries.length === 0) {
      throw new KnowledgeIngestError("Failed to store knowledge base chunks.", 500);
    }

    console.log(`[Knowledge Base] Created ${entries.length}/${knowledgeChunks.length} knowledge base entry(ies)`);
    if (failedChunks.length > 0) {
      console.warn(`[Knowledge Base] Saved ${failedChunks.length} chunk(s) without embeddings. Reindex to retry:`, failedChunks);
    }


    invalidateRagCache(id);
    return { entries, failedChunks };
}

export interface WebPageText {
  title: string;
  text: string;
  sourceUrl: string;
}

/** Fetches a public web page and extracts readable text. Throws KnowledgeIngestError. */
export async function fetchWebPageText(rawUrl: string): Promise<WebPageText> {
  let validUrl: URL;
  try {
    validUrl = new URL(rawUrl.startsWith("http") ? rawUrl : `https://${rawUrl}`);
  } catch {
    throw new KnowledgeIngestError("Invalid URL format provided", 400);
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
    if (fetchError instanceof UnsafeUrlError) throw new KnowledgeIngestError(fetchError.message, 400);
    console.error("[Parse URL] Fetch failed:", fetchError);
    throw new KnowledgeIngestError("Could not reach that URL", 400);
  }

  if (!res.ok) {
    throw new KnowledgeIngestError(`Failed to fetch URL content (Status: ${res.status})`, 400);
  }

  const contentType = String(res.headers["content-type"] || "");
  if (!contentType.includes("text/html") && !contentType.includes("text/plain") && !contentType.includes("application/json")) {
    throw new KnowledgeIngestError("URL must return HTML or text content", 400);
  }

  const extracted = contentType.includes("text/html")
    ? htmlToKnowledgeText(res.text)
    : { title: validUrl.hostname, text: cleanExtractedText(res.text, "plain") };

  if (!extracted.text || extracted.text.length < 20) {
    throw new KnowledgeIngestError("Could not extract readable text content from URL", 400);
  }
  return { title: extracted.title || validUrl.hostname, text: extracted.text, sourceUrl: validUrl.toString() };
}
