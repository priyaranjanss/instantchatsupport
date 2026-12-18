import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireSuperAdmin } from "@/lib/middleware";
import { routeError } from "@/lib/api-route";
import { ROLES } from "@/lib/roles";

// Active Admin subscriptions only — Super Admins never take a plan.
const ACTIVE_ADMIN_SUBSCRIPTION = {
  status: "ACTIVE",
  user: { role: ROLES.ADMIN },
} as const;

const DAY_MS = 24 * 60 * 60 * 1000;

export async function GET(request: NextRequest) {
  try {
    await requireSuperAdmin(request);

    const since30 = new Date(Date.now() - 30 * DAY_MS);

    const [
      totalAccounts,
      totalChatbots,
      totalConversations,
      totalMessages,
      totalAdmins,
      superAdmins,
      activeSubscriptions,
      revenueAllTime,
      revenue30,
      newCustomers30,
      recentUsers,
      recentPayments,
    ] = await Promise.all([
      prisma.user.count(),
      prisma.chatbot.count(),
      prisma.conversation.count(),
      prisma.message.count(),
      prisma.user.count({ where: { role: ROLES.ADMIN } }),
      prisma.user.count({ where: { role: ROLES.SUPER_ADMIN } }),
      prisma.subscription.count({ where: ACTIVE_ADMIN_SUBSCRIPTION }),
      // Real money received, from captured Razorpay payments.
      prisma.payment.aggregate({ _sum: { amountPaise: true } }),
      prisma.payment.aggregate({ _sum: { amountPaise: true }, where: { createdAt: { gte: since30 } } }),
      prisma.user.count({ where: { role: ROLES.ADMIN, createdAt: { gte: since30 } } }),
      prisma.user.findMany({
        where: { role: ROLES.ADMIN },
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

    const payerIds = Array.from(new Set(recentPayments.map((p) => p.userId).filter(Boolean))) as string[];
    const payers = payerIds.length
      ? await prisma.user.findMany({ where: { id: { in: payerIds } }, select: { id: true, email: true, name: true } })
      : [];
    const payerById = new Map(payers.map((u) => [u.id, u]));

    return NextResponse.json({
      totalAccounts,
      totalAdmins,
      superAdmins,
      totalChatbots,
      totalConversations,
      totalMessages,
      activeSubscriptions,
      newCustomers30,
      revenue: (revenueAllTime._sum.amountPaise ?? 0) / 100,
      revenueLast30Days: (revenue30._sum.amountPaise ?? 0) / 100,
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
        };
      }),
    });
  } catch (error) {
    return routeError("Error fetching admin stats:", error);
  }
}
