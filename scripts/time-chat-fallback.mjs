/**
 * Times the chat fallback against a fake provider.
 * The previous chain waited FIRST_TOKEN_MS (2.5s) on each failed model before
 * starting the next, so three misses cost about 7.5s before the router.
 */
import { createStreamingChat, FAST_FREE_MODELS, FirstTokenTimeout } from "../lib/chat-fallback.ts";

function sleep(ms, signal) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(resolve, ms);
    if (!signal) return;
    const onAbort = () => {
      clearTimeout(timer);
      const error = new Error("aborted");
      error.name = "AbortError";
      reject(error);
    };
    if (signal.aborted) onAbort();
    else signal.addEventListener("abort", onAbort, { once: true });
  });
}

function client(delays) {
  return {
    chat: {
      completions: {
        async create(body, options) {
          const wait = delays[body.model] ?? 50;
          await sleep(wait, options?.signal);
          return (async function* () {
            yield { choices: [{ delta: { content: "Hello" } }] };
            yield { choices: [{ delta: { content: " there" } }] };
          })();
        },
      },
    },
  };
}

async function firstTokenMs(delays) {
  const started = Date.now();
  const opened = await createStreamingChat(client(delays), { model: "openrouter/free", messages: [] });
  const iterator = opened.stream[Symbol.asyncIterator]();
  const first = await iterator.next();
  return { ms: Date.now() - started, model: opened.model, text: first.value?.choices?.[0]?.delta?.content, attempts: opened.attempts.length };
}

const slow = Object.fromEntries(FAST_FREE_MODELS.map((model, index) => [model, index === 0 ? 5000 : 180]));
slow["openrouter/free"] = 400;
const fast = Object.fromEntries(FAST_FREE_MODELS.map((model) => [model, 120]));

const beforeSerialMs = 2500 * (FAST_FREE_MODELS.length - 1) + 180;
const raced = await firstTokenMs(slow);
const quick = await firstTokenMs(fast);
console.log(JSON.stringify({
  beforeSerialEstimateMs: beforeSerialMs,
  afterSlowFirstModelMs: raced.ms,
  afterSlowModel: raced.model,
  afterFastModelsMs: quick.ms,
  afterFastModel: quick.model,
}, null, 2));
if (raced.ms > 1500) {
  console.error("Race still waited on the slow model");
  process.exit(1);
}
if (quick.ms > 800) {
  console.error("A fast model did not win quickly");
  process.exit(1);
}

const capStarted = Date.now();
let capped = false;
try {
  await createStreamingChat(client({ "meta-llama/llama-3.2-3b-instruct:free": 20000, "google/gemma-2-9b-it:free": 20000, "mistralai/mistral-7b-instruct:free": 20000, "openrouter/free": 20000 }), { model: "openrouter/free", messages: [] }, { overallMs: 700 });
} catch (error) {
  capped = error instanceof FirstTokenTimeout;
}
const capMs = Date.now() - capStarted;
console.log(JSON.stringify({ capMs, capped }));
if (!capped || capMs > 1500) {
  console.error("Overall first-token cap did not fire");
  process.exit(1);
}
