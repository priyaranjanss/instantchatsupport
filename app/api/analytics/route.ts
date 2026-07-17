import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/middleware";
import { prisma } from "@/lib/prisma";

export async function GET(request: NextRequest) {
  try {
    const user = requireAuth(request);
    const { searchParams } = new URL(request.url);
    const days = parseInt(searchParams.get("days") || "30");

    // Tarih aralığını hesapla
    const endDate = new Date();
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);

    // Kullanıcının chatbot'larını bul
    const chatbots = await prisma.chatbot.findMany({
      where: { userId: user.userId },
      select: { id: true },
    });

    const chatbotIds = chatbots.map((cb) => cb.id);

    if (chatbotIds.length === 0) {
      return NextResponse.json({
        totalMessages: 0,
        avgResponseTime: 0,
        satisfactionRate: 0,
        activeChats: 0,
        peakHours: [],
        topQuestions: [],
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

    // Tüm mesajları çek
    const messages = await prisma.message.findMany({
      where: {
        conversation: {
          chatbotId: { in: chatbotIds },
          createdAt: { gte: startDate, lte: endDate },
        },
      },
      include: {
        conversation: {
          select: {
            id: true,
            chatbotId: true,
            status: true,
            isResolved: true,
            rating: true,
          },
        },
      },
      orderBy: { createdAt: "asc" },
    });

    // Önceki dönem için tarih aralığı
    const previousEndDate = new Date(startDate);
    const previousStartDate = new Date(startDate);
    previousStartDate.setDate(previousStartDate.getDate() - days);

    const previousMessages = await prisma.message.findMany({
      where: {
        conversation: {
          chatbotId: { in: chatbotIds },
          createdAt: { gte: previousStartDate, lt: startDate },
        },
      },
      include: {
        conversation: {
          select: {
            id: true,
          },
        },
      },
    });

    // Total Messages
    const totalMessages = messages.length;
    const previousTotalMessages = previousMessages.length;

    // Active Chats (açık ve çözülmemiş konuşmalar)
    const activeChats = await prisma.conversation.count({
      where: {
        chatbotId: { in: chatbotIds },
        isResolved: false,
        status: { in: ["OPEN", "IN_PROGRESS"] },
      },
    });

    // Avg Response Time hesapla (BOT mesajlarının USER mesajlarından sonra ne kadar sürede geldiği)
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

    // Önceki dönem için response time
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

    // Satisfaction Rate (rating'leri kullanarak)
    const conversationsWithRating = await prisma.conversation.findMany({
      where: {
        chatbotId: { in: chatbotIds },
        rating: { not: null },
        createdAt: { gte: startDate, lte: endDate },
      },
      select: { rating: true },
    });

    const previousConversationsWithRating =
      await prisma.conversation.findMany({
        where: {
          chatbotId: { in: chatbotIds },
          rating: { not: null },
          createdAt: { gte: previousStartDate, lt: startDate },
        },
        select: { rating: true },
      });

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

    // Peak Hours (saatlik mesaj dağılımı)
    const hourlyStats: { [key: number]: number } = {};
    messages.forEach((msg) => {
      const hour = msg.createdAt.getHours();
      hourlyStats[hour] = (hourlyStats[hour] || 0) + 1;
    });

    const peakHours = Array.from({ length: 24 }, (_, i) => ({
      hour: i,
      count: hourlyStats[i] || 0,
    }));

    // Top Questions (en çok tekrar eden USER mesajları)
    const questionCounts: { [key: string]: number } = {};
    messages
      .filter((m) => m.sender === "USER")
      .forEach((msg) => {
        const normalizedContent = msg.content.trim().toLowerCase();
        if (normalizedContent.length > 10) {
          // Sadece anlamlı mesajları say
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

    // Chatbot Performance
    const totalConversations = await prisma.conversation.count({
      where: {
        chatbotId: { in: chatbotIds },
        createdAt: { gte: startDate, lte: endDate },
      },
    });

    const resolvedConversations = await prisma.conversation.count({
      where: {
        chatbotId: { in: chatbotIds },
        isResolved: true,
        createdAt: { gte: startDate, lte: endDate },
      },
    });

    const transferredConversations = await prisma.conversation.count({
      where: {
        chatbotId: { in: chatbotIds },
        status: "IN_PROGRESS",
        createdAt: { gte: startDate, lte: endDate },
      },
    });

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

    return NextResponse.json({
      totalMessages,
      avgResponseTime, // saniye cinsinden
      satisfactionRate,
      activeChats,
      peakHours,
      topQuestions,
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
    });
  } catch (error: any) {
    console.error("Analytics error:", error);
    return NextResponse.json(
      { error: error.message || "Analytics verileri alınamadı" },
      { status: 500 }
    );
  }
}






















