import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/middleware";
import { semanticSearch, hybridSearch } from "@/lib/rag";

/**
 * Test search endpoint for knowledge base
 * Allows testing RAG search from dashboard
 */
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const user = await requireAuth(request);
    const body = await request.json();
    const { 
      query, 
      searchType = "semantic", // semantic, hybrid, keyword
      topK = 5, 
      minSimilarity = 0.5 
    } = body;

    if (!query || query.trim().length === 0) {
      return NextResponse.json(
        { error: "Query is required" },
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

    console.log(`[Test Search] Chatbot: ${id}, Query: "${query}", Type: ${searchType}`);

    const { getDefaultEmbeddingModel } = await import("@/lib/embeddings");
    const embeddingModel = getDefaultEmbeddingModel(chatbot.aiModel);
    let results: any[] = [];
    let searchMethod = searchType;
    let error = null;

    try {
      if (searchType === "semantic") {
        // Pure semantic search (RAG)
        results = await semanticSearch(
          id,
          query,
          topK,
          minSimilarity,
          embeddingModel,
          chatbot.aiModel
        );
      } else if (searchType === "hybrid") {
        // Hybrid search (semantic + keyword)
        results = await hybridSearch(
          id,
          query,
          topK,
          embeddingModel,
          chatbot.aiModel
        );
      } else {
        // Keyword-only search (fallback)
        const keywordResults = await prisma.knowledgeBase.findMany({
          where: {
            chatbotId: id,
            isActive: true,
            OR: [
              {
                title: {
                  contains: query,
                },
              },
              {
                content: {
                  contains: query,
                },
              },
            ],
          },
          take: topK,
        });

        results = keywordResults.map(r => ({
          id: r.id,
          title: r.title,
          content: r.content,
          category: r.category,
          similarity: 0.5, // Fixed score for keyword matches
          chunkIndex: r.chunkIndex,
          metadata: r.metadata,
        }));
      }

      console.log(`[Test Search] Found ${results.length} results`);

    } catch (searchError: any) {
      console.error("[Test Search] Search error:", searchError);
      error = searchError.message;
      
      // Fallback to keyword search
      if (searchType !== "keyword") {
        searchMethod = "keyword (fallback)";
        const keywordResults = await prisma.knowledgeBase.findMany({
          where: {
            chatbotId: id,
            isActive: true,
            OR: [
              {
                title: {
                  contains: query,
                },
              },
              {
                content: {
                  contains: query,
                },
              },
            ],
          },
          take: topK,
        });

        results = keywordResults.map(r => ({
          id: r.id,
          title: r.title,
          content: r.content,
          category: r.category,
          similarity: 0.5,
          chunkIndex: r.chunkIndex,
          metadata: r.metadata,
        }));
      }
    }

    // Calculate statistics
    const avgSimilarity = results.length > 0
      ? results.reduce((sum, r) => sum + r.similarity, 0) / results.length
      : 0;

    const highQuality = results.filter(r => r.similarity >= 0.7).length;
    const mediumQuality = results.filter(r => r.similarity >= 0.5 && r.similarity < 0.7).length;
    const lowQuality = results.filter(r => r.similarity < 0.5).length;

    return NextResponse.json({
      success: true,
      query,
      searchMethod,
      embeddingModel,
      results: results.map(r => ({
        id: r.id,
        title: r.title,
        content: r.content.substring(0, 300) + (r.content.length > 300 ? "..." : ""), // Truncate for preview
        category: r.category,
        similarity: r.similarity,
        similarityPercentage: Math.round(r.similarity * 100),
        qualityRating: r.similarity >= 0.7 ? "high" : r.similarity >= 0.5 ? "medium" : "low",
        chunkIndex: r.chunkIndex,
        hasEmbedding: !!(r.metadata as any)?.embedding_model,
      })),
      statistics: {
        totalResults: results.length,
        avgSimilarity: Math.round(avgSimilarity * 100) / 100,
        avgSimilarityPercentage: Math.round(avgSimilarity * 100),
        qualityDistribution: {
          high: highQuality,
          medium: mediumQuality,
          low: lowQuality,
        },
      },
      error,
    });

  } catch (error: any) {
    console.error("[Test Search] Error:", error);
    return NextResponse.json(
      { 
        success: false,
        error: error.message || "Search failed",
        results: [],
      },
      { status: 500 }
    );
  }
}

