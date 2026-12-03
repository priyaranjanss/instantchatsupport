import { GoogleGenerativeAI } from "@google/generative-ai";
import {
  createProviderClient,
  getEmbeddingConfig,
  type EmbeddingProvider,
} from "./ai-config";
import {
  getTokenCount,
  trimToTokenLimit,
  chunkTextByTokens,
  chunkText,
} from "./token-utils";

export { getTokenCount, trimToTokenLimit, chunkTextByTokens, chunkText };
export type { EmbeddingProvider as EmbeddingModelType };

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

function embeddingError(provider: string, error: any): Error {
  const status = error?.status || error?.code;
  const message = error?.message || String(error);
  if (status === 401 || status === 403 || message.includes("401") || message.includes("403")) {
    return new Error(`${provider} authentication failed. Check EMBEDDING_API_KEY in .env`);
  }
  if (status === 429 || message.includes("429") || message.toLowerCase().includes("rate limit")) {
    return new Error(`${provider} rate limit exceeded. Please wait and try again.`);
  }
  return new Error(`Failed to create ${provider} embedding: ${message}`);
}

async function createCompatibleEmbedding(text: string, provider: string, apiKey: string, model: string, endpointUrl?: string): Promise<number[]> {
  if (!apiKey) {
    throw new Error("EMBEDDING_API_KEY is not set in environment variables");
  }

  let embeddingProvider = provider;
  if (apiKey?.startsWith("sk-or-")) {
    embeddingProvider = "openrouter";
    let newModel = model;
    if (!newModel?.includes("/") || newModel === "nomic-embed-text-v1_5") {
      newModel = "qwen/qwen3-embedding-8b";
    }
    model = newModel;
  }

  try {
    const client = createProviderClient(embeddingProvider, apiKey, endpointUrl);
    const payload = {
      model,
      input: text.substring(0, 8000),
      encoding_format: "float" as const,
    };

    let response;
    try {
      response = await client.embeddings.create({ ...payload, dimensions: 1536 });
    } catch (dimensionError: any) {
      const message = String(dimensionError?.message || dimensionError);
      if (!/dimension/i.test(message)) throw dimensionError;
      response = await client.embeddings.create(payload);
    }
    const embedding = response.data?.[0]?.embedding;
    if (!embedding || !Array.isArray(embedding)) {
      throw new Error(`Invalid embedding response from ${embeddingProvider}`);
    }
    console.log(`[${embeddingProvider}] Created embedding: ${embedding.length} → 1536 dimensions`);
    return padTo1536(embedding);
  } catch (error: any) {
    const status = error?.status || error?.code;
    const message = String(error?.message || error);
    if (status === 401 || status === 403 || message.includes("401") || message.includes("403")) {
      throw new Error(`${embeddingProvider} authentication failed. Check EMBEDDING_API_KEY in .env`);
    }
    if (status === 429 || message.includes("429") || message.toLowerCase().includes("rate limit")) {
      throw new Error(`${embeddingProvider} rate limit exceeded. Please wait and try again.`);
    }
    throw new Error(`Failed to create ${embeddingProvider} embedding: ${message}`);
  }
}

async function createGeminiEmbedding(text: string, apiKey: string, model: string): Promise<number[]> {
  if (!apiKey) {
    throw new Error("EMBEDDING_API_KEY is not set in environment variables");
  }

  const genAI = new GoogleGenerativeAI(apiKey);
  const embModel = genAI.getGenerativeModel({ model });
  const result = await embModel.embedContent(text);
  return padTo1536(result.embedding.values);
}

async function createSentenceTransformersEmbedding(text: string, model: string): Promise<number[]> {
  const apiUrl = process.env.SENTENCE_TRANSFORMERS_URL || "http://localhost:5001";

  try {
    const response = await fetch(`${apiUrl}/embed`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text: text.substring(0, 8000), model }),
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
    if (error.code === "ECONNREFUSED" || error.message?.includes("ECONNREFUSED")) {
      throw new Error(
        `Sentence Transformers server is not running at ${apiUrl}. ` +
          `Start it with: python scripts/sentence-transformers-server.py ` +
          `Or set EMBEDDING_PROVIDER to groq, openai, or openrouter`
      );
    }
    throw new Error(`Failed to create Sentence Transformers embedding: ${error.message}`);
  }
}

