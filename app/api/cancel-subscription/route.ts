import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/middleware";
import { prisma } from "@/lib/prisma";
import { jsonError, routeError } from "@/lib/api-route";
import { getSubscriptionState } from "@/lib/subscription-access";

export async function POST(request: NextRequest) {
  try {
    const user = await requireAuth(request);

    const subscription = await prisma.subscription.findUnique({
      where: { userId: user.userId },
    });

    if (!subscription) {
      return jsonError("No active subscription found", 404);
    }

    if (subscription.plan === "FREE") {
      return jsonError("Free plan cannot be canceled", 400);
    }

    if (subscription.status === "CANCELED") {
      return NextResponse.json({
        success: true,
        alreadyCanceled: true,
        subscription: getSubscriptionState(subscription),
      });
    }

    const updatedSubscription = await prisma.subscription.update({
      where: { id: subscription.id },
      data: { status: "CANCELED" },
    });

    return NextResponse.json({
      success: true,
      accessUntil: updatedSubscription.currentPeriodEnd,
      subscription: getSubscriptionState(updatedSubscription),
    });
  } catch (error: any) {
    console.error("Cancel subscription error:", error);
    return routeError("Failed to cancel subscription:", error, "Failed to cancel subscription");
  }
}
