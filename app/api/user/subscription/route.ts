import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/middleware";
import { routeError } from "@/lib/api-route";
import { prisma } from "@/lib/prisma";
import { getSubscriptionState } from "@/lib/subscription-access";

export async function GET(request: NextRequest) {
  try {
    const user = await requireAuth(request);

    const subscription = await prisma.subscription.findUnique({
      where: { userId: user.userId },
    });

    if (!subscription) {
      return NextResponse.json(getSubscriptionState(null));
    }

    return NextResponse.json({
      ...getSubscriptionState(subscription),
      id: subscription.id,
      createdAt: subscription.createdAt,
      updatedAt: subscription.updatedAt,
    });
  } catch (error) {
    return routeError("Subscription fetch error:", error, "Failed to fetch subscription");
  }
}
