import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireSuperAdmin } from "@/lib/middleware";
import { jsonError, routeError } from "@/lib/api-route";
import { getSubscriptionState } from "@/lib/subscription-access";
import { canChangeCounting, countsAsReal, isPayingSubscription } from "@/lib/workspace-counting";

const DAY_MS = 24 * 60 * 60 * 1000;

/*
 * Everything a super admin needs to understand one workspace: the account,
 * plan and payments, chatbots, usage, sign-ins and support history.
 * Secrets (password hash, reset and verification tokens, WooCommerce keys)
 * are never selected. Visitor names and emails stay out too.
 */
export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id: userId } = await params;
    await requireSuperAdmin(request);

    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        emailVerified: true,
        pendingEmail: true,
        createdAt: true,
        updatedAt: true,
        isSuspended: true,
        suspendedAt: true,
        suspensionReason: true,
        lockedUntil: true,
        deletionScheduledAt: true,
        trialUsedAt: true,
        excludedFromCounts: true,
        excludedFromCountsAt: true,
        organization: { select: { name: true } },
        subscription: {
          select: {
            plan: true,
            status: true,
            currentPeriodStart: true,
            currentPeriodEnd: true,
            razorpayPaymentId: true,
            billingCountry: true,
            billingState: true,
            gstin: true,
            tradeName: true,
            createdAt: true,
            updatedAt: true,
          },
        },
        chatbots: {
          orderBy: { createdAt: "asc" },
          select: {
            id: true,
            name: true,
            websiteUrl: true,
            domains: true,
            isActive: true,
            aiEnabled: true,
            aiModel: true,
            mode: true,
            responseStyle: true,
            woocommerceEnabled: true,
            syncNewPages: true,
            actionsPilot: true,
            createdAt: true,
            _count: { select: { conversations: true, knowledgeBase: true, leads: true, workflows: true } },
          },
        },
        _count: { select: { leads: true, tickets: true, workflows: true } },
      },
    });

    if (!user) {
      return jsonError("User not found", 404);
    }

    const now = Date.now();
    const since30 = new Date(now - 30 * DAY_MS);
    const chatbotIds = user.chatbots.map((chatbot) => chatbot.id);
    const inChatbots = { chatbotId: { in: chatbotIds } };

    // groupBy calls stay out of Promise.all: Prisma's types for groupBy break
    // when it is inferred inside a Promise.all tuple.
    const conversationsByStatusQuery = prisma.conversation.groupBy({ by: ["status"], where: inChatbots, _count: { _all: true } });
    const lastChatByChatbotQuery = prisma.conversation.groupBy({ by: ["chatbotId"], where: inChatbots, _max: { updatedAt: true } });
    const messagesBySenderQuery = prisma.message.groupBy({ by: ["sender"], where: { conversation: inChatbots }, _count: { _all: true } });
    const leadsByStatusQuery = prisma.lead.groupBy({ by: ["status"], where: { userId }, _count: { _all: true } });

    const [
      conversations30,
      messagesTotal,
      messages30,
      ratings,
      knowledgeActive,
      unansweredOpen,
      recentConversations,
      recentLeads,
      tickets,
      payments,
      refunds,
      invoices,
      lastLogin,
      logins30,
      failedLogins30,
      usageAlerts,
    ] = await Promise.all([
      prisma.conversation.count({ where: { ...inChatbots, createdAt: { gte: since30 } } }),
      prisma.message.count({ where: { conversation: inChatbots } }),
      prisma.message.count({ where: { conversation: inChatbots, createdAt: { gte: since30 } } }),
      prisma.conversation.aggregate({
        where: { ...inChatbots, rating: { not: null } },
        _avg: { rating: true },
        _count: { rating: true },
      }),
      prisma.knowledgeBase.count({ where: { ...inChatbots, isActive: true } }),
      prisma.unansweredQuestion.count({ where: { ...inChatbots, status: "OPEN" } }),
      prisma.conversation.findMany({
        where: inChatbots,
        orderBy: { updatedAt: "desc" },
        take: 10,
        select: {
          id: true,
          status: true,
          rating: true,
          handoffReason: true,
          createdAt: true,
          updatedAt: true,
          chatbot: { select: { name: true } },
          _count: { select: { messages: true } },
        },
      }),
      prisma.lead.findMany({
        where: { userId },
        orderBy: { createdAt: "desc" },
        take: 5,
        select: { id: true, status: true, source: true, createdAt: true, chatbot: { select: { name: true } } },
      }),
      prisma.ticket.findMany({
        where: { userId },
        orderBy: { createdAt: "desc" },
        take: 10,
        select: { id: true, title: true, status: true, priority: true, category: true, createdAt: true, lastMessageAt: true },
      }),
      prisma.payment.findMany({
        where: { userId },
        orderBy: { createdAt: "desc" },
        take: 20,
        select: {
          id: true,
          plan: true,
          amountPaise: true,
          currency: true,
          razorpayPaymentId: true,
          periodStart: true,
          periodEnd: true,
          createdAt: true,
        },
      }),
      prisma.refund.findMany({
        where: { userId },
        orderBy: { createdAt: "desc" },
        take: 10,
        select: { id: true, amountPaise: true, status: true, creditNoteNumber: true, createdAt: true },
      }),
      prisma.invoice.count({ where: { userId } }),
      prisma.loginAttempt.findFirst({
        where: { userId, success: true },
        orderBy: { createdAt: "desc" },
        select: { createdAt: true },
      }),
      prisma.loginAttempt.count({ where: { userId, success: true, createdAt: { gte: since30 } } }),
      prisma.loginAttempt.count({ where: { email: user.email, success: false, createdAt: { gte: since30 } } }),
      prisma.usageAlert.findMany({
        where: { userId },
        orderBy: { createdAt: "desc" },
        take: 5,
        select: { meter: true, threshold: true, period: true, createdAt: true },
      }),
    ]);

    const conversationsByStatus = await conversationsByStatusQuery;
    const lastChatByChatbot = await lastChatByChatbotQuery;
    const messagesBySender = await messagesBySenderQuery;
    const leadsByStatus = await leadsByStatusQuery;

    const lastChatAt = new Map(lastChatByChatbot.map((row) => [row.chatbotId, row._max.updatedAt ?? null]));
    const lastChatOverall = lastChatByChatbot.reduce<Date | null>((latest, row) => {
      const at = row._max.updatedAt;
      return at && (!latest || at > latest) ? at : latest;
    }, null);
    const paidPaise = payments.reduce((sum, payment) => sum + payment.amountPaise, 0);
    const refundedPaise = refunds
      .filter((refund) => refund.status === "PROCESSED")
      .reduce((sum, refund) => sum + refund.amountPaise, 0);

    const { subscription, chatbots, _count, ...account } = user;

    return NextResponse.json({
      account: {
        ...account,
        organizationName: user.organization?.name ?? null,
        countsAsReal: countsAsReal(user),
        canChangeCounting: canChangeCounting(user),
        lockedNow: !!user.lockedUntil && user.lockedUntil.getTime() > now,
      },
      subscription: subscription
        ? {
            ...subscription,
            ...getSubscriptionState(subscription),
            isPaying: isPayingSubscription(subscription, now),
          }
        : { ...getSubscriptionState(null), isPaying: false },
      billing: {
        totalPaid: paidPaise / 100,
        totalRefunded: refundedPaise / 100,
        invoices,
        payments: payments.map((payment) => ({ ...payment, amount: payment.amountPaise / 100 })),
        refunds: refunds.map((refund) => ({ ...refund, amount: refund.amountPaise / 100 })),
      },
      usage: {
        chatbots: chatbots.length,
        activeChatbots: chatbots.filter((chatbot) => chatbot.isActive).length,
        conversations: chatbots.reduce((sum, chatbot) => sum + chatbot._count.conversations, 0),
        conversations30,
        conversationsByStatus: conversationsByStatus.map((row) => ({ status: row.status, count: row._count._all })),
        messages: messagesTotal,
        messages30,
        messagesBySender: messagesBySender.map((row) => ({ sender: row.sender, count: row._count._all })),
        averageRating: ratings?._avg.rating ?? null,
        ratedConversations: ratings?._count.rating ?? 0,
        knowledgeSources: knowledgeActive,
        unansweredQuestions: unansweredOpen,
        leads: _count.leads,
        leadsByStatus: leadsByStatus.map((row) => ({ status: row.status, count: row._count._all })),
        workflows: _count.workflows,
        supportTickets: _count.tickets,
        lastChatAt: lastChatOverall,
      },
      activity: {
        lastLoginAt: lastLogin?.createdAt ?? null,
        logins30,
        failedLogins30,
        usageAlerts,
      },
      chatbots: chatbots.map((chatbot) => ({
        ...chatbot,
        lastChatAt: lastChatAt.get(chatbot.id) ?? null,
      })),
      recentConversations: recentConversations.map((conversation) => ({
        id: conversation.id,
        chatbotName: conversation.chatbot.name,
        status: conversation.status,
        rating: conversation.rating,
        handedOff: !!conversation.handoffReason,
        messages: conversation._count.messages,
        createdAt: conversation.createdAt,
        updatedAt: conversation.updatedAt,
      })),
      recentLeads: recentLeads.map((lead) => ({
        id: lead.id,
        status: lead.status,
        source: lead.source,
        chatbotName: lead.chatbot.name,
        createdAt: lead.createdAt,
      })),
      tickets,
    });
  } catch (error) {
    return routeError("Error fetching user details:", error);
  }
}
