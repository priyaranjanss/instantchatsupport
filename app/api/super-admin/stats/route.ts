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

// Mock pricing until revenue is pulled from Stripe.
const PLAN_PRICES: Record<string, number> = {
  FREE: 0,
  STARTER: 29,
  PROFESSIONAL: 79,
  ENTERPRISE: 199,
};

export async function GET(request: NextRequest) {
  try {
    await requireSuperAdmin(request);

    const [
      totalAccounts,
      totalChatbots,
      totalConversations,
      totalAdmins,
      superAdmins,
      subscriptions,
      recentUsers,
      recentTransactions,
    ] = await Promise.all([
      prisma.user.count(),
      prisma.chatbot.count(),
      prisma.conversation.count(),
      prisma.user.count({ where: { role: ROLES.ADMIN } }),
      prisma.user.count({ where: { role: ROLES.SUPER_ADMIN } }),
      prisma.subscription.findMany({ where: ACTIVE_ADMIN_SUBSCRIPTION }),
      // Recent Admin customers (last 5)
      prisma.user.findMany({
        where: { role: ROLES.ADMIN },
        take: 5,
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          email: true,
          name: true,
          createdAt: true,
          subscription: { select: { plan: true, status: true } },
        },
      }),
      // Recent Admin subscription activity (last 5)
      prisma.subscription.findMany({
        take: 5,
        where: ACTIVE_ADMIN_SUBSCRIPTION,
        orderBy: { createdAt: 'desc' },
        include: {
          user: { select: { id: true, email: true, name: true } },
        },
      }),
    ]);

    return NextResponse.json({
      totalAccounts,
      totalAdmins,
      superAdmins,
      totalChatbots,
      totalConversations,
      revenue: subscriptions.length * 79, // Mock calculation

      activeSubscriptions: subscriptions.length,
      recentUsers: recentUsers.map(user => ({
        id: user.id,
        email: user.email,
        name: user.name || user.email.split('@')[0],
        plan: user.subscription?.plan || 'FREE',
        createdAt: user.createdAt,
      })),
      recentTransactions: recentTransactions.map(sub => ({
        id: sub.id,
        userId: sub.userId,
        userEmail: sub.user.email,
        userName: sub.user.name || sub.user.email.split('@')[0],
        plan: sub.plan,
        price: PLAN_PRICES[sub.plan] || 0,
        status: sub.status,
        createdAt: sub.createdAt,
      })),
    });
  } catch (error) {
    return routeError("Error fetching admin stats:", error);
  }
}
