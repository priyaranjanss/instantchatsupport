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

/** First token budget. Fast models are raced together so a timeout does not stack. */
export const FIRST_TOKEN_MS = 2200;
export const ROUTER_FIRST_TOKEN_MS = 3000;
/** Hard stop for the whole race. The OpenAI SDK otherwise waits 20s per call, and a second try stacked on that. */
export const OVERALL_FIRST_TOKEN_MS = 8000;

export class FirstTokenTimeout extends Error {
  attempts: ModelAttempt[];
  constructor(attempts: ModelAttempt[] = []) {
    super("first-token-timeout");
    this.name = "FirstTokenTimeout";
    this.attempts = attempts;
  }
}

export type ModelAttempt = {
  model: string;
  ms: number;
  ok: boolean;
  reason?: string;
};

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

type OpenedStream = {
  model: string;
  stream: AsyncIterable<unknown>;
  attempts: ModelAttempt[];
};

function streamAfter(iterator: AsyncIterator<unknown>, first: IteratorResult<unknown>): AsyncIterable<unknown> {
  return {
    [Symbol.asyncIterator]() {
      let started = false;
      return {
        async next() {
          if (!started) {
            started = true;
            return first;
          }
          return iterator.next();
        },
      };
    },
  };
}

export type StreamChatOptions = { overallMs?: number };

function openModelStream(
  client: ChatClient | any,
  params: ChatRequest,
  model: string,
  budgetMs: number,
  attempts: ModelAttempt[],
  parent?: AbortSignal
): { promise: Promise<{ model: string; stream: AsyncIterable<unknown> } | null>; abort: () => void } {
  const controller = new AbortController();
  if (parent) {
    if (parent.aborted) controller.abort();
    else parent.addEventListener("abort", () => controller.abort(), { once: true });
  }
  const started = Date.now();
  const timer = setTimeout(() => controller.abort(), budgetMs);
  const promise = (async (): Promise<{ model: string; stream: AsyncIterable<unknown> } | null> => {
    try {
      const raw = await client.chat.completions.create(
        { ...params, model, stream: true },
        // `timeout` is the SDK timer. Abort alone did not stop a queued OpenRouter socket, which then ran to the 20s client timeout.
        { signal: controller.signal, timeout: budgetMs }
      );
      const iterator = (raw as AsyncIterable<unknown>)[Symbol.asyncIterator]();
      const remaining = Math.max(1, budgetMs - (Date.now() - started));
      const first = await firstChunk(iterator, remaining, () => controller.abort());
      clearTimeout(timer);
      const attempt = { model, ms: Date.now() - started, ok: true };
      attempts.push(attempt);
      console.log(JSON.stringify({ event: "chat_model_attempt", ...attempt }));
      return { model, stream: streamAfter(iterator, first) };
    } catch (error) {
      clearTimeout(timer);
      controller.abort();
      const attempt = {
        model,
        ms: Date.now() - started,
        ok: false,
        reason: error instanceof Error ? error.message : "failed",
      };
      attempts.push(attempt);
      console.log(JSON.stringify({ event: "chat_model_attempt", ...attempt }));
      return null;
    }
  })();
  return { promise, abort: () => controller.abort() };
}

/** First model to yield a token wins. The others are aborted. */
async function raceModelStreams(
  client: ChatClient | any,
  params: ChatRequest,
  models: string[],
  budgetMs: number,
  attempts: ModelAttempt[],
  parent?: AbortSignal
): Promise<{ model: string; stream: AsyncIterable<unknown> } | null> {
  if (models.length === 0 || budgetMs < 200) return null;
  const handles = models.map((model) => openModelStream(client, params, model, budgetMs, attempts, parent));
  const winner = await new Promise<{ model: string; stream: AsyncIterable<unknown> } | null>((resolve) => {
    let pending = handles.length;
    let settled = false;
    handles.forEach((handle) => {
      handle.promise.then((opened) => {
        if (opened && !settled) {
          settled = true;
          handles.forEach((other) => {
            if (other !== handle) other.abort();
          });
          resolve(opened);
          return;
        }
        pending -= 1;
        if (pending === 0 && !settled) resolve(null);
      });
    });
  });
  return winner;
}

/** Streams until some model returns a first chunk inside its budget, then keeps that stream. */
export async function createStreamingChat(
  client: ChatClient | any,
  params: ChatRequest,
  options: StreamChatOptions = {}
): Promise<OpenedStream> {
  const overall = options.overallMs ?? OVERALL_FIRST_TOKEN_MS;
  const attempts: ModelAttempt[] = [];
  const parent = new AbortController();
  const started = Date.now();
  const left = () => overall - (Date.now() - started);
  let timer: ReturnType<typeof setTimeout> | undefined;
  let settled = false;

  const run = async (): Promise<OpenedStream> => {
    const models = chatModelCandidates(String(params.model || ""));
    const fast = models.filter((model) => model !== OPENROUTER_FREE_ROUTER);
    const router = models.find((model) => model === OPENROUTER_FREE_ROUTER);
    const raced = fast.length > 1
      ? await raceModelStreams(client, params, fast, Math.min(FIRST_TOKEN_MS, Math.max(0, left())), attempts, parent.signal)
      : null;
    if (parent.signal.aborted) throw new FirstTokenTimeout(attempts);
    if (raced) return { ...raced, attempts };
    const single = fast.length === 1 ? fast[0] : !router ? models[0] : null;
    if (single && fast.length <= 1 && left() > 200) {
      const opened = await openModelStream(
        client,
        params,
        single,
        Math.min(firstTokenBudget(single, models), left()),
        attempts,
        parent.signal
      ).promise;
      if (opened) return { model: opened.model, stream: opened.stream, attempts };
    }
    if (parent.signal.aborted || left() < 400 || !router) throw new FirstTokenTimeout(attempts);
    const opened = await openModelStream(client, params, router, Math.min(ROUTER_FIRST_TOKEN_MS, left()), attempts, parent.signal).promise;
    if (opened) return { model: opened.model, stream: opened.stream, attempts };
    throw new FirstTokenTimeout(attempts);
  };

  try {
    return await Promise.race([
      run().then((value) => {
        settled = true;
        return value;
      }),
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => {
          if (settled) return;
          parent.abort();
          reject(new FirstTokenTimeout(attempts));
        }, overall);
      }),
    ]);
  } finally {
    settled = true;
    if (timer) clearTimeout(timer);
  }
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
