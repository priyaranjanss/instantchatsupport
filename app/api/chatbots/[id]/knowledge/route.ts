import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/middleware";
import {
  createEmbedding,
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
import { jsonError, routeError } from "@/lib/api-route";
import { invalidateRagCache } from "@/lib/rag";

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

    const embeddingProvider = getEmbeddingProvider();
    console.log(`[Knowledge Base] Creating entry with ${embeddingProvider} embeddings`);

    const sourceType = data.sourceType || data.metadata?.sourceType || "text";
    const cleanedContent = cleanExtractedText(
      data.content,
      sourceType === "csv" ? "csv" : sourceType === "pdf" ? "pdf" : sourceType === "web" ? "html" : "plain"
    ) || String(data.content || "").trim();

    if (!cleanedContent) return jsonError("Content is required", 400);

    const maxTokensPerChunk = RAG_CHUNK_TOKENS;
    const overlapTokens = RAG_CHUNK_OVERLAP;
    const totalTokens = getTokenCount(cleanedContent);
    console.log(`[Knowledge Base] Content has ${totalTokens} tokens`);

    const knowledgeChunks = chunkKnowledgeDocument(cleanedContent, maxTokensPerChunk, overlapTokens);
    console.log(`[Knowledge Base] Content split into ${knowledgeChunks.length} chunk(s) (${maxTokensPerChunk} tokens/chunk, ${overlapTokens} overlap)`);

    const entries = [];
    const failedChunks: { index: number; error: string | null }[] = [];
    const docId = data.docId || data.metadata?.docId || `doc_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;

    for (let i = 0; i < knowledgeChunks.length; i++) {
      const chunk = knowledgeChunks[i];
      const textForEmbedding = buildEmbeddingText({
        title: data.title,
        content: chunk.content,
        category: data.category || null,
        heading: chunk.heading,
        sourceType,
      });
      let embedding: number[] | null = null;
      let embeddingErrorMsg: string | null = null;

      try {
        embedding = await createEmbedding(textForEmbedding);
        console.log(`[Knowledge Base] Embedding created for chunk ${i + 1}/${knowledgeChunks.length}`);
      } catch (embeddingError: any) {
        embeddingErrorMsg = embeddingError?.message || String(embeddingError);
        console.error(`[Knowledge Base] Failed to create embedding for chunk ${i + 1}/${knowledgeChunks.length}:`, embeddingErrorMsg);
        failedChunks.push({ index: i + 1, error: embeddingErrorMsg });
      }

      if (!embedding) {
        continue;
      }

      const embeddingVersion = getEmbeddingVersion();

      const metadataObj = {
        ...(data.metadata || {}),
        sourceType,
        fileName: data.fileName || data.metadata?.fileName || null,
        fileType: data.fileType || data.metadata?.fileType || null,
        docId: docId,
        parentTitle: data.title,
        heading: chunk.heading,
        embedding_model: embeddingProvider,
        embedding_version: embeddingVersion,
        embedding_created_at: new Date().toISOString(),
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
          embedding,
          chunkIndex: knowledgeChunks.length > 1 ? i : null,
          sourceUrl: data.sourceUrl || null,
          metadata: metadataObj,
        },
      });

      entries.push(createdEntry);
    }

    if (entries.length === 0) {
      const allErrors = failedChunks.map(f => `Chunk ${f.index}: ${f.error}`).join("; ");
      return jsonError(
        `Failed to create embeddings for all ${failedChunks.length} chunk(s). ${allErrors}. Check your EMBEDDING_API_KEY and try again.`,
        502
      );
    }

    console.log(`[Knowledge Base] Created ${entries.length}/${knowledgeChunks.length} knowledge base entry(ies)`);
    if (failedChunks.length > 0) {
      console.warn(`[Knowledge Base] Skipped ${failedChunks.length} chunk(s) due to embedding failures:`, failedChunks);
    }

    invalidateRagCache(id);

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
