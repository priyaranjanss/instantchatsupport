import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/middleware";
import { createEmbedding, getDefaultEmbeddingModel } from "@/lib/embeddings";

function hasEmbedding(embedding: number[] | null | undefined): boolean {
  return Array.isArray(embedding) && embedding.length > 0;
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
    const { force = false, entryIds = [] } = body;

    console.log(`[Knowledge Base Reindex] Starting reindex for chatbot: ${id}, force: ${force}`);

    const chatbot = await prisma.chatbot.findFirst({
      where: {
        id: id,
        userId: user.userId,
      },
    });

    if (!chatbot) {
      return NextResponse.json(
        { error: "Chatbot not found" },
        { status: 404 }
      );
    }

    const embeddingModel = getDefaultEmbeddingModel(chatbot.aiModel);
    console.log(`[Knowledge Base Reindex] Using ${embeddingModel} embeddings`);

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
        select: { id: true, embedding: true },
      });

      const idsWithoutEmbeddings = candidateEntries
        .filter((entry) => !hasEmbedding(entry.embedding))
        .map((entry) => entry.id);

      if (idsWithoutEmbeddings.length === 0) {
        return NextResponse.json({
          success: true,
          reindexed: 0,
          skipped: 0,
          errors: 0,
          message: "All entries already have embeddings",
        });
      }

      whereConditions.id = { in: idsWithoutEmbeddings };
      console.log(`[Knowledge Base Reindex] Found ${idsWithoutEmbeddings.length} entries without embeddings`);
    }

    const entries = await prisma.knowledgeBase.findMany({
      where: whereConditions,
      orderBy: { createdAt: "desc" },
    });

    console.log(`[Knowledge Base Reindex] Processing ${entries.length} entries`);

    let reindexed = 0;
    const skipped = 0;
    let errors = 0;
    const errorDetails: Array<{ entryId: string; title: string; error: string }> = [];

    for (const entry of entries) {
      try {
        console.log(`[Knowledge Base Reindex] Processing: ${entry.title} (${entry.id})`);

        const textForEmbedding = `${entry.title}\n\n${entry.content}`;
        const embedding = await createEmbedding(textForEmbedding, embeddingModel);

        await prisma.knowledgeBase.update({
          where: { id: entry.id },
          data: {
            embedding,
            metadata: {
              ...(entry.metadata as any || {}),
              embedding_model: embeddingModel,
              embedding_version: embeddingModel === "openai"
                ? "text-embedding-3-small"
                : embeddingModel === "gemini"
                  ? "embedding-001"
                  : embeddingModel === "openrouter"
                    ? process.env.OPENROUTER_EMBEDDING_MODEL || "qwen/qwen3-embedding-8b"
                    : "unknown",
              embedding_created_at: new Date().toISOString(),
            },
          },
        });

        reindexed++;
        console.log(`[Knowledge Base Reindex] Reindexed: ${entry.title}`);

        await new Promise((resolve) => setTimeout(resolve, 100));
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

    console.log(`[Knowledge Base Reindex] Complete - Reindexed: ${reindexed}, Errors: ${errors}`);

    return NextResponse.json({
      success: true,
      reindexed,
      skipped,
      errors,
      total: entries.length,
      errorDetails: errorDetails.length > 0 ? errorDetails : undefined,
      embeddingModel,
    });
  } catch (error: any) {
    console.error("[Knowledge Base Reindex] Error:", error);
    return NextResponse.json(
      { error: error.message || "Failed to reindex knowledge base" },
      { status: error.message === "Unauthorized" ? 401 : 500 }
    );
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

    if (!chatbot) {
      return NextResponse.json(
        { error: "Chatbot not found" },
        { status: 404 }
      );
    }

    const totalEntries = await prisma.knowledgeBase.count({
      where: { chatbotId: id, isActive: true },
    });

    const entries = await prisma.knowledgeBase.findMany({
      where: { chatbotId: id, isActive: true },
      select: { embedding: true },
    });

    const withEmbeddings = entries.filter((entry) => hasEmbedding(entry.embedding)).length;
    const withoutEmbeddings = totalEntries - withEmbeddings;
    const percentage = totalEntries > 0 ? Math.round((withEmbeddings / totalEntries) * 100) : 0;

    return NextResponse.json({
      totalEntries,
      withEmbeddings,
      withoutEmbeddings,
      percentage,
      embeddingModel: getDefaultEmbeddingModel(chatbot.aiModel),
    });
  } catch (error: any) {
    console.error("[Knowledge Base Reindex Status] Error:", error);
    return NextResponse.json(
      { error: error.message || "Failed to get reindex status" },
      { status: error.message === "Unauthorized" ? 401 : 500 }
    );
  }
}
