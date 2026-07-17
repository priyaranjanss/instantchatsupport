import { prisma } from "@/lib/prisma";
import { createEmbedding, cosineSimilarity, EmbeddingModelType, getDefaultEmbeddingModel } from "@/lib/embeddings";

export interface RAGResult {
  id: string;
  title: string;
  content: string;
  category: string | null;
  similarity: number;
  chunkIndex: number | null;
  metadata: any;
}

function hasEmbedding(embedding: number[] | null | undefined): embedding is number[] {
  return Array.isArray(embedding) && embedding.length > 0;
}

/**
 * Semantic search using RAG (Retrieval Augmented Generation)
 * Computes cosine similarity in application code for MongoDB-stored embeddings
 */
export async function semanticSearch(
  chatbotId: string,
  query: string,
  topK: number = 5,
  minSimilarity: number = 0.5,
  embeddingModel?: EmbeddingModelType,
  chatbotAiModel?: string
): Promise<RAGResult[]> {
  try {
    if (!query || query.trim().length === 0) {
      console.warn("[RAG] Empty query provided");
      return [];
    }

    const actualModel = embeddingModel || getDefaultEmbeddingModel(chatbotAiModel);

    console.log(`[RAG] Semantic search for chatbot: ${chatbotId}, query: "${query.substring(0, 100)}...", model: ${actualModel}`);

    const queryEmbedding = await createEmbedding(query, actualModel, 3, chatbotAiModel);
    console.log(`[RAG] Query embedding created (${queryEmbedding.length} dimensions)`);

    const entries = await prisma.knowledgeBase.findMany({
      where: {
        chatbotId,
        isActive: true,
        embedding: { isEmpty: false },
      },
    });

    const results = entries
      .filter((entry) => hasEmbedding(entry.embedding))
      .map((entry) => ({
        id: entry.id,
        title: entry.title,
        content: entry.content,
        category: entry.category,
        chunkIndex: entry.chunkIndex,
        metadata: entry.metadata as any,
        similarity: cosineSimilarity(queryEmbedding, entry.embedding),
      }))
      .filter((result) => result.similarity >= minSimilarity)
      .sort((a, b) => b.similarity - a.similarity)
      .slice(0, topK);

    console.log(`[RAG] Found ${results.length} relevant results (min similarity: ${minSimilarity})`);

    if (results.length > 0) {
      results.forEach((r, i) => {
        console.log(`[RAG] Result ${i + 1}: "${r.title}" - Similarity: ${(r.similarity * 100).toFixed(1)}%`);
      });
    }

    return results;
  } catch (error: any) {
    console.error("[RAG] Semantic search error:", error);
    throw new Error(`Semantic search failed: ${error.message}`);
  }
}

/**
 * Hybrid search: Combine semantic search with keyword matching
 */
export async function hybridSearch(
  chatbotId: string,
  query: string,
  topK: number = 5,
  embeddingModel?: EmbeddingModelType,
  chatbotAiModel?: string
): Promise<RAGResult[]> {
  try {
    console.log(`[RAG] Hybrid search for: "${query.substring(0, 100)}..."`);

    const semanticResults = await semanticSearch(
      chatbotId,
      query,
      topK,
      0.3,
      embeddingModel,
      chatbotAiModel
    );

    const keywords = query.toLowerCase().split(/\s+/).filter((w) => w.length > 3);

    if (keywords.length > 0) {
      const keywordResults = await prisma.knowledgeBase.findMany({
        where: {
          chatbotId,
          isActive: true,
          OR: [
            { title: { contains: query } },
            { content: { contains: query } },
          ],
        },
        take: topK,
      });

      const semanticIds = new Set(semanticResults.map((r) => r.id));

      for (const kwResult of keywordResults) {
        if (!semanticIds.has(kwResult.id) && semanticResults.length < topK) {
          semanticResults.push({
            id: kwResult.id,
            title: kwResult.title,
            content: kwResult.content,
            category: kwResult.category,
            similarity: 0.6,
            chunkIndex: kwResult.chunkIndex,
            metadata: kwResult.metadata as any,
          });
        }
      }

      console.log(`[RAG] Hybrid search found ${semanticResults.length} total results (semantic + keyword)`);
    }

    return semanticResults.slice(0, topK);
  } catch (error: any) {
    console.error("[RAG] Hybrid search error:", error);
    return await fallbackKeywordSearch(chatbotId, query, topK);
  }
}

async function fallbackKeywordSearch(
  chatbotId: string,
  query: string,
  topK: number
): Promise<RAGResult[]> {
  console.log("[RAG] Using fallback keyword search");

  const results = await prisma.knowledgeBase.findMany({
    where: {
      chatbotId,
      isActive: true,
      OR: [
        { title: { contains: query } },
        { content: { contains: query } },
      ],
    },
    take: topK,
  });

  return results.map((r) => ({
    id: r.id,
    title: r.title,
    content: r.content,
    category: r.category,
    similarity: 0.5,
    chunkIndex: r.chunkIndex,
    metadata: r.metadata as any,
  }));
}

export function buildKnowledgeContext(
  results: RAGResult[],
  maxLength: number = 3000
): string {
  if (!results || results.length === 0) {
    return "";
  }

  let context = "\n\n=== COMPANY KNOWLEDGE BASE (RAG) ===\n";
  context += "You MUST use ONLY this information when answering customer questions. ";
  context += "Do NOT make up information. If the answer is not in the knowledge base, ";
  context += "politely say you don't have that information.\n\n";

  let currentLength = context.length;

  for (let i = 0; i < results.length; i++) {
    const result = results[i];

    const relevanceMarker = result.similarity > 0.7
      ? "⭐⭐⭐ HIGHLY RELEVANT ⭐⭐⭐ "
      : result.similarity > 0.6
        ? "⭐⭐ RELEVANT ⭐⭐ "
        : "";

    let entry = `${relevanceMarker}${i + 1}. ${result.title}\n`;
    entry += `${result.content}\n`;
    entry += `[Relevance: ${(result.similarity * 100).toFixed(1)}%]\n\n`;

    if (currentLength + entry.length > maxLength) {
      console.log(`[RAG] Context truncated at ${i} entries (max length: ${maxLength})`);
      break;
    }

    context += entry;
    currentLength += entry.length;
  }

  context += "=== IMPORTANT: Use ONLY the information above. Do NOT invent information. ===\n";

  return context;
}
