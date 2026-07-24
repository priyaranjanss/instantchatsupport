import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/middleware";
import { prisma } from "@/lib/prisma";
import { getStripe } from "@/lib/stripe-client";
import { demoWriteForbiddenResponse, isDemoEmail } from "@/lib/demo-credentials";

export async function POST(request: NextRequest) {
  try {
    const stripe = getStripe();
    const user = await requireAuth(request);

    if (isDemoEmail(user.email)) {
      return NextResponse.json(demoWriteForbiddenResponse(), { status: 403 });
    }

    // Get user's subscription
    const subscription = await prisma.subscription.findUnique({
      where: { userId: user.userId },
    });

    if (!subscription || !subscription.stripeSubscriptionId) {
      return NextResponse.json(
        { error: "No active subscription found" },
        { status: 404 }
      );
    }

    // Cancel the subscription at period end
    await stripe.subscriptions.update(subscription.stripeSubscriptionId, {
      cancel_at_period_end: true,
    });

    // Update the subscription status in the database
    await prisma.subscription.update({
      where: { userId: user.userId },
      data: {
        status: "CANCELED",
      },
    });

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error("Cancel subscription error:", error);
    return NextResponse.json(
      { error: error.message || "Failed to cancel subscription" },
      { status: 500 }
    );
  }
}
