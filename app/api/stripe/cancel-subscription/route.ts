import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/middleware";
import { prisma } from "@/lib/prisma";
import { getStripe } from "@/lib/stripe-client";
import { demoWriteForbiddenResponse, isDemoEmail } from "@/lib/demo-credentials";
import { jsonError, routeError } from "@/lib/api-route";

export async function POST(request: NextRequest) {
  try {
    const stripe = getStripe();
    const user = await requireAuth(request);

    if (isDemoEmail(user.email)) {
      return NextResponse.json(demoWriteForbiddenResponse(), { status: 403 });
    }

    const subscription = await prisma.subscription.findUnique({
      where: { userId: user.userId },
    });

    if (!subscription || !subscription.stripeSubscriptionId) {
      return jsonError("No active subscription found", 404);
    }

    await stripe.subscriptions.update(subscription.stripeSubscriptionId, {
      cancel_at_period_end: true,
    });

    await prisma.subscription.update({
      where: { userId: user.userId },
      data: { status: "CANCELED" },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    return routeError("Cancel subscription error:", error, "Failed to cancel subscription");
  }
}
