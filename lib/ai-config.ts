import OpenAI from "openai";

export type ChatProvider = "groq" | "openai" | "openrouter";
export type EmbeddingProvider =
  | "groq"
  | "openai"
  | "openrouter"
  | "gemini"
  | "sentence-transformers";

export type AiServiceConfig = {
  provider: string;
  apiKey: string;
  model: string;
};

const CHAT_PROVIDERS: readonly ChatProvider[] = ["groq", "openai", "openrouter"];
const EMBEDDING_PROVIDERS: readonly EmbeddingProvider[] = [
  "groq",
  "openai",
  "openrouter",
  "gemini",
  "sentence-transformers",
];

const DEFAULT_CHAT_MODEL = "openai/gpt-oss-120b";
const DEFAULT_EMBEDDING_MODEL: Record<EmbeddingProvider, string> = {
  groq: "nomic-embed-text-v1_5",
  openai: "text-embedding-3-small",
  openrouter: "qwen/qwen3-embedding-8b",
  gemini: "embedding-001",
  "sentence-transformers": "all-MiniLM-L6-v2",
};

function readEnv(name: string): string {
  return process.env[name]?.trim() || "";
}

function providerBaseURL(provider: string): string | undefined {
  if (provider === "groq") return "https://api.groq.com/openai/v1";
  if (provider === "openrouter") return "https://openrouter.ai/api/v1";
  return undefined;
}

function parseChatProvider(value: string): ChatProvider {
  const normalized = value.toLowerCase();
  return CHAT_PROVIDERS.includes(normalized as ChatProvider)
    ? (normalized as ChatProvider)
    : "groq";
}

function parseEmbeddingProvider(value: string): EmbeddingProvider {
  const normalized = value.toLowerCase();
  return EMBEDDING_PROVIDERS.includes(normalized as EmbeddingProvider)
    ? (normalized as EmbeddingProvider)
    : "groq";
}

/** Platform chat settings: CHAT_PROVIDER, CHAT_API_KEY, CHAT_MODEL. */
export function getChatConfig(): AiServiceConfig {
  const provider = parseChatProvider(readEnv("CHAT_PROVIDER") || "groq");
  return {
    provider,
    apiKey: readEnv("CHAT_API_KEY"),
    model: readEnv("CHAT_MODEL") || DEFAULT_CHAT_MODEL,
  };
}

/**
 * Platform embedding settings: EMBEDDING_PROVIDER, EMBEDDING_API_KEY, EMBEDDING_MODEL.
 * If the embedding key is omitted, CHAT_API_KEY is reused.
 */
export function getEmbeddingConfig(): AiServiceConfig {
  const chat = getChatConfig();
  let provider = parseEmbeddingProvider(readEnv("EMBEDDING_PROVIDER") || chat.provider);
  let apiKey = readEnv("EMBEDDING_API_KEY") || chat.apiKey;
  let model = readEnv("EMBEDDING_MODEL") || DEFAULT_EMBEDDING_MODEL[provider];

  // Route by key prefix so an OpenRouter key is never sent to Groq.
  if (apiKey.startsWith("sk-or-")) {
    provider = "openrouter";
    if (!model.includes("/") || model === DEFAULT_EMBEDDING_MODEL.groq) {
      model = DEFAULT_EMBEDDING_MODEL.openrouter;
    }
  }

  // Groq does not support text embeddings on api.groq.com.
  // Fall back to Gemini, OpenAI, or OpenRouter if keys are present.
  if (provider === "groq") {
    const geminiKey = process.env.GEMINI_API_KEY || process.env.GOOGLE_GENERATIVE_AI_API_KEY;
    const openaiKey = process.env.OPENAI_API_KEY;
    const openrouterKey = process.env.OPENROUTER_API_KEY || (apiKey.startsWith("sk-or-") ? apiKey : "");

    if (geminiKey) {
      provider = "gemini";
      apiKey = geminiKey.trim();
      model = DEFAULT_EMBEDDING_MODEL.gemini;
    } else if (openaiKey) {
      provider = "openai";
      apiKey = openaiKey.trim();
      model = DEFAULT_EMBEDDING_MODEL.openai;
    } else if (openrouterKey) {
      provider = "openrouter";
      apiKey = openrouterKey.trim();
      model = DEFAULT_EMBEDDING_MODEL.openrouter;
    }
  }

  return {
    provider,
    apiKey,
    model,
  };
}

export function createProviderClient(provider: string, apiKey: string): OpenAI {
  const defaultHeaders =
    provider === "openrouter"
      ? {
          "HTTP-Referer": process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000",
          "X-Title": "ICS",
        }
      : undefined;

  return new OpenAI({
    apiKey,
    baseURL: providerBaseURL(provider),
    defaultHeaders,
  });
}

export function getChatClient(): OpenAI {
  const { provider, apiKey } = getChatConfig();
  return createProviderClient(provider, apiKey);
}

export function getChatModel(): string {
  return getChatConfig().model;
}
