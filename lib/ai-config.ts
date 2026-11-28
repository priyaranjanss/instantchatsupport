import OpenAI from "openai";
import { getAppUrl } from "@/lib/app-url";

function readEnv(name: string): string {
  return process.env[name]?.trim() || "";
}

function createProviderClient(provider: string, apiKey: string, endpointUrl?: string): OpenAI {
  const defaultHeaders =
    provider === "openrouter"
      ? {
          "HTTP-Referer": getAppUrl(),
          "X-Title": "ICS",
        }
      : undefined;

  return new OpenAI({
    apiKey,
    baseURL: endpointUrl,
    defaultHeaders,
    // The SDK otherwise retries 429s for a long time. Chat tries the next
    // model itself; embeddings keep their own retry loop.
    maxRetries: 0,
    timeout: 20_000,
  });
}

export { createProviderClient };

export type EmbeddingProvider = "groq" | "openai" | "openrouter" | "gemini" | "sentence-transformers";

export function getEmbeddingConfig() {
  const apiKey = readEnv("EMBEDDING_API_KEY") || readEnv("CHAT_API_KEY");
  const embeddingProvider = readEnv("EMBEDDING_PROVIDER") || readEnv("CHAT_PROVIDER");
  const embeddingModel = readEnv("EMBEDDING_MODEL");
  
  if (apiKey?.startsWith("sk-or-")) {
    const provider = "openrouter";
    const model = embeddingModel || "qwen/qwen3-embedding-8b";
    return {
      provider,
      apiKey,
      model,
      endpointUrl: "https://openrouter.ai/api/v1",
    };
  }
  
  const provider = embeddingProvider;
  return {
    provider,
    apiKey,
    model: embeddingModel,
    endpointUrl: provider === "openrouter" ? "https://openrouter.ai/api/v1" : provider === "groq" ? "https://api.groq.com/openai/v1" : provider === "openai" ? "https://api.openai.com/v1" : undefined,
  };
}

const DEFAULT_ENDPOINTS: Record<string, string> = {
  groq: "https://api.groq.com/openai/v1",
  openai: "https://api.openai.com/v1",
  openrouter: "https://openrouter.ai/api/v1",
};

export function getChatConfig() {
  const provider = readEnv("CHAT_PROVIDER");
  return {
    provider,
    apiKey: readEnv("CHAT_API_KEY"),
    model: readEnv("CHAT_MODEL"),
    endpointUrl: readEnv("CHAT_ENDPOINT_URL") || DEFAULT_ENDPOINTS[provider],
  };
}

export function getChatClient() {
  const { provider, apiKey, model, endpointUrl } = getChatConfig();

  if (!provider || !apiKey || !model) {
    throw new Error("Missing required CHAT_PROVIDER, CHAT_API_KEY, or CHAT_MODEL in environment");
  }

  if (!endpointUrl) {
    throw new Error(`Unsupported provider: ${provider}`);
  }

  return createProviderClient(provider, apiKey, endpointUrl);
}

export function getChatModel(): string {
  return readEnv("CHAT_MODEL") || "";
}

export function getChatProvider(): string {
  return readEnv("CHAT_PROVIDER") || "";
}

export function getChatEndpoint(): string | undefined {
  return readEnv("CHAT_ENDPOINT_URL");
}