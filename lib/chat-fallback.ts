/**
 * openrouter/free is an auto-router. It is often queued and rate-limited, so
 * the first token arrives after the reply budget. Prefer small free models
 * and only then the router. A configured model other than the router is used
 * as-is.
 */
export const OPENROUTER_FREE_ROUTER = "openrouter/free";

export const FAST_FREE_MODELS = [
  "meta-llama/llama-3.2-3b-instruct:free",
  "google/gemma-2-9b-it:free",
  "mistralai/mistral-7b-instruct:free",
] as const;

/** First token budget. The router gets a little longer because it is the last try. */
export const FIRST_TOKEN_MS = 2500;
export const ROUTER_FIRST_TOKEN_MS = 8000;

export function chatModelCandidates(configured: string | null | undefined): string[] {
  const model = (configured || "").trim();
  if (model && model !== OPENROUTER_FREE_ROUTER) return [model];
  return [...FAST_FREE_MODELS, OPENROUTER_FREE_ROUTER];
}

export function firstTokenBudget(model: string, candidates: string[]): number {
  if (model === OPENROUTER_FREE_ROUTER && candidates.length > 1) return ROUTER_FIRST_TOKEN_MS;
  if (candidates.length === 1) return ROUTER_FIRST_TOKEN_MS;
  return FIRST_TOKEN_MS;
}

type ChatClient = {
  chat: {
    completions: {
      create: (body: Record<string, unknown>, options?: { signal?: AbortSignal }) => Promise<any>;
    };
  };
};

export type ChatRequest = Record<string, unknown> & { model: string; stream?: boolean };

async function firstChunk<T>(iterator: AsyncIterator<T>, timeoutMs: number, abort: () => void): Promise<IteratorResult<T>> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      iterator.next(),
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => {
          abort();
          reject(new Error("first-token-timeout"));
        }, timeoutMs);
      }),
    ]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

/** Streams until a model returns a first chunk inside its budget, then keeps that stream. */
export async function createStreamingChat(client: ChatClient | any, params: ChatRequest): Promise<{ model: string; stream: AsyncIterable<unknown> }> {
  const models = chatModelCandidates(String(params.model || ""));
  let lastError: unknown;
  for (let index = 0; index < models.length; index += 1) {
    const model = models[index];
    const controller = new AbortController();
    try {
      const raw = await client.chat.completions.create(
        { ...params, model, stream: true },
        { signal: controller.signal }
      );
      const iterator = (raw as AsyncIterable<unknown>)[Symbol.asyncIterator]();
      const first = await firstChunk(iterator, firstTokenBudget(model, models), () => controller.abort());
      async function* rest() {
        if (!first.done) yield first.value;
        while (true) {
          const next = await iterator.next();
          if (next.done) return;
          yield next.value;
        }
      }
      return { model, stream: rest() };
    } catch (error) {
      lastError = error;
      controller.abort();
      console.warn(`[chat] ${model} produced no token in time`);
      if (index === models.length - 1) throw error;
    }
  }
  throw lastError instanceof Error ? lastError : new Error("No chat model responded");
}

/** Same model order for callers that still wait for the full JSON body. */
export async function createBlockingChat(client: ChatClient | any, params: ChatRequest): Promise<{ model: string; completion: any }> {
  const models = chatModelCandidates(String(params.model || ""));
  let lastError: unknown;
  for (let index = 0; index < models.length; index += 1) {
    const model = models[index];
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), firstTokenBudget(model, models));
    try {
      const completion = await client.chat.completions.create(
        { ...params, model, stream: false },
        { signal: controller.signal }
      );
      clearTimeout(timer);
      return { model, completion };
    } catch (error) {
      clearTimeout(timer);
      lastError = error;
      controller.abort();
      console.warn(`[chat] ${model} did not finish in time`);
      if (index === models.length - 1) throw error;
    }
  }
  throw lastError instanceof Error ? lastError : new Error("No chat model responded");
}
