import OpenAI from "openai";
import { GoogleGenerativeAI } from "@google/generative-ai";
import { encode, decode } from "gpt-tokenizer";
import { createSentenceTransformersEmbedding } from "./sentence-transformers";
import { createOpenRouterEmbedding } from "./openrouter-embeddings";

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
 * Get default embedding model from environment or chatbot config
 * Priority: EMBEDDING_MODEL env > chatbot aiModel detection > openai
 */
export function getDefaultEmbeddingModel(chatbotAiModel?: string): EmbeddingModelType {
  // Priority 1: ENV variable
  const envModel = process.env.EMBEDDING_MODEL?.toLowerCase();
  if (envModel === "openai" || envModel === "gemini" || envModel === "sentence-transformers" || envModel === "openrouter") {
    return envModel as EmbeddingModelType;
  }

  // Priority 2: Chatbot AI model detection
  if (chatbotAiModel) {
    if (chatbotAiModel.startsWith("gemini-")) {
      return "gemini";
    }
  }

  // Priority 3: Default to OpenAI
  return "openai";
}

/**
 * Create embeddings using OpenAI, Gemini, or Sentence Transformers with retry logic
 * @param text - Text to create embedding for
 * @param model - Embedding model to use (openai, gemini, or sentence-transformers)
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
  // Auto-detect model if not specified
  const embeddingModel = model || getDefaultEmbeddingModel(chatbotAiModel);

  let lastError: Error | null = null;

  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      if (!text || text.trim().length === 0) {
        throw new Error("Text cannot be empty");
      }

      // Trim text to avoid excessive token usage (token-based, more accurate)
      // OpenAI embedding models support up to 8191 tokens
      const trimmedText = _trimToTokenLimit(text, 8000); // Max 8k tokens for safety

      if (embeddingModel === "openrouter") {
        // Use OpenRouter (supports multiple models)
        console.log("[Embedding] Using OpenRouter");
        const openrouterModel = process.env.OPENROUTER_EMBEDDING_MODEL || "qwen/qwen3-embedding-8b";
        const embedding = await createOpenRouterEmbedding(trimmedText, openrouterModel);
        return embedding; // Already padded to 1536
      } else if (embeddingModel === "sentence-transformers") {
        // Use Sentence Transformers (local/self-hosted)
        // NO FALLBACK - if server is down, fail with clear error
        console.log("[Embedding] Using Sentence Transformers (no fallback)");
        const embedding = await createSentenceTransformersEmbedding(trimmedText);
        return embedding; // Already padded to 1536
      } else if (embeddingModel === "gemini" && genAI) {
        // Use Gemini embedding model
        console.log("[Embedding] Using Gemini");
        // Note: Gemini's embedding-001 model outputs 768 dimensions
        // We'll pad it to 1536 to match OpenAI format
        const embModel = genAI.getGenerativeModel({
          model: "embedding-001"
        });

        const result = await embModel.embedContent(trimmedText);
        const embedding = result.embedding.values;

        // Pad Gemini's 768-dim embedding to 1536-dim to match OpenAI format
        // This allows us to use the same vector column for both
        const paddedEmbedding = new Array(1536).fill(0);
        for (let i = 0; i < Math.min(embedding.length, 1536); i++) {
          paddedEmbedding[i] = embedding[i];
        }

        return paddedEmbedding;
      } else {
        // Use OpenAI embedding model (default)
        console.log("[Embedding] Using OpenAI");
        const response = await openai.embeddings.create({
          model: "text-embedding-3-small", // 1536 dimensions, cheaper than ada-002
          input: trimmedText,
        });

        return response.data[0].embedding;
      }
    } catch (error: any) {
      lastError = error;
      console.error(`[Embedding] Attempt ${attempt}/${maxRetries} failed:`, error.message);

      // Check if error is retryable
      const isRateLimitError = error.status === 429 ||
        error.code === 429 ||
        error.message?.includes("rate limit") ||
        error.message?.includes("quota");

      const isNetworkError = error.code === "ECONNRESET" ||
        error.code === "ETIMEDOUT" ||
        error.message?.includes("network");

      // Don't retry ECONNREFUSED (server not running) - already handled by fallback
      const isConnectionRefused = error.code === "ECONNREFUSED" ||
        error.message?.includes("ECONNREFUSED");

      const shouldRetry = (isRateLimitError || isNetworkError) && !isConnectionRefused && attempt < maxRetries;

      if (!shouldRetry) {
        throw new Error(`Failed to create embedding: ${error.message}`);
      }

      // Exponential backoff: 2^attempt seconds
      const delayMs = Math.min(Math.pow(2, attempt) * 1000, 30000); // Max 30s
      console.log(`[Embedding] Retrying in ${delayMs}ms...`);
      await new Promise(resolve => setTimeout(resolve, delayMs));
    }
  }

  throw new Error(`Failed to create embedding after ${maxRetries} attempts: ${lastError?.message}`);
}

/**
 * Create embeddings in batch for multiple texts
 * @param texts - Array of texts to create embeddings for
 * @param model - Embedding model to use
 * @param chatbotAiModel - Optional chatbot AI model for auto-detection
 * @returns Array of embedding vectors
 */
