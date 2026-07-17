import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/middleware";
import { createEmbedding, chunkText, chunkTextByTokens, getTokenCount } from "@/lib/embeddings";

// Get all knowledge base entries for a chatbot
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const user = requireAuth(request);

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

    const entries = await prisma.knowledgeBase.findMany({
      where: { chatbotId: id },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json(entries);
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || "Failed to fetch knowledge base" },
      { status: error.message === "Unauthorized" ? 401 : 500 }
    );
  }
}

// Add new knowledge base entry with RAG support
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const user = requireAuth(request);
    const data = await request.json();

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

    // Determine which embedding model to use
    // Priority: ENV (EMBEDDING_MODEL) > chatbot AI model detection > openai
    const embeddingModel = await import("@/lib/embeddings").then(m => m.getDefaultEmbeddingModel(chatbot.aiModel));
    console.log(`[Knowledge Base] Creating entry with ${embeddingModel} embeddings`);

    // Token-based chunking for more accurate chunk sizes
    // Target: 200-300 tokens per chunk with 15-20% overlap
    const maxTokensPerChunk = 250; // Middle of 200-300 range
    const overlapTokens = 50; // 20% overlap

    // Get token count for logging
    const totalTokens = getTokenCount(data.content);
    console.log(`[Knowledge Base] Content has ${totalTokens} tokens`);

    // Use token-based chunking if content is large
    const chunks = totalTokens > maxTokensPerChunk
      ? chunkTextByTokens(data.content, maxTokensPerChunk, overlapTokens, true)
      : [data.content];

    console.log(`[Knowledge Base] Content split into ${chunks.length} chunk(s) (${maxTokensPerChunk} tokens/chunk, ${overlapTokens} overlap)`);

    // Create knowledge base entries (one per chunk if chunked)
    const entries = [];

    for (let i = 0; i < chunks.length; i++) {
      const chunk = chunks[i];

      // Create embedding for title + content
      const textForEmbedding = `${data.title}\n\n${chunk}`;
      let embedding: number[] | null = null;

      try {
        embedding = await createEmbedding(textForEmbedding, embeddingModel, 3, chatbot.aiModel);
        console.log(`[Knowledge Base] Embedding created for chunk ${i + 1}/${chunks.length}`);
      } catch (embeddingError: any) {
        console.error(`[Knowledge Base] Failed to create embedding:`, embeddingError);
        // Continue without embedding (will fallback to keyword search)
      }

      // Build metadata with embedding info
      const getEmbeddingVersion = () => {
        if (!embedding) return null;
        if (embeddingModel === "openai") return "text-embedding-3-small";
        if (embeddingModel === "gemini") return "embedding-001";
        if (embeddingModel === "openrouter") return process.env.OPENROUTER_EMBEDDING_MODEL || "qwen/qwen3-embedding-8b";
        if (embeddingModel === "sentence-transformers") return "all-MiniLM-L6-v2";
        return "unknown";
      };

      const metadataObj = {
        ...(data.metadata || {}),
        embedding_model: embedding ? embeddingModel : null,
        embedding_version: getEmbeddingVersion(),
        embedding_created_at: embedding ? new Date().toISOString() : null,
        chunk_total: chunks.length > 1 ? chunks.length : null,
        chunk_tokens: getTokenCount(chunk),
        chunk_max_tokens: maxTokensPerChunk,
        chunk_overlap_tokens: overlapTokens,
        content_length: chunk.length,
        language: data.language || null,
      };

      const createdEntry = await prisma.knowledgeBase.create({
        data: {
          chatbotId: id,
          title: chunks.length > 1 ? `${data.title} (Part ${i + 1}/${chunks.length})` : data.title,
          content: chunk,
          category: data.category || null,
          isActive: data.isActive !== undefined ? data.isActive : true,
          embedding: embedding ?? [],
          chunkIndex: chunks.length > 1 ? i : null,
          sourceUrl: data.sourceUrl || null,
          metadata: metadataObj,
        },
      });

      entries.push(createdEntry);
    }

    console.log(`[Knowledge Base] Created ${entries.length} knowledge base entry(ies)`);

    // Return first entry if single, or all entries if chunked
    return NextResponse.json(entries.length === 1 ? entries[0] : { entries, chunked: true, count: entries.length });
  } catch (error: any) {
    console.error("[Knowledge Base] Error:", error);
    return NextResponse.json(
      { error: error.message || "Failed to create knowledge base entry" },
      { status: error.message === "Unauthorized" ? 401 : 500 }
    );
  }
}

