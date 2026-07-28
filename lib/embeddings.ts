import OpenAI from "openai";
import { GoogleGenerativeAI } from "@google/generative-ai";
import {
  getTokenCount,
  trimToTokenLimit,
  chunkTextByTokens,
  chunkText,
} from "./token-utils";

export { getTokenCount, trimToTokenLimit, chunkTextByTokens, chunkText };

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

const genAI = process.env.GEMINI_API_KEY
  ? new GoogleGenerativeAI(process.env.GEMINI_API_KEY)
  : null;

// Embedding model configuration
// Can be overridden by EMBEDDING_MODEL env variable
export type EmbeddingModelType = "openai" | "gemini" | "sentence-transformers" | "openrouter";

/**
 * Providers return 384/768/variable dimensions; normalize to 1536 so every
 * provider can share the same vector column.
 */
function padTo1536(embedding: number[]): number[] {
  const padded = new Array(1536).fill(0);
  for (let i = 0; i < Math.min(embedding.length, 1536); i++) {
    padded[i] = embedding[i];
  }
  return padded;
}

/** OpenRouter embeddings (supports several hosted models). */
async function createOpenRouterEmbedding(text: string, model: string): Promise<number[]> {
  const apiKey = process.env.OPENROUTER_API_KEY;
  const apiUrl = process.env.OPENROUTER_API_URL || "https://openrouter.ai/api/v1";

  if (!apiKey) {
    throw new Error("OPENROUTER_API_KEY is not set in environment variables");
  }

  try {
    const response = await fetch(`${apiUrl}/embeddings`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ model, input: text.substring(0, 8000), encoding_format: "float" }),
    });

    if (!response.ok) {
      throw new Error(`OpenRouter API error: ${response.status} - ${await response.text()}`);
    }

    const embedding = (await response.json()).data?.[0]?.embedding;
    if (!embedding || !Array.isArray(embedding)) {
      throw new Error("Invalid embedding response from OpenRouter API");
    }

    console.log(`[OpenRouter] Created embedding: ${embedding.length} → 1536 dimensions`);
    return padTo1536(embedding);
  } catch (error: any) {
    console.error("[OpenRouter] Error:", error);

    if (error.message?.includes("401") || error.message?.includes("403")) {
      throw new Error("OpenRouter authentication failed. Check your OPENROUTER_API_KEY in .env");
    }
    if (error.message?.includes("429")) {
      throw new Error("OpenRouter rate limit exceeded. Please wait and try again.");
    }
    throw new Error(`Failed to create OpenRouter embedding: ${error.message}`);
  }
}

/** Local/self-hosted Sentence Transformers server (scripts/sentence-transformers-server.py). */
async function createSentenceTransformersEmbedding(text: string): Promise<number[]> {
  const apiUrl = process.env.SENTENCE_TRANSFORMERS_URL || "http://localhost:5001";

  try {
    const response = await fetch(`${apiUrl}/embed`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text: text.substring(0, 8000), model: "all-MiniLM-L6-v2" }),
    });

    if (!response.ok) {
      throw new Error(
        `Sentence Transformers API error: ${response.status} - ${await response.text()}`
      );
    }

    const embedding = (await response.json()).embedding;
    if (!embedding || !Array.isArray(embedding)) {
      throw new Error("Invalid embedding response from Sentence Transformers API");
    }

    console.log(`[Sentence Transformers] Created embedding: ${embedding.length} → 1536 dimensions`);
    return padTo1536(embedding);
  } catch (error: any) {
    console.error("[Sentence Transformers] Error:", error);

    if (error.code === "ECONNREFUSED" || error.message?.includes("ECONNREFUSED")) {
      throw new Error(
        `Sentence Transformers server is not running at ${apiUrl}. ` +
          `Start it with: python scripts/sentence-transformers-server.py ` +
          `Or change EMBEDDING_MODEL in .env to 'openai' or 'gemini'`
      );
    }
    throw new Error(`Failed to create Sentence Transformers embedding: ${error.message}`);
  }
}

/**
 * Get default embedding model from environment or chatbot config
 * Priority: EMBEDDING_MODEL env > chatbot aiModel detection > openai
 */
