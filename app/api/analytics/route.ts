import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/middleware";
import { prisma } from "@/lib/prisma";
import { jsonError, routeError } from "@/lib/api-route";

const DEFAULT_TIME_ZONE = "Asia/Kolkata";

/** The IANA zone sent by the browser, or India time when it is missing or not a real zone. */
function validTimeZone(value: string | null): string {
  if (!value) return DEFAULT_TIME_ZONE;
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: value });
    return value;
  } catch {
    return DEFAULT_TIME_ZONE;
  }
}

const analyticsCache = new Map<string, { at: number; body: unknown }>();
const ANALYTICS_CACHE_MS = 15_000;

function hourInZone(date: Date, timeZone: string): number {
  const hour = new Intl.DateTimeFormat("en-US", { timeZone, hour: "numeric", hourCycle: "h23" })
    .formatToParts(date)
    .find((part) => part.type === "hour")?.value;
  return Number(hour) % 24;
}

export async function GET(request: NextRequest) {
  try {
    const user = await requireAuth(request);
    const { searchParams } = new URL(request.url);
    const parsedDays = parseInt(searchParams.get("days") || "30", 10);
    const days = Number.isFinite(parsedDays) ? Math.min(365, Math.max(1, parsedDays)) : 30;
    const timeZone = validTimeZone(searchParams.get("tz"));

    // Calculate date range
    const endDate = new Date();
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);

    // Find user's chatbots
    const chatbots = await prisma.chatbot.findMany({
      where: { userId: user.userId },
      select: { id: true },
    });

    let chatbotIds = chatbots.map((cb) => cb.id);
    const requestedChatbotId = searchParams.get("chatbotId");
    if (requestedChatbotId) {
      if (!chatbotIds.includes(requestedChatbotId)) {
        return jsonError("Chatbot not found", 404);
      }
      chatbotIds = [requestedChatbotId];
    }

    const cacheKey = `${user.userId}|${days}|${timeZone}|${[...chatbotIds].sort().join(",")}`;
    const cached = analyticsCache.get(cacheKey);
    if (cached && Date.now() - cached.at < ANALYTICS_CACHE_MS) {
      return NextResponse.json(cached.body);
    }

    if (chatbotIds.length === 0) {
      return NextResponse.json({
        totalMessages: 0,
        avgResponseTime: 0,
        satisfactionRate: 0,
        activeChats: 0,
        peakHours: [],
        topQuestions: [],
        performanceCounts: { total: 0, successful: 0, transferred: 0, unresolved: 0 },
        performance: {
          successful: 0,
          transferred: 0,
          unresolved: 0,
        },
        previousPeriod: {
          totalMessages: 0,
          avgResponseTime: 0,
          satisfactionRate: 0,
        },
      });
    }

    // Date range for previous period
    const previousStartDate = new Date(startDate);
    previousStartDate.setDate(previousStartDate.getDate() - days);

    const messageFields = { conversationId: true, sender: true, content: true, createdAt: true } as const;
    const currentWhere = {
      createdAt: { gte: startDate, lte: endDate },
      conversation: { chatbotId: { in: chatbotIds } },
    };
    const previousWhere = {
      createdAt: { gte: previousStartDate, lt: startDate },
      conversation: { chatbotId: { in: chatbotIds } },
    };

    // Counts and the rows used for charts run together. Rows do not join the conversation document.
    const [messages, previousMessages, activeChats, conversationsWithRating, previousConversationsWithRating] = await Promise.all([
      prisma.message.findMany({ where: currentWhere, select: messageFields, orderBy: { createdAt: "asc" } }),
      prisma.message.findMany({ where: previousWhere, select: messageFields }),
      prisma.conversation.count({
        where: {
          chatbotId: { in: chatbotIds },
          isResolved: false,
          status: { in: ["OPEN", "IN_PROGRESS", "WAITING_FOR_HUMAN"] },
        },
      }),
      prisma.conversation.findMany({
        where: {
          chatbotId: { in: chatbotIds },
          rating: { not: null },
          createdAt: { gte: startDate, lte: endDate },
        },
        select: { rating: true },
      }),
      prisma.conversation.findMany({
        where: {
          chatbotId: { in: chatbotIds },
          rating: { not: null },
          createdAt: { gte: previousStartDate, lt: startDate },
        },
        select: { rating: true },
      }),
    ]);

    // Total Messages
    const totalMessages = messages.length;
    const previousTotalMessages = previousMessages.length;

    // Calculate Avg Response Time (how long after USER messages BOT responds)
    const userMessages = messages.filter((m) => m.sender === "USER");
    const responseTimes: number[] = [];

    for (const userMsg of userMessages) {
      const botResponse = messages.find(
        (m) =>
          m.conversationId === userMsg.conversationId &&
          m.sender === "BOT" &&
          m.createdAt > userMsg.createdAt
      );

      if (botResponse) {
        const responseTime =
          (botResponse.createdAt.getTime() - userMsg.createdAt.getTime()) / 1000; // saniye
        responseTimes.push(responseTime);
      }
    }

    const avgResponseTime =
      responseTimes.length > 0
        ? responseTimes.reduce((a, b) => a + b, 0) / responseTimes.length
        : 0;

    // Response time for previous period
    const previousUserMessages = previousMessages.filter(
      (m) => m.sender === "USER"
    );
    const previousResponseTimes: number[] = [];

    for (const userMsg of previousUserMessages) {
      const botResponse = previousMessages.find(
        (m) =>
          m.conversationId === userMsg.conversationId &&
          m.sender === "BOT" &&
          m.createdAt > userMsg.createdAt
      );

      if (botResponse) {
        const responseTime =
          (botResponse.createdAt.getTime() - userMsg.createdAt.getTime()) / 1000;
        previousResponseTimes.push(responseTime);
      }
    }

    const previousAvgResponseTime =
      previousResponseTimes.length > 0
        ? previousResponseTimes.reduce((a, b) => a + b, 0) /
          previousResponseTimes.length
        : 0;

    const avgRating =
      conversationsWithRating.length > 0
        ? conversationsWithRating.reduce((sum, c) => sum + (c.rating || 0), 0) /
          conversationsWithRating.length
        : 0;

    const satisfactionRate = (avgRating / 5) * 100;

    const previousAvgRating =
      previousConversationsWithRating.length > 0
        ? previousConversationsWithRating.reduce(
            (sum, c) => sum + (c.rating || 0),
            0
          ) / previousConversationsWithRating.length
        : 0;

    const previousSatisfactionRate = (previousAvgRating / 5) * 100;

    // Peak Hours (hourly message distribution) in the viewer's time zone, not the server's (UTC).
    const hourlyStats: { [key: number]: number } = {};
    messages.forEach((msg) => {
      const hour = hourInZone(msg.createdAt, timeZone);
      hourlyStats[hour] = (hourlyStats[hour] || 0) + 1;
    });

    const peakHours = Array.from({ length: 24 }, (_, i) => ({
      hour: i,
      count: hourlyStats[i] || 0,
    }));

    // Top Questions (most repeated USER messages)
    const questionCounts: { [key: string]: number } = {};
    messages
      .filter((m) => m.sender === "USER")
      .forEach((msg) => {
        const normalizedContent = msg.content.trim().toLowerCase();
        if (normalizedContent.length > 10) {
          // Count only meaningful messages
          questionCounts[normalizedContent] =
            (questionCounts[normalizedContent] || 0) + 1;
        }
      });

    const topQuestions = Object.entries(questionCounts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([question, count]) => ({
        question: question.length > 100 ? question.substring(0, 100) + "..." : question,
        count,
      }));

    // Conversations that had a message in this window. A longer window is then
    // a superset of a shorter one, including replies in threads opened earlier.
    // Resolved still follows inbox status, not only the isResolved flag.
    const conversationIds = [...new Set(messages.map((message) => message.conversationId))];
    const totalConversations = conversationIds.length;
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

    const successfulPercent =
      totalConversations > 0
        ? (resolvedConversations / totalConversations) * 100
        : 0;
    const transferredPercent =
      totalConversations > 0
        ? (transferredConversations / totalConversations) * 100
        : 0;
    const unresolvedPercent =
      totalConversations > 0
        ? ((totalConversations - resolvedConversations - transferredConversations) /
            totalConversations) *
          100
        : 0;

    const body = {
      totalMessages,
      avgResponseTime, // in seconds
      satisfactionRate,
      activeChats,
      peakHours,
      topQuestions,
      // Exact counts, so the page can show real numbers next to the shares.
      performanceCounts: {
        total: totalConversations,
        successful: resolvedConversations,
        transferred: transferredConversations,
        unresolved: Math.max(0, totalConversations - resolvedConversations - transferredConversations),
      },
      performance: {
        successful: Math.round(successfulPercent),
        transferred: Math.round(transferredPercent),
        unresolved: Math.round(unresolvedPercent),
      },
      previousPeriod: {
        totalMessages: previousTotalMessages,
        avgResponseTime: previousAvgResponseTime,
        satisfactionRate: previousSatisfactionRate,
      },
    };
    analyticsCache.set(cacheKey, { at: Date.now(), body });
    return NextResponse.json(body);
  } catch (error) {
    return routeError("Analytics error:", error, "Failed to fetch analytics data");
  }
}