export async function createEmbeddingBatch(
  texts: string[],
  model?: EmbeddingModelType,
  chatbotAiModel?: string
): Promise<number[][]> {
  try {
    if (!texts || texts.length === 0) {
      return [];
    }

    // Auto-detect model if not specified
    const embeddingModel = model || getDefaultEmbeddingModel(chatbotAiModel);

    if (embeddingModel === "openrouter") {
      // OpenRouter: process one by one
      const embeddings: number[][] = [];
      const openrouterModel = process.env.OPENROUTER_EMBEDDING_MODEL || "qwen/qwen3-embedding-8b";
      for (const text of texts) {
        const embedding = await createEmbedding(text, "openrouter");
        embeddings.push(embedding);
      }
      return embeddings;
    } else if (embeddingModel === "sentence-transformers") {
      // Sentence Transformers: process one by one (or use batch endpoint if available)
      const embeddings: number[][] = [];
      for (const text of texts) {
        const embedding = await createEmbedding(text, "sentence-transformers");
        embeddings.push(embedding);
      }
      return embeddings;
    } else if (embeddingModel === "gemini" && genAI) {
      // Gemini doesn't support batch, process one by one
      const embeddings: number[][] = [];
      for (const text of texts) {
        const embedding = await createEmbedding(text, "gemini");
        embeddings.push(embedding);
      }
      return embeddings;
    } else {
      // OpenAI supports batch processing
      const trimmedTexts = texts.map(t => t.substring(0, 8000));

      const response = await openai.embeddings.create({
        model: "text-embedding-3-small",
        input: trimmedTexts,
      });

      return response.data.map(d => d.embedding);
    }
  } catch (error: any) {
    console.error("Batch embedding creation failed:", error);
    throw new Error(`Failed to create batch embeddings: ${error.message}`);
  }
}

/**
 * Split large text into chunks for embedding
 * @param text - Text to chunk
 * @param maxChunkSize - Maximum size of each chunk in characters
 * @param overlap - Number of characters to overlap between chunks
 * @returns Array of text chunks
 */
export function chunkText(
  text: string,
  maxChunkSize: number = 1000,
  overlap: number = 100
): string[] {
  if (!text || text.trim().length === 0) {
    return [];
  }

  // If text is small enough, return as single chunk
  if (text.length <= maxChunkSize) {
    return [text.trim()];
  }

  const chunks: string[] = [];

  // Try to split by sentences first
  const sentences = text.match(/[^.!?]+[.!?]+/g) || [text];

  let currentChunk = "";

  for (let i = 0; i < sentences.length; i++) {
    const sentence = sentences[i].trim();

    // If adding this sentence would exceed max size
    if ((currentChunk + " " + sentence).length > maxChunkSize) {
      // Save current chunk if it's not empty
      if (currentChunk) {
        chunks.push(currentChunk.trim());
      }

      // Start new chunk
      // Include overlap from previous chunk if available
      if (overlap > 0 && currentChunk.length > overlap) {
        const overlapText = currentChunk.substring(currentChunk.length - overlap);
        currentChunk = overlapText + " " + sentence;
      } else {
        currentChunk = sentence;
      }
    } else {
      // Add sentence to current chunk
      currentChunk += (currentChunk ? " " : "") + sentence;
    }
  }

  // Add last chunk
  if (currentChunk.trim()) {
    chunks.push(currentChunk.trim());
  }

  return chunks;
}

// Import and re-export token utilities from token-utils module
import {
  getTokenCount as _getTokenCount,
  trimToTokenLimit as _trimToTokenLimit,
  chunkTextByTokens as _chunkTextByTokens
} from "./token-utils";

// Re-export for external use
export const getTokenCount = _getTokenCount;
export const trimToTokenLimit = _trimToTokenLimit;
export const chunkTextByTokens = _chunkTextByTokens;

/**
 * Calculate cosine similarity between two embedding vectors
 * @param a - First embedding vector
 * @param b - Second embedding vector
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

