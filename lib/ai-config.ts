import OpenAI from "openai";

function readEnv(name: string): string {
  return process.env[name]?.trim() || "";
}

function createProviderClient(provider: string, apiKey: string, endpointUrl?: string): OpenAI {
  const defaultHeaders =
    provider === "openrouter"
      ? {
          "HTTP-Referer": process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000",
          "X-Title": "ICS",
        }
      : undefined;

  return new OpenAI({
    apiKey,
    baseURL: endpointUrl,
    defaultHeaders,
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

export function getChatClient() {
  const provider = readEnv("CHAT_PROVIDER");
  const apiKey = readEnv("CHAT_API_KEY");
  const model = readEnv("CHAT_MODEL");
  let endpointUrl = readEnv("CHAT_ENDPOINT_URL");
  
  if (!provider || !apiKey || !model) {
    throw new Error("Missing required CHAT_PROVIDER, CHAT_API_KEY, or CHAT_MODEL in environment");
  }
  
  let defaultEndpointUrl: string | undefined;
  if (provider === "groq") {
    defaultEndpointUrl = "https://api.groq.com/openai/v1";
  } else if (provider === "openai") {
    defaultEndpointUrl = "https://api.openai.com/v1";
  } else if (provider === "openrouter") {
    defaultEndpointUrl = "https://openrouter.ai/api/v1";
  }
  
  endpointUrl = endpointUrl || defaultEndpointUrl;
  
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