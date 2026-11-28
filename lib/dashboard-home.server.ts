import { cookies } from "next/headers";
import { prisma } from "@/lib/prisma";
import { verifyToken } from "@/lib/auth";
import { AUTH_COOKIE_NAME } from "@/lib/auth-cookie";
import { needsPersonWhere } from "@/lib/inbox-query.server";

const CACHE_MS = 15_000;
const cache = new Map<string, { at: number; data: DashboardHome }>();

export type DashboardHome = {
  firstName: string;
  chatbots: Array<{
    id: string;
    name: string;
    isActive?: boolean;
    websiteUrl?: string | null;
    _count?: { conversations?: number };
  }>;
  conversations: Array<{
    id: string;
    visitorName?: string | null;
    visitorEmail?: string | null;
    status?: string;
    isResolved?: boolean;
    aiEnabled?: boolean;
    assignedAgentId?: string | null;
    createdAt: string;
    updatedAt: string;
    chatbot?: { id: string; name: string } | null;
    messages?: Array<{ content?: string }>;
  }>;
  homeSummary: { open: number; total: number; week: number; resolved: number; needsPerson: number };
  trendStarts: string[];
  leadStats: {
    totalLeads: number;
    totalValue: number;
    conversionRate: string;
    statusBreakdown: Record<string, number>;
  };
  analytics: {
    totalMessages: number;
    avgResponseTime: number;
    satisfactionRate: number;
    topQuestions: Array<{ question: string; count: number }>;
    performanceCounts: { total: number; successful: number; transferred: number; unresolved: number };
    performance: { successful: number; transferred: number; unresolved: number };
  };
};

/** One parallel read for the home widgets, reused for a few seconds on this instance. */
export async function loadDashboardHome(): Promise<DashboardHome | null> {
  const token = (await cookies()).get(AUTH_COOKIE_NAME)?.value;
  const session = token ? verifyToken(token) : null;
  if (!session?.userId) return null;

  const hit = cache.get(session.userId);
  if (hit && Date.now() - hit.at < CACHE_MS) return hit.data;

  const data = await queryDashboardHome(session.userId);
  cache.set(session.userId, { at: Date.now(), data });
  return data;
}