export function getEmbeddingProvider(): EmbeddingProvider {
  return getEmbeddingConfig().provider as EmbeddingProvider;
}

export function getEmbeddingVersion(): string {
  return getEmbeddingConfig().model;
}

async function embedOnce(text: string): Promise<number[]> {
  const config = getEmbeddingConfig();
  const provider = config.provider;
  const apiKey = config.apiKey;
  const model = config.model;
  const endpointUrl = config.endpointUrl;
  
  if (provider === "groq") {
    throw new Error(
      "Groq does not support text embeddings on api.groq.com. Please configure GEMINI_API_KEY, OPENAI_API_KEY, or OPENROUTER_API_KEY for embeddings."
    );
  }
  console.log(`[Embedding] Using ${provider} (${model})`);

  if (provider === "gemini") {
    return createGeminiEmbedding(text, apiKey, model);
  }
  if (provider === "sentence-transformers") {
    return createSentenceTransformersEmbedding(text, model);
  }
  return createCompatibleEmbedding(text, provider, apiKey, model, endpointUrl);
}

export async function createEmbedding(text: string, maxRetries: number = 3): Promise<number[]> {
  let lastError: Error | null = null;

  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      if (!text || text.trim().length === 0) {
        throw new Error("Text cannot be empty");
      }
      return await embedOnce(trimToTokenLimit(text, 8000));
    } catch (error: any) {
      lastError = error;

      const isNonRetryable =
        error.status === 404 ||
        error.code === 404 ||
        error.message?.includes("404") ||
        error.message?.includes("does not exist") ||
        error.message?.includes("not support") ||
        error.message?.includes("Groq does not support");

      if (isNonRetryable) {
        console.warn(`[Embedding] Unsupported or missing embedding model: ${error.message}`);
        throw new Error(`Failed to create embedding: ${error.message}`);
      }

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

      const isConnectionRefused =
        error.code === "ECONNREFUSED" || error.message?.includes("ECONNREFUSED");

      const shouldRetry =
        (isRateLimitError || isNetworkError) && !isConnectionRefused && attempt < maxRetries;

      if (!shouldRetry) {
        throw new Error(`Failed to create embedding: ${error.message}`);
      }

      const delayMs = Math.min(Math.pow(2, attempt) * 1000, 30000);
      console.log(`[Embedding] Retrying in ${delayMs}ms...`);
      await new Promise((resolve) => setTimeout(resolve, delayMs));
    }
  }

  throw new Error(
    `Failed to create embedding after ${maxRetries} attempts: ${lastError?.message}`
  );
}

// Instruction-tuned embedders expect queries (not documents) to carry a task prefix.
const QUERY_INSTRUCTION_MODELS = /qwen3-embedding|gte-qwen/i;
const QUERY_EMBED_TIMEOUT_MS = 1500;
const QUERY_CACHE_MS = 10 * 60 * 1000;
const QUERY_CACHE_MAX = 200;
const queryEmbeddingCache = new Map<string, { at: number; vector: number[] }>();

export function withDeadline<T>(work: Promise<T>, ms: number, label = "timed out"): Promise<T> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(label)), ms);
    work.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      (error) => {
        clearTimeout(timer);
        reject(error);
      }
    );
  });
}

