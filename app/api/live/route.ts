import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/middleware";

/**
 * Live updates for the dashboard (Server-Sent Events).
 *
 * The browser keeps one connection open per tab. Every couple of seconds the
 * server checks three cheap, indexed signals and pushes an event only when one
 * changes:
 *   inbox          a conversation was created or updated (new visitor message, status change)
 *   messages       the open conversation (?c=<id>) got a new message, including bot replies
 *   notifications  the unread notification count changed
 * The page then refetches what it shows. Connections close after a few minutes
 * and EventSource reconnects on its own, which keeps serverless functions short.
 */

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 300;

const TICK_MS = 2_000;
const LIFETIME_MS = 270_000;
const HEARTBEAT_MS = 25_000;

export async function GET(request: NextRequest) {
  let userId: string;
  try {
    userId = (await requireAuth(request)).userId;
  } catch {
    return new Response("Unauthorized", { status: 401 });
  }

  const conversationParam = request.nextUrl.searchParams.get("c");
  // Only follow a conversation this user owns.
  const conversationId =
    conversationParam &&
    (await prisma.conversation.findFirst({
      where: { id: conversationParam, chatbot: { userId } },
      select: { id: true },
    }))
      ? conversationParam
      : null;

  const encoder = new TextEncoder();
  let closed = false;
  let timer: ReturnType<typeof setTimeout> | null = null;

  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      const send = (chunk: string) => {
        if (closed) return;
        try {
          controller.enqueue(encoder.encode(chunk));
        } catch {
          closed = true;
        }
      };
      const close = () => {
        if (closed) return;
        closed = true;
        if (timer) clearTimeout(timer);
        try {
          controller.close();
        } catch {}
      };
      request.signal.addEventListener("abort", close);

      // Reconnect quickly after the planned close.
      send("retry: 1000\n\n");

      const started = Date.now();
      let lastHeartbeat = started;
      let chatbotIds: string[] = [];
      let chatbotsLoadedAt = 0;
      let last = { inbox: "", messages: "", notifications: "" };
      let first = true;

      const tick = async () => {
        if (closed) return;
        try {
          if (Date.now() - chatbotsLoadedAt > 60_000) {
            const bots = await prisma.chatbot.findMany({ where: { userId }, select: { id: true } });
            chatbotIds = bots.map((b) => b.id);
            chatbotsLoadedAt = Date.now();
          }

          const [latestConversation, latestMessage, unread] = await Promise.all([
            chatbotIds.length
              ? prisma.conversation.findFirst({
                  where: { chatbotId: { in: chatbotIds } },
                  orderBy: { updatedAt: "desc" },
                  select: { id: true, updatedAt: true, status: true },
                })
              : Promise.resolve(null),
            conversationId
              ? prisma.message.findFirst({
                  where: { conversationId },
                  orderBy: { createdAt: "desc" },
                  select: { id: true },
                })
              : Promise.resolve(null),
            prisma.notification.count({ where: { userId, isRead: false } }),
          ]);

          const now = {
            inbox: latestConversation
              ? `${latestConversation.id}:${latestConversation.updatedAt.getTime()}:${latestConversation.status}`
              : "none",
            messages: latestMessage?.id ?? "none",
            notifications: String(unread),
          };

          if (first) {
            send(`event: ready\ndata: ${JSON.stringify({ unread })}\n\n`);
            first = false;
          } else {
            if (now.inbox !== last.inbox) send(`event: inbox\ndata: {}\n\n`);
            if (conversationId && now.messages !== last.messages) {
              send(`event: messages\ndata: ${JSON.stringify({ conversationId })}\n\n`);
            }
            if (now.notifications !== last.notifications) {
              send(`event: notifications\ndata: ${JSON.stringify({ unread })}\n\n`);
            }
          }
          last = now;

          if (Date.now() - lastHeartbeat > HEARTBEAT_MS) {
            send(": keep-alive\n\n");
            lastHeartbeat = Date.now();
          }
        } catch (error) {
          console.error("[live] tick failed:", (error as Error)?.message);
        }

        if (Date.now() - started > LIFETIME_MS) return close();
        timer = setTimeout(tick, TICK_MS);
      };

      await tick();
    },
    cancel() {
      closed = true;
      if (timer) clearTimeout(timer);
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
      "X-Accel-Buffering": "no",
    },
  });
}