export function getDefaultEmbeddingModel(chatbotAiModel?: string): EmbeddingModelType {
  const envModel = process.env.EMBEDDING_MODEL?.toLowerCase();
  if (
    envModel === "openai" ||
    envModel === "gemini" ||
    envModel === "sentence-transformers" ||
    envModel === "openrouter"
  ) {
    return envModel;
  }

  if (chatbotAiModel?.startsWith("gemini-")) {
    return "gemini";
  }

  return "openai";
}

/** Dispatches to the selected provider. Every branch returns 1536 dimensions. */
async function embedOnce(text: string, model: EmbeddingModelType): Promise<number[]> {
  if (model === "openrouter") {
    console.log("[Embedding] Using OpenRouter");
    return createOpenRouterEmbedding(
      text,
      process.env.OPENROUTER_EMBEDDING_MODEL || "qwen/qwen3-embedding-8b"
    );
  }

  // NO FALLBACK - if the local server is down, fail with a clear error
  if (model === "sentence-transformers") {
    console.log("[Embedding] Using Sentence Transformers (no fallback)");
    return createSentenceTransformersEmbedding(text);
  }

  if (model === "gemini" && genAI) {
    console.log("[Embedding] Using Gemini");
    const embModel = genAI.getGenerativeModel({ model: "embedding-001" });
    const result = await embModel.embedContent(text);
    return padTo1536(result.embedding.values);
  }

  console.log("[Embedding] Using OpenAI");
  const response = await openai.embeddings.create({
    model: "text-embedding-3-small", // 1536 dimensions, cheaper than ada-002
    input: text,
  });
  return response.data[0].embedding;
}

/**
 * Create embeddings using OpenAI, Gemini, Sentence Transformers or OpenRouter with retry logic
 * @param text - Text to create embedding for
 * @param model - Embedding model to use
 * @param maxRetries - Maximum number of retries (default: 3)
 * @param chatbotAiModel - Optional chatbot AI model for auto-detection
 * @returns Array of numbers representing the embedding vector (1536 dimensions)
 */
export async function createEmbedding(
  text: string,
  model?: EmbeddingModelType,
  maxRetries: number = 3,
  chatbotAiModel?: string
): Promise<number[]> {
  const embeddingModel = model || getDefaultEmbeddingModel(chatbotAiModel);
  let lastError: Error | null = null;

  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      if (!text || text.trim().length === 0) {
        throw new Error("Text cannot be empty");
      }

      // OpenAI embedding models support up to 8191 tokens; 8k for safety
      return await embedOnce(trimToTokenLimit(text, 8000), embeddingModel);
    } catch (error: any) {
      lastError = error;
      console.error(`[Embedding] Attempt ${attempt}/${maxRetries} failed:`, error.message);

      const isRateLimitError =
        error.status === 429 ||
        error.code === 429 ||
        error.message?.includes("rate limit") ||
        error.message?.includes("quota");

      const isNetworkError =
        error.code === "ECONNRESET" ||
        error.code === "ETIMEDOUT" ||
        error.message?.includes("network");

      // Don't retry ECONNREFUSED (server not running) - already handled by fallback
      const isConnectionRefused =
        error.code === "ECONNREFUSED" || error.message?.includes("ECONNREFUSED");

      const shouldRetry =
        (isRateLimitError || isNetworkError) && !isConnectionRefused && attempt < maxRetries;

      if (!shouldRetry) {
        throw new Error(`Failed to create embedding: ${error.message}`);
      }

      // Exponential backoff: 2^attempt seconds, max 30s
      const delayMs = Math.min(Math.pow(2, attempt) * 1000, 30000);
      console.log(`[Embedding] Retrying in ${delayMs}ms...`);
      await new Promise((resolve) => setTimeout(resolve, delayMs));
    }
  }

  throw new Error(
    `Failed to create embedding after ${maxRetries} attempts: ${lastError?.message}`
  );
}

/**
 * Calculate cosine similarity between two embedding vectors
 * @returns Similarity score between 0 and 1 (1 = identical, 0 = completely different)
 */
export function cosineSimilarity(a: number[], b: number[]): number {
  if (a.length !== b.length) {
    throw new Error("Vectors must have the same length");
  }

  let dotProduct = 0;
  let normA = 0;
  let normB = 0;

  for (let i = 0; i < a.length; i++) {
    dotProduct += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }

  if (normA === 0 || normB === 0) {
    return 0;
  }

  return dotProduct / (Math.sqrt(normA) * Math.sqrt(normB));
}
