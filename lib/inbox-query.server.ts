import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";

/*
 * Paged, filtered inbox listing. Built for workspaces with thousands of conversations:
 *  - never loads more than one page (default 30, max 100) of rows,
 *  - filters and searches in the database, not the browser,
 *  - returns per-queue counts so the views show real totals,
 *  - uses an id cursor (stable while new chats arrive at the top).
 */

export const INBOX_QUEUES = ["open", "human", "waiting", "resolved", "closed", "all"] as const;
export type InboxQueue = (typeof INBOX_QUEUES)[number];

const SORTS = {
  recent: [{ updatedAt: "desc" }, { id: "desc" }],
  oldest: [{ updatedAt: "asc" }, { id: "asc" }],
  newest: [{ createdAt: "desc" }, { id: "desc" }],
} satisfies Record<string, Prisma.ConversationOrderByWithRelationInput[]>;
export type InboxSort = keyof typeof SORTS;

const PRIORITIES = ["LOW", "MEDIUM", "HIGH", "URGENT"] as const;

/** Chats waiting for a person. Nothing expires this; an agent has to take over or close it. */
export function needsPersonWhere(): Prisma.ConversationWhereInput {
  return {
    OR: [
      { status: "WAITING_FOR_HUMAN" },
      {
        aiEnabled: false,
        assignedAgentId: null,
        status: { notIn: ["RESOLVED", "CLOSED"] },
      },
    ],
  };
}

function queueWhere(queue: InboxQueue): Prisma.ConversationWhereInput {
  switch (queue) {
    case "open":
      return { status: { in: ["OPEN", "IN_PROGRESS", "WAITING_FOR_HUMAN"] } };
    case "human":
      return needsPersonWhere();
    case "waiting":
      return { status: "WAITING_CUSTOMER" };
    case "resolved":
      return { status: "RESOLVED" };
    case "closed":
      return { status: "CLOSED" };
    default:
      return {};
  }
}

export async function listInbox(userId: string, params: URLSearchParams) {
  const queue = (INBOX_QUEUES as readonly string[]).includes(params.get("queue") || "")
    ? (params.get("queue") as InboxQueue)
    : "open";
  const sort: InboxSort = (params.get("sort") as InboxSort) in SORTS ? (params.get("sort") as InboxSort) : "recent";
  const limit = Math.min(100, Math.max(1, Number(params.get("limit")) || 30));
  const cursor = params.get("cursor") || undefined;
  const chatbotId = params.get("chatbotId") || undefined;
  const priority = params.get("priority")?.toUpperCase();
  const q = params.get("q")?.trim().slice(0, 100);

  // Everything except the queue, so counts show what each queue would contain under the same filters.
  const base: Prisma.ConversationWhereInput = {
    chatbot: { userId },
    ...(chatbotId ? { chatbotId } : {}),
    ...(priority && (PRIORITIES as readonly string[]).includes(priority)
      ? { priority: priority as (typeof PRIORITIES)[number] }
      : {}),
    ...(q
      ? {
          OR: [
            { visitorName: { contains: q, mode: "insensitive" } },
            { visitorEmail: { contains: q, mode: "insensitive" } },
          ],
        }
      : {}),
  };

  const [rows, ...counts] = await Promise.all([
    prisma.conversation.findMany({
      where: { ...base, ...queueWhere(queue) },
      orderBy: SORTS[sort],
      take: limit + 1,
      ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
      select: {
        id: true,
        chatbotId: true,
        visitorName: true,
        visitorEmail: true,
        status: true,
        priority: true,
        aiEnabled: true,
        assignedAgentId: true,
        handoffReason: true,
        handoffSummary: true,
        isResolved: true,
        notes: true,
        tags: true,
        rating: true,
        createdAt: true,
        updatedAt: true,
        lastSeenAt: true,
        agentReadAt: true,
        chatbot: { select: { id: true, name: true, websiteUrl: true } },
        lead: { select: { id: true, status: true } },
        messages: {
          orderBy: { createdAt: "desc" },
          take: 1,
          select: { content: true, sender: true, createdAt: true, fileName: true },
        },
        _count: { select: { messages: true } },
      },
    }),
    ...INBOX_QUEUES.map((name) => prisma.conversation.count({ where: { ...base, ...queueWhere(name) } })),
  ]);

  const hasMore = rows.length > limit;
  const page = hasMore ? rows.slice(0, limit) : rows;

  return {
    conversations: page,
    nextCursor: hasMore ? page[page.length - 1].id : null,
    counts: Object.fromEntries(INBOX_QUEUES.map((name, index) => [name, counts[index]])) as Record<InboxQueue, number>,
    queue,
  };
}
