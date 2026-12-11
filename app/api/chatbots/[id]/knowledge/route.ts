import { createHash } from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/middleware";
import {
  createEmbedding,
  createEmbeddings,
  getTokenCount,
  getEmbeddingProvider,
  getEmbeddingVersion,
} from "@/lib/embeddings";
import {
  chunkKnowledgeDocument,
  buildEmbeddingText,
  cleanExtractedText,
  RAG_CHUNK_TOKENS,
  RAG_CHUNK_OVERLAP,
} from "@/lib/knowledge-text";
import { criticalNeedles } from "@/lib/rag-rank";
import { jsonError, routeError } from "@/lib/api-route";
import { invalidateRagCache } from "@/lib/rag";
import { ingestKnowledgeDocument, KnowledgeIngestError } from "@/lib/knowledge-ingest.server";

const findOwnedChatbot = (id: string, userId: string) =>
  prisma.chatbot.findFirst({ where: { id, userId } });

// Get all knowledge base entries for a chatbot
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const user = await requireAuth(request);

    const chatbot = await findOwnedChatbot(id, user.userId);

    if (!chatbot) return jsonError("Chatbot not found", 404);

    const entries = await prisma.knowledgeBase.findMany({
      where: { chatbotId: id },
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        title: true,
        content: true,
        category: true,
        chunkIndex: true,
        createdAt: true,
        updatedAt: true,
        isActive: true,
        metadata: true,
        sourceUrl: true,
      },
    });

    return NextResponse.json(entries);
  } catch (error) {
    return routeError("[Knowledge Base GET] Error:", error, "Failed to fetch knowledge base");
  }
}

// Add new knowledge base entry with RAG support
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const user = await requireAuth(request);
    const data = await request.json();

    const chatbot = await findOwnedChatbot(id, user.userId);

    if (!chatbot) return jsonError("Chatbot not found", 404);

    let entries;
    try {
      ({ entries } = await ingestKnowledgeDocument(id, data));
    } catch (error) {
      if (error instanceof KnowledgeIngestError) return jsonError(error.message, error.status);
      throw error;
    }

    // Return first entry if single, or all entries if chunked
    return NextResponse.json(entries.length === 1 ? entries[0] : { entries, chunked: true, count: entries.length });
  } catch (error) {
    return routeError("[Knowledge Base] Error:", error, "Failed to create knowledge base entry");
  }
}

// Update knowledge base entry (with re-embedding if content changed)
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const user = await requireAuth(request);
    const { searchParams } = new URL(request.url);
    const entryId = searchParams.get("entryId");
    const data = await request.json();

    if (!entryId) return jsonError("Entry ID is required", 400);

    const chatbot = await findOwnedChatbot(id, user.userId);

    if (!chatbot) return jsonError("Chatbot not found", 404);

    // Get existing entry
    const existingEntry = await prisma.knowledgeBase.findFirst({
      where: { id: entryId, chatbotId: id },
    });

    if (!existingEntry) return jsonError("Knowledge base entry not found", 404);

    // Check if content or title changed (need to re-create embedding)
    const contentChanged = data.title !== existingEntry.title || data.content !== existingEntry.content;

    console.log(`[Knowledge Base PATCH] Updating entry ${entryId}, content changed: ${contentChanged}`);

    if (contentChanged) {
      const embeddingProvider = getEmbeddingProvider();
      console.log(`[Knowledge Base PATCH] Re-creating ${embeddingProvider} embedding`);

      const existingMeta = (existingEntry.metadata as any) || {};
      const textForEmbedding = buildEmbeddingText({
        title: data.title,
        content: data.content,
        category: data.category ?? existingEntry.category,
        heading: data.metadata?.heading || existingMeta.heading || null,
        sourceType: existingMeta.sourceType || null,
      });
      let embedding: number[] | null = null;
      let embeddingErrorMsg: string | null = null;

      try {
        embedding = await createEmbedding(textForEmbedding);
        console.log(`[Knowledge Base PATCH] New embedding created`);
      } catch (embeddingError: any) {
        embeddingErrorMsg = embeddingError?.message || String(embeddingError);
        console.error(`[Knowledge Base PATCH] Failed to create embedding:`, embeddingErrorMsg);
      }

      if (embedding) {
        await prisma.knowledgeBase.update({
          where: { id: entryId },
          data: {
            title: data.title,
            content: data.content,
            category: data.category || null,
            isActive: data.isActive !== undefined ? data.isActive : existingEntry.isActive,
            embedding,
            metadata: {
              ...(existingEntry.metadata as any || {}),
              ...(data.metadata || {}),
              embedding_model: embeddingProvider,
              embedding_version: getEmbeddingVersion(),
              embedding_updated_at: new Date().toISOString(),
            },
          },
        });
      } else {
        return jsonError(
          `Failed to create embedding: ${embeddingErrorMsg || "Unknown error"}. Check your EMBEDDING_API_KEY and try again.`,
          502
        );
      }
    } else {
      // Only metadata changed, update without re-embedding
      await prisma.knowledgeBase.update({
        where: { id: entryId },
        data: {
          category: data.category,
          isActive: data.isActive !== undefined ? data.isActive : existingEntry.isActive,
        },
      });
      console.log(`[Knowledge Base PATCH] Only metadata updated (no re-embedding needed)`);
    }

    // Fetch updated entry
    const updatedEntry = await prisma.knowledgeBase.findUnique({
      where: { id: entryId },
    });

    invalidateRagCache(id);
    return NextResponse.json(updatedEntry);
  } catch (error) {
    return routeError("[Knowledge Base PATCH] Error:", error, "Failed to update knowledge base entry");
  }
}

// Delete knowledge base entry (single entry or all entries under a document ID)
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const user = await requireAuth(request);
    const { searchParams } = new URL(request.url);
    const entryId = searchParams.get("entryId");
    const docId = searchParams.get("docId");

    if (!entryId && !docId) return jsonError("Entry ID or Document ID is required", 400);

    const chatbot = await findOwnedChatbot(id, user.userId);

    if (!chatbot) return jsonError("Chatbot not found", 404);

    if (docId) {
      const allEntries = await prisma.knowledgeBase.findMany({
        where: { chatbotId: id },
        select: { id: true, metadata: true },
      });

      const matchingIds = allEntries
        .filter((e) => (e.metadata as any)?.docId === docId || e.id === entryId)
        .map((e) => e.id);

      if (matchingIds.length > 0) {
        await prisma.knowledgeBase.deleteMany({
          where: { id: { in: matchingIds }, chatbotId: id },
        });
      }
    } else if (entryId) {
      await prisma.knowledgeBase.deleteMany({
        where: { id: entryId, chatbotId: id },
      });
    }

    invalidateRagCache(id);
    return NextResponse.json({ success: true });
  } catch (error) {
    return routeError("[Knowledge Base DELETE] Error:", error, "Failed to delete knowledge base entry");
  }
}
