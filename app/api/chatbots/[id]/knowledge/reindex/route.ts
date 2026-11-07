import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/middleware";
import { createEmbeddings, getEmbeddingProvider, getEmbeddingVersion } from "@/lib/embeddings";
import { buildEmbeddingText } from "@/lib/knowledge-text";
import { jsonError, routeError } from "@/lib/api-route";
import { invalidateRagCache } from "@/lib/rag";

function hasEmbedding(embedding: number[] | null | undefined): boolean {
  return Array.isArray(embedding) && embedding.length > 0;
}

function hasCurrentEmbedding(entry: { embedding: number[]; metadata: unknown }): boolean {
  const version = (entry.metadata as any)?.embedding_version;
  return hasEmbedding(entry.embedding) && (!version || version === getEmbeddingVersion());
}

/**
 * Bulk re-index knowledge base entries
 */
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const user = await requireAuth(request);
    const body = await request.json();
    const { force = false } = body;
    const entryIds: string[] = Array.isArray(body.entryIds)
      ? body.entryIds.filter((value: unknown): value is string => typeof value === "string")
      : [];

    console.log(`[Knowledge Base Reindex] Starting reindex for chatbot: ${id}, force: ${force}`);

    const chatbot = await prisma.chatbot.findFirst({
      where: {
        id: id,
        userId: user.userId,
      },
    });

    if (!chatbot) return jsonError("Chatbot not found", 404);

    const embeddingProvider = getEmbeddingProvider();
    console.log(`[Knowledge Base Reindex] Using ${embeddingProvider} embeddings`);

    const whereConditions: any = {
      chatbotId: id,
      isActive: true,
    };

    if (entryIds.length > 0) {
      whereConditions.id = { in: entryIds };
      console.log(`[Knowledge Base Reindex] Reindexing specific entries: ${entryIds.length}`);
    }

    if (!force && entryIds.length === 0) {
      const candidateEntries = await prisma.knowledgeBase.findMany({
        where: whereConditions,
        select: { id: true, embedding: true, metadata: true },
      });

      const idsToReindex = candidateEntries
        .filter((entry) => !hasCurrentEmbedding(entry))
        .map((entry) => entry.id);

      if (idsToReindex.length === 0) {
        return NextResponse.json({
          success: true,
          reindexed: 0,
          skipped: 0,
          errors: 0,
          message: "All entries already have up-to-date embeddings",
        });
      }

      whereConditions.id = { in: idsToReindex };
      console.log(`[Knowledge Base Reindex] Found ${idsToReindex.length} entries with missing or outdated embeddings`);
    }

    const entries = await prisma.knowledgeBase.findMany({
      where: whereConditions,
      orderBy: { createdAt: "desc" },
    });

    console.log(`[Knowledge Base Reindex] Processing ${entries.length} entries`);

    let reindexed = 0;
    let errors = 0;
    const errorDetails: Array<{ entryId: string; title: string; error: string }> = [];
    const batchSize = 8;

    for (let start = 0; start < entries.length; start += batchSize) {
      const slice = entries.slice(start, start + batchSize);
      const texts = slice.map((entry) => {
        const meta = (entry.metadata as any) || {};
        return buildEmbeddingText({
          title: entry.title,
          content: entry.content,
          category: entry.category,
          heading: meta.heading || null,
          sourceType: meta.sourceType || null,
        });
      });

      let vectors: Array<number[] | null> = texts.map(() => null);
      try {
        vectors = await createEmbeddings(texts);
      } catch (error: any) {
        console.error("[Knowledge Base Reindex] Batch error:", error);
      }

      for (let index = 0; index < slice.length; index++) {
        const entry = slice[index];
        const embedding = vectors[index];
        if (!embedding) {
          errors++;
          errorDetails.push({
            entryId: entry.id,
            title: entry.title,
            error: "Embedding failed",
          });
          continue;
        }

        try {
          await prisma.knowledgeBase.update({
            where: { id: entry.id },
            data: {
              embedding,
              metadata: {
                ...(entry.metadata as any || {}),
                embedding_model: embeddingProvider,
                embedding_version: getEmbeddingVersion(),
                embedding_status: "ready",
                embedding_error: null,
                embedding_created_at: new Date().toISOString(),
              },
            },
          });
          reindexed++;
        } catch (error: any) {
          console.error(`[Knowledge Base Reindex] Error for ${entry.title}:`, error);
          errors++;
          errorDetails.push({
            entryId: entry.id,
            title: entry.title,
            error: error.message || "Unknown error",
          });
        }
      }

      if (start + batchSize < entries.length) {
        await new Promise((resolve) => setTimeout(resolve, 150));
      }
    }

    console.log(`[Knowledge Base Reindex] Complete - Reindexed: ${reindexed}, Errors: ${errors}`);

    invalidateRagCache(id);

    return NextResponse.json({
      success: true,
      reindexed,
      skipped: 0,
      errors,
      total: entries.length,
      errorDetails: errorDetails.length > 0 ? errorDetails : undefined,
      embeddingModel: embeddingProvider,
      embeddingVersion: getEmbeddingVersion(),
    });
  } catch (error) {
    return routeError("[Knowledge Base Reindex] Error:", error, "Failed to reindex knowledge base");
  }
}

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const user = await requireAuth(request);

    const chatbot = await prisma.chatbot.findFirst({
      where: {
        id: id,
        userId: user.userId,
      },
    });

    if (!chatbot) return jsonError("Chatbot not found", 404);

    const totalEntries = await prisma.knowledgeBase.count({
      where: { chatbotId: id, isActive: true },
    });

    const entries = await prisma.knowledgeBase.findMany({
      where: { chatbotId: id, isActive: true },
      select: { embedding: true, metadata: true },
    });

    const withEmbeddings = entries.filter(hasCurrentEmbedding).length;
    const withoutEmbeddings = totalEntries - withEmbeddings;
    const percentage = totalEntries > 0 ? Math.round((withEmbeddings / totalEntries) * 100) : 0;

    return NextResponse.json({
      totalEntries,
      withEmbeddings,
      withoutEmbeddings,
      percentage,
      embeddingModel: getEmbeddingProvider(),
      embeddingVersion: getEmbeddingVersion(),
    });
  } catch (error) {
    return routeError("[Knowledge Base Reindex Status] Error:", error, "Failed to get reindex status");
  }
}