export async function createQueryEmbedding(query: string): Promise<number[]> {
  const key = query.trim().toLowerCase().replace(/\s+/g, " ").slice(0, 500);
  const hit = queryEmbeddingCache.get(key);
  if (hit && Date.now() - hit.at < QUERY_CACHE_MS) {
    queryEmbeddingCache.delete(key);
    queryEmbeddingCache.set(key, hit);
    return hit.vector;
  }
  const text = QUERY_INSTRUCTION_MODELS.test(getEmbeddingConfig().model || "")
    ? `Instruct: Given a customer support question, retrieve knowledge base passages that answer it\nQuery: ${query}`
    : query;
  const vector = await withDeadline(createEmbedding(text, 1), QUERY_EMBED_TIMEOUT_MS, "embedding timeout");
  queryEmbeddingCache.set(key, { at: Date.now(), vector });
  while (queryEmbeddingCache.size > QUERY_CACHE_MAX) {
    const oldest = queryEmbeddingCache.keys().next().value;
    if (oldest === undefined) break;
    queryEmbeddingCache.delete(oldest);
  }
  return vector;
}

function canBatchEmbeddings(): boolean {
  const config = getEmbeddingConfig();
  const provider = config.apiKey?.startsWith("sk-or-") ? "openrouter" : config.provider;
  return provider !== "gemini" && provider !== "sentence-transformers" && provider !== "groq";
}

async function embedCompatibleBatch(texts: string[]): Promise<number[][]> {
  const prepared = texts.map((text) => trimToTokenLimit(text, 2000).substring(0, 8000));
  let provider = getEmbeddingConfig().provider;
  let model = getEmbeddingConfig().model;
  let apiKey = getEmbeddingConfig().apiKey;
  let endpointUrl = getEmbeddingConfig().endpointUrl;

  if (apiKey?.startsWith("sk-or-")) {
    provider = "openrouter";
    if (!model?.includes("/") || model === "nomic-embed-text-v1_5") {
      model = "qwen/qwen3-embedding-8b";
    }
    endpointUrl = "https://openrouter.ai/api/v1";
  }

  const client = createProviderClient(provider, apiKey, endpointUrl);
  const payload = {
    model,
    input: prepared,
    encoding_format: "float" as const,
  };

  let response;
  try {
    response = await client.embeddings.create({ ...payload, dimensions: 1536 });
  } catch (dimensionError: any) {
    const message = String(dimensionError?.message || dimensionError);
    if (!/dimension/i.test(message)) throw dimensionError;
    response = await client.embeddings.create(payload);
  }

  const rows = [...(response.data || [])].sort((a, b) => a.index - b.index);
  if (rows.length !== prepared.length || rows.some((row) => !Array.isArray(row.embedding))) {
    throw new Error(`Incomplete embedding batch from ${provider}`);
  }

  console.log(`[${provider}] Created ${rows.length} embeddings`);
  return rows.map((row) => padTo1536(row.embedding));
}

/**
 * Embed many chunks. A failed item is null so the caller can store the text
 * and retry later instead of dropping the passage.
 */
export async function createEmbeddings(texts: string[]): Promise<Array<number[] | null>> {
  const results: Array<number[] | null> = new Array(texts.length).fill(null);
  const jobs = texts.flatMap((text, index) => (text && text.trim() ? [{ index, text }] : []));
  const batchSize = canBatchEmbeddings() ? 16 : 1;

  for (let start = 0; start < jobs.length; start += batchSize) {
    const slice = jobs.slice(start, start + batchSize);
    const writeOneByOne = async () => {
      for (const job of slice) {
        try {
          results[job.index] = await createEmbedding(job.text);
        } catch (error: any) {
          console.error(`[Embedding] Item ${job.index + 1} failed:`, error?.message || error);
        }
      }
    };

    if (slice.length === 1 || batchSize === 1) {
      await writeOneByOne();
      continue;
    }

    try {
      const vectors = await embedCompatibleBatch(slice.map((job) => job.text));
      slice.forEach((job, index) => {
        results[job.index] = vectors[index];
      });
    } catch (error: any) {
      console.warn(`[Embedding] Batch failed (${error?.message || error}). Retrying one by one.`);
      await writeOneByOne();
    }
  }

  return results;
}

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
