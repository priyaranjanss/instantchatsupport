import { NextRequest } from "next/server";
import { getCorsHeadersForKnownChatbot } from "./cors";
import type { ChatbotSites } from "./widget-origin";

/**
 * Server-sent events for /api/ai/chat.
 * start() is synchronous and already queued a comment plus a ready event,
 * so the runtime can flush headers before retrieval or the model begins.
 */

export type ChatSse = {
  response: Response;
  send: (event: unknown) => void;
  close: () => void;
};

export function openFlushedChatSse(request: NextRequest, chatbot: ChatbotSites | null): ChatSse {
  const encoder = new TextEncoder();
  let controller: ReadableStreamDefaultController<Uint8Array> | null = null;
  const write = (chunk: string) => {
    try {
      controller?.enqueue(encoder.encode(chunk));
    } catch {
      // The client already went away.
    }
  };
  const stream = new ReadableStream<Uint8Array>({
    start(ctrl) {
      controller = ctrl;
      ctrl.enqueue(encoder.encode(`: ${" ".repeat(2048)}\n\ndata: ${JSON.stringify({ type: "ready" })}\n\n`));
    },
  });
  const headers = new Headers({
    "Content-Type": "text/event-stream; charset=utf-8",
    "Cache-Control": "no-cache, no-store, no-transform",
    "X-Accel-Buffering": "no",
  });
  for (const [key, value] of Object.entries(getCorsHeadersForKnownChatbot(request, chatbot))) {
    headers.set(key, value);
  }
  return {
    response: new Response(stream, { headers }),
    send(event: unknown) {
      write(`data: ${JSON.stringify(event)}\n\n`);
    },
    close() {
      try {
        controller?.close();
      } catch {
        // Already closed.
      }
    },
  };
}

/** Turns an early JSON response (limit, auth, paused) into one SSE event. */
export async function relayResponseToSse(sse: ChatSse, response: Response): Promise<void> {
  let data: unknown = null;
  try {
    data = await response.clone().json();
  } catch {
    data = null;
  }
  if (!data || typeof data !== "object") {
    sse.send({ type: "error", error: "AI response could not be retrieved. Please try again later." });
    return;
  }
  const record = data as Record<string, unknown>;
  if (typeof record.error === "string" && record.error) {
    sse.send({ type: "error", error: record.error });
    return;
  }
  sse.send({ type: "done", ...record });
}