async function queryDashboardHome(userId: string): Promise<DashboardHome> {
  const now = Date.now();
  const weekAgo = new Date(now - 7 * 24 * 60 * 60 * 1000);
  const trendSince = new Date(now - 14 * 24 * 60 * 60 * 1000);
  const monthAgo = new Date(now - 30 * 24 * 60 * 60 * 1000);
  const owned = { chatbot: { userId } };

  const [account, chatbots, open, needsPerson, total, week, resolved, recent, trend, leads, messages, ratings] = await Promise.all([
    prisma.user.findUnique({ where: { id: userId }, select: { name: true, email: true } }),
    prisma.chatbot.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        name: true,
        isActive: true,
        websiteUrl: true,
        _count: { select: { conversations: true } },
      },
    }),
    prisma.conversation.count({ where: { ...owned, status: { in: ["OPEN", "IN_PROGRESS", "WAITING_FOR_HUMAN"] } } }),
    prisma.conversation.count({ where: { ...owned, ...needsPersonWhere() } }),
    prisma.conversation.count({ where: owned }),
    prisma.conversation.count({ where: { ...owned, createdAt: { gte: weekAgo } } }),
    prisma.conversation.count({ where: { ...owned, status: { in: ["RESOLVED", "CLOSED"] } } }),
    prisma.conversation.findMany({
      where: owned,
      orderBy: { updatedAt: "desc" },
      take: 5,
      select: {
        id: true,
        visitorName: true,
        visitorEmail: true,
        status: true,
        isResolved: true,
        aiEnabled: true,
        assignedAgentId: true,
        createdAt: true,
        updatedAt: true,
        chatbot: { select: { id: true, name: true } },
        messages: { orderBy: { createdAt: "desc" }, take: 1, select: { content: true } },
      },
    }),
    prisma.conversation.findMany({
      where: { ...owned, createdAt: { gte: trendSince } },
      select: { createdAt: true },
    }),
    prisma.lead.findMany({
      where: { userId },
      select: { status: true, value: true },
    }),
    prisma.message.findMany({
      where: { createdAt: { gte: monthAgo }, conversation: { chatbot: { userId } } },
      select: { conversationId: true, sender: true, content: true, createdAt: true },
      orderBy: { createdAt: "asc" },
    }),
    prisma.conversation.findMany({
      where: { ...owned, rating: { not: null }, createdAt: { gte: monthAgo } },
      select: { rating: true },
    }),
  ]);

  const statusBreakdown: Record<string, number> = {
    NEW: 0,
    CONTACTED: 0,
    QUALIFIED: 0,
    NEGOTIATING: 0,
    WON: 0,
    LOST: 0,
  };
  let totalValue = 0;
  for (const lead of leads) {
    if (lead.status in statusBreakdown) statusBreakdown[lead.status] += 1;
    totalValue += lead.value || 0;
  }
  const totalLeads = leads.length;
  const conversionRate = totalLeads > 0 ? ((statusBreakdown.WON / totalLeads) * 100).toFixed(2) : "0";

  const responseTimes: number[] = [];
  const questionCounts = new Map<string, number>();
  for (const message of messages) {
    if (message.sender !== "USER") continue;
    const text = message.content.trim();
    if (text.length > 10) {
      const key = text.toLowerCase();
      questionCounts.set(key, (questionCounts.get(key) || 0) + 1);
    }
    const reply = messages.find(
      (item) =>
        item.conversationId === message.conversationId &&
        item.sender === "BOT" &&
        item.createdAt > message.createdAt
    );
    if (reply) responseTimes.push((reply.createdAt.getTime() - message.createdAt.getTime()) / 1000);
  }
  const conversationIds = [...new Set(messages.map((message) => message.conversationId))];
  const [resolvedConversations, transferredConversations] = conversationIds.length
    ? await Promise.all([
        prisma.conversation.count({
          where: {
            id: { in: conversationIds },
            OR: [{ isResolved: true }, { status: { in: ["RESOLVED", "CLOSED"] } }],
          },
        }),
        prisma.conversation.count({
          where: { id: { in: conversationIds }, status: "IN_PROGRESS", isResolved: false },
        }),
      ])
    : [0, 0];
  const totalConversations = conversationIds.length;
  const unresolved = Math.max(0, totalConversations - resolvedConversations - transferredConversations);
  const share = (count: number) => (totalConversations > 0 ? Math.round((count / totalConversations) * 100) : 0);
  const avgRating = ratings.length
    ? ratings.reduce((sum, row) => sum + (row.rating || 0), 0) / ratings.length
    : 0;
  const name = account?.name || account?.email?.split("@")[0] || "";

  return {
    firstName: name.split(" ")[0] || "",
    chatbots,
    conversations: recent.map((row) => ({
      ...row,
      createdAt: row.createdAt.toISOString(),
      updatedAt: row.updatedAt.toISOString(),
    })),
    homeSummary: { open, total, week, resolved, needsPerson },
    trendStarts: trend.map((row) => row.createdAt.toISOString()),
    leadStats: { totalLeads, totalValue, conversionRate, statusBreakdown },
    analytics: {
      totalMessages: messages.length,
      avgResponseTime: responseTimes.length
        ? responseTimes.reduce((sum, value) => sum + value, 0) / responseTimes.length
        : 0,
      satisfactionRate: (avgRating / 5) * 100,
      topQuestions: [...questionCounts.entries()]
        .sort((a, b) => b[1] - a[1])
        .slice(0, 5)
        .map(([question, count]) => ({
          question: question.length > 100 ? `${question.slice(0, 100)}...` : question,
          count,
        })),
      performanceCounts: {
        total: totalConversations,
        successful: resolvedConversations,
        transferred: transferredConversations,
        unresolved,
      },
      performance: {
        successful: share(resolvedConversations),
        transferred: share(transferredConversations),
        unresolved: share(unresolved),
      },
    },
  };
}
