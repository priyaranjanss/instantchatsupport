import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireSuperAdmin } from "@/lib/middleware";
import { routeError } from "@/lib/api-route";
import { ROLES } from "@/lib/roles";
import { isPayingSubscription } from "@/lib/workspace-counting";
import { getExcludedUserIds } from "@/lib/workspace-counting.server";

const DAY_MS = 24 * 60 * 60 * 1000;

/*
 * Platform numbers for the super admin overview. Every count leaves out the
 * workspaces marked as testing and all super admin accounts, so the numbers
 * show real customers only.
 */
export async function GET(request: NextRequest) {
  try {
    await requireSuperAdmin(request);

    const now = Date.now();
    const since30 = new Date(now - 30 * DAY_MS);
    const since7 = new Date(now - 7 * DAY_MS);

    const excludedUserIds = await getExcludedUserIds();
    const excluded = new Set(excludedUserIds);
    const excludedChatbots = excludedUserIds.length
      ? await prisma.chatbot.findMany({ where: { userId: { in: excludedUserIds } }, select: { id: true } })
      : [];
    const excludedChatbotIds = excludedChatbots.map((chatbot) => chatbot.id);
    const realAdmin = { role: ROLES.ADMIN, id: { notIn: excludedUserIds } };

    // groupBy stays out of Promise.all: Prisma's types for groupBy break when
    // it is inferred inside a Promise.all tuple.
    const recentConversationsQuery = prisma.conversation.groupBy({
      by: ["chatbotId"],
      where: { createdAt: { gte: since7 }, chatbotId: { notIn: excludedChatbotIds } },
      _count: { _all: true },
    });

    const [
      realCustomers,
      testingCustomers,
      superAdmins,
      newCustomers30,
      subscriptions,
      chatbots,
      conversationsAll,
      conversationsExcluded,
      conversations30,
      messagesAll,
      messagesExcluded,
      leads,
      revenueAll,
      revenueAllExcluded,
      revenue30,
      revenue30Excluded,
      recentUsers,
      recentPayments,
    ] = await Promise.all([
      prisma.user.count({ where: realAdmin }),
      prisma.user.count({ where: { role: ROLES.ADMIN, excludedFromCounts: true } }),
      prisma.user.count({ where: { role: ROLES.SUPER_ADMIN } }),
      prisma.user.count({ where: { ...realAdmin, createdAt: { gte: since30 } } }),
      prisma.subscription.findMany({
        where: { userId: { notIn: excludedUserIds }, user: { role: ROLES.ADMIN } },
        select: { plan: true, status: true, currentPeriodEnd: true, razorpayPaymentId: true },
      }),
      prisma.chatbot.count({ where: { userId: { notIn: excludedUserIds } } }),
      prisma.conversation.count(),
      excludedChatbotIds.length ? prisma.conversation.count({ where: { chatbotId: { in: excludedChatbotIds } } }) : 0,
      prisma.conversation.count({ where: { createdAt: { gte: since30 }, chatbotId: { notIn: excludedChatbotIds } } }),
      prisma.message.count(),
      excludedChatbotIds.length
        ? prisma.message.count({ where: { conversation: { chatbotId: { in: excludedChatbotIds } } } })
        : 0,
      prisma.lead.count({ where: { userId: { notIn: excludedUserIds } } }),
      // Real money received, from captured Razorpay payments. Payments of testing
      // workspaces are taken off; payments of deleted accounts still count.
      prisma.payment.aggregate({ _sum: { amountPaise: true } }),
      excludedUserIds.length
        ? prisma.payment.aggregate({ _sum: { amountPaise: true }, where: { userId: { in: excludedUserIds } } })
        : null,
      prisma.payment.aggregate({ _sum: { amountPaise: true }, where: { createdAt: { gte: since30 } } }),
      excludedUserIds.length
        ? prisma.payment.aggregate({
            _sum: { amountPaise: true },
            where: { createdAt: { gte: since30 }, userId: { in: excludedUserIds } },
          })
        : null,
      prisma.user.findMany({
        where: realAdmin,
        take: 6,
        orderBy: { createdAt: "desc" },
        select: {
          id: true,
          email: true,
          name: true,
          createdAt: true,
          subscription: { select: { plan: true, status: true } },
        },
      }),
      prisma.payment.findMany({ take: 6, orderBy: { createdAt: "desc" } }),
    ]);

    const recentConversationsByChatbot = await recentConversationsQuery;
    const activeChatbotIds = recentConversationsByChatbot.map((row) => row.chatbotId);
    const activeOwners = activeChatbotIds.length
      ? await prisma.chatbot.findMany({ where: { id: { in: activeChatbotIds } }, select: { userId: true } })
      : [];
    const activeWorkspaces7 = new Set(activeOwners.map((row) => row.userId).filter((id) => !excluded.has(id))).size;

    const payingCustomers = subscriptions.filter((subscription) => isPayingSubscription(subscription, now)).length;
    const trialCustomers = subscriptions.filter(
      (subscription) =>
        subscription.status === "TRIALING" &&
        subscription.plan !== "FREE" &&
        (!subscription.currentPeriodEnd || subscription.currentPeriodEnd.getTime() > now)
    ).length;

    const paise = (value: { _sum: { amountPaise: number | null } } | null) => value?._sum.amountPaise ?? 0;

    const payerIds = Array.from(new Set(recentPayments.map((p) => p.userId).filter(Boolean))) as string[];
    const payers = payerIds.length
      ? await prisma.user.findMany({ where: { id: { in: payerIds } }, select: { id: true, email: true, name: true } })
      : [];
    const payerById = new Map(payers.map((u) => [u.id, u]));

    return NextResponse.json({
      realCustomers,
      testingWorkspaces: testingCustomers + superAdmins,
      superAdmins,
      payingCustomers,
      trialCustomers,
      newCustomers30,
      activeWorkspaces7,
      totalChatbots: chatbots,
      totalConversations: conversationsAll - conversationsExcluded,
      conversations30,
      totalMessages: messagesAll - messagesExcluded,
      totalLeads: leads,
      revenue: (paise(revenueAll) - paise(revenueAllExcluded)) / 100,
      revenueLast30Days: (paise(revenue30) - paise(revenue30Excluded)) / 100,
      currency: "INR",
      recentUsers: recentUsers.map((user) => ({
        id: user.id,
        email: user.email,
        name: user.name || user.email.split("@")[0],
        plan: user.subscription?.plan || "FREE",
        status: user.subscription?.status || null,
        createdAt: user.createdAt,
      })),
      recentTransactions: recentPayments.map((payment) => {
        const payer = payment.userId ? payerById.get(payment.userId) : undefined;
        return {
          id: payment.id,
          userId: payment.userId,
          userEmail: payer?.email ?? "Deleted account",
          userName: payer?.name || payer?.email?.split("@")[0] || "Deleted account",
          plan: payment.plan,
          price: payment.amountPaise / 100,
          currency: payment.currency,
          createdAt: payment.createdAt,
          testing: payment.userId ? excluded.has(payment.userId) : false,
        };
      }),
    });
  } catch (error) {
    return routeError("Error fetching admin stats:", error);
  }
}