// Update knowledge base entry (with re-embedding if content changed)
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const user = requireAuth(request);
    const { searchParams } = new URL(request.url);
    const entryId = searchParams.get("entryId");
    const data = await request.json();

    if (!entryId) {
      return NextResponse.json(
        { error: "Entry ID is required" },
        { status: 400 }
      );
    }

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

    // Get existing entry
    const existingEntry = await prisma.knowledgeBase.findUnique({
      where: { id: entryId },
    });

    if (!existingEntry) {
      return NextResponse.json(
        { error: "Knowledge base entry not found" },
        { status: 404 }
      );
    }

    // Check if content or title changed (need to re-create embedding)
    const contentChanged = data.title !== existingEntry.title || data.content !== existingEntry.content;

    console.log(`[Knowledge Base PATCH] Updating entry ${entryId}, content changed: ${contentChanged}`);

    if (contentChanged) {
      // Determine embedding model (uses ENV or chatbot AI model)
      const embeddingModel = await import("@/lib/embeddings").then(m => m.getDefaultEmbeddingModel(chatbot.aiModel));
      console.log(`[Knowledge Base PATCH] Re-creating ${embeddingModel} embedding`);

      // Create new embedding
      const textForEmbedding = `${data.title}\n\n${data.content}`;
      let embedding: number[] | null = null;

      try {
        embedding = await createEmbedding(textForEmbedding, embeddingModel, 3, chatbot.aiModel);
        console.log(`[Knowledge Base PATCH] New embedding created`);
      } catch (embeddingError: any) {
        console.error(`[Knowledge Base PATCH] Failed to create embedding:`, embeddingError);
        // Continue with update but without new embedding
      }

      // Update with new embedding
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
              embedding_model: embeddingModel,
              embedding_version: embeddingModel === "openai"
                ? "text-embedding-3-small"
                : embeddingModel === "gemini"
                  ? "embedding-001"
                  : embeddingModel === "openrouter"
                    ? process.env.OPENROUTER_EMBEDDING_MODEL || "qwen/qwen3-embedding-8b"
                    : "unknown",
              embedding_updated_at: new Date().toISOString(),
            },
          },
        });
      } else {
        // Update without embedding (embedding creation failed)
        await prisma.knowledgeBase.update({
          where: { id: entryId },
          data: {
            title: data.title,
            content: data.content,
            category: data.category,
            isActive: data.isActive !== undefined ? data.isActive : existingEntry.isActive,
          },
        });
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

    return NextResponse.json(updatedEntry);
  } catch (error: any) {
    console.error("[Knowledge Base PATCH] Error:", error);
    return NextResponse.json(
      { error: error.message || "Failed to update knowledge base entry" },
      { status: error.message === "Unauthorized" ? 401 : 500 }
    );
  }
}

// Delete knowledge base entry
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const user = requireAuth(request);
    const { searchParams } = new URL(request.url);
    const entryId = searchParams.get("entryId");

    if (!entryId) {
      return NextResponse.json(
        { error: "Entry ID is required" },
        { status: 400 }
      );
    }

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

    await prisma.knowledgeBase.delete({
      where: { id: entryId },
    });

    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || "Failed to delete knowledge base entry" },
      { status: error.message === "Unauthorized" ? 401 : 500 }
    );
  }
}


























