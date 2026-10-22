import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/middleware";
import { jsonError, routeError } from "@/lib/api-route";
import { prisma } from "@/lib/prisma";
import { ensureFreeSubscription, getSubscriptionState } from "@/lib/subscription-access";

export async function POST(request: NextRequest) {
  try {
    const user = await requireAuth(request);

    const { plan } = await request.json();

    if (plan !== "FREE") {
      return jsonError(
        "Paid plans can only be activated through verified Razorpay checkout.",
        403
      );
    }

    const existing = await prisma.subscription.findUnique({ where: { userId: user.userId } });
    const state = getSubscriptionState(existing);

    if (existing && existing.plan !== "FREE" && state.hasAccess) {
      return jsonError(
        "You already have an active paid plan. It stays active until the end of the billing period.",
        409
      );
    }

    // The trial is granted once, at first subscription; choosing Free again never restarts it.
    const subscription = existing ?? (await ensureFreeSubscription(user.userId));

    return NextResponse.json({
      ...getSubscriptionState(subscription),
      id: subscription.id,
      createdAt: subscription.createdAt,
      updatedAt: subscription.updatedAt,
    });
  } catch (error) {
    return routeError("Update subscription error:", error, "Failed to update subscription");
  }
}
