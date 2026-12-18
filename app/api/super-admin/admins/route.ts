import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireSuperAdmin } from "@/lib/middleware";
import { routeError } from "@/lib/api-route";
import { ensureLegacyRolesMigrated } from "@/lib/legacy-user-roles";
import { ROLES } from "@/lib/roles";
import { getSubscriptionState } from "@/lib/subscription-access";
import { canChangeCounting, countsAsReal, isPayingSubscription } from "@/lib/workspace-counting";
import { getExcludedUserIds } from "@/lib/workspace-counting.server";

export async function GET(request: NextRequest) {
  try {
    await requireSuperAdmin(request);
    await ensureLegacyRolesMigrated();
    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams.get("page") || "1");
    const limit = Math.min(parseInt(searchParams.get("limit") || "20"), 100);
    const skip = (page - 1) * limit;
    const search = searchParams.get("search") || "";
    const roleParam = (searchParams.get("role") || "ADMIN").toUpperCase();
    // REAL = counted in platform numbers, TESTING = left out. Anything else lists both.
    const countingParam = (searchParams.get("counting") || "ALL").toUpperCase();

    const where: Record<string, unknown> = {};
    // "ALL" intentionally leaves the role filter off; anything else means ADMIN.
    if (roleParam === "SUPER_ADMIN") {
      where.role = ROLES.SUPER_ADMIN;
    } else if (roleParam !== "ALL") {
      where.role = ROLES.ADMIN;
    }

    if (search) {
      where.OR = [
        { email: { contains: search, mode: "insensitive" } },
        { name: { contains: search, mode: "insensitive" } },
      ];
    }

    if (countingParam === "REAL" || countingParam === "TESTING") {
      const excludedUserIds = await getExcludedUserIds();
      where.id = countingParam === "REAL" ? { notIn: excludedUserIds } : { in: excludedUserIds };
    }

    const [total, users] = await Promise.all([
      prisma.user.count({ where }),
      prisma.user.findMany({
        where,
        select: {
          id: true,
          email: true,
          name: true,
          role: true,
          isSuspended: true,
          suspendedAt: true,
          emailVerified: true,
          excludedFromCounts: true,
          excludedFromCountsAt: true,
          createdAt: true,
          subscription: {
            select: {
              id: true,
              plan: true,
              status: true,
              currentPeriodStart: true,
              currentPeriodEnd: true,
              razorpayPaymentId: true,
              createdAt: true,
            },
          },
          _count: { select: { chatbots: true, leads: true, tickets: true } },
        },
        orderBy: { createdAt: "desc" },
        skip,
        take: limit,
      }),
    ]);

    // Last sign-in and last chat for each listed workspace.
    const userIds = users.map((user) => user.id);
    const chatbots = await prisma.chatbot.findMany({
      where: { userId: { in: userIds } },
      select: { id: true, userId: true },
    });
    const chatbotOwner = new Map(chatbots.map((chatbot) => [chatbot.id, chatbot.userId]));
    // groupBy calls stay out of Promise.all: Prisma's types for groupBy break
    // when it is inferred inside a Promise.all tuple.
    const loginsQuery = prisma.loginAttempt.groupBy({
      by: ["userId"],
      where: { userId: { in: userIds }, success: true },
      _max: { createdAt: true },
    });
    const chatsQuery = prisma.conversation.groupBy({
      by: ["chatbotId"],
      where: { chatbotId: { in: chatbots.map((chatbot) => chatbot.id) } },
      _max: { updatedAt: true },
      _count: { _all: true },
    });
    const logins = await loginsQuery;
    const chats = await chatsQuery;
    const lastLoginBy = new Map<string, Date | null>();
    for (const row of logins) {
      if (row.userId) lastLoginBy.set(row.userId, row._max.createdAt ?? null);
    }
    const lastChatBy = new Map<string, Date>();
    const conversationsBy = new Map<string, number>();
    for (const row of chats) {
      const owner = chatbotOwner.get(row.chatbotId);
      if (!owner) continue;
      conversationsBy.set(owner, (conversationsBy.get(owner) ?? 0) + row._count._all);
      const at = row._max.updatedAt;
      const prev = lastChatBy.get(owner);
      if (at && (!prev || at > prev)) lastChatBy.set(owner, at);
    }

    const usersWithSubscriptionState = users.map(({ subscription, _count, ...user }) => ({
      ...user,
      _count: { ..._count, conversations: conversationsBy.get(user.id) ?? 0 },
      countsAsReal: countsAsReal(user),
      canChangeCounting: canChangeCounting(user),
      isPaying: isPayingSubscription(subscription),
      lastLoginAt: lastLoginBy.get(user.id) ?? null,
      lastChatAt: lastChatBy.get(user.id) ?? null,
      subscription: subscription
        ? {
            ...getSubscriptionState(subscription),
            id: subscription.id,
            createdAt: subscription.createdAt,
          }
        : getSubscriptionState(null),
    }));

    return NextResponse.json({
      users: usersWithSubscriptionState,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
        hasNextPage: page * limit < total,
        hasPreviousPage: page > 1,
      },
    });
  } catch (error) {
    return routeError("Error fetching users:", error);
  }
}
