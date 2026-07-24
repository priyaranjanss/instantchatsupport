import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireSuperAdmin } from "@/lib/middleware";
import { ROLES } from "@/lib/roles";

export async function GET(request: NextRequest) {
  try {
    await requireSuperAdmin(request);

    // Get all statistics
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
      // Active Admin subscriptions only — Super Admins never take a plan
      prisma.subscription.findMany({
        where: {
          status: "ACTIVE",
          user: { role: ROLES.ADMIN },
        },
      }),
      // Get recent Admin customers (last 5)
      prisma.user.findMany({
        where: { role: ROLES.ADMIN },
        take: 5,
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          email: true,
          name: true,
          createdAt: true,
          subscription: {
            select: {
              plan: true,
              status: true,
            },
          },
        },
      }),
      // Recent Admin subscription activity (last 5)
      prisma.subscription.findMany({
        take: 5,
        where: {
          status: "ACTIVE",
          user: { role: ROLES.ADMIN },
        },
        orderBy: { createdAt: 'desc' },
        include: {
          user: {
            select: {
              id: true,
              email: true,
              name: true,
            },
          },
        },
      }),
    ]);

    // Calculate revenue (sum of active subscriptions)
    // You can enhance this to calculate actual revenue from Stripe
    const revenue = subscriptions.length * 79; // Mock calculation

    // Format recent users
    const formattedRecentUsers = recentUsers.map(user => ({
      id: user.id,
      email: user.email,
      name: user.name || user.email.split('@')[0],
      plan: user.subscription?.plan || 'FREE',
      createdAt: user.createdAt,
    }));

    // Format recent transactions
    const formattedRecentTransactions = recentTransactions.map(sub => {
      // Get plan price (mock - you can get from subscription plans config)
      const planPrices: Record<string, number> = {
        FREE: 0,
        STARTER: 29,
        PROFESSIONAL: 79,
        ENTERPRISE: 199,
      };
      const price = planPrices[sub.plan] || 0;

      return {
        id: sub.id,
        userId: sub.userId,
        userEmail: sub.user.email,
        userName: sub.user.name || sub.user.email.split('@')[0],
        plan: sub.plan,
        price: price,
        status: sub.status,
        createdAt: sub.createdAt,
      };
    });

    return NextResponse.json({
      totalAccounts,
      totalAdmins,
      superAdmins,
      totalChatbots,
      totalConversations,
      revenue,
      activeSubscriptions: subscriptions.length,
      recentUsers: formattedRecentUsers,
      recentTransactions: formattedRecentTransactions,
    });
  } catch (error: any) {
    console.error("Error fetching admin stats:", error);
    if (error.message === "Unauthorized" || error.message === "Forbidden") {
      return NextResponse.json(
        { error: error.message },
        { status: error.message === "Unauthorized" ? 401 : 403 }
      );
    }
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}












