import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/middleware";
import { prisma } from "@/lib/prisma";
import { getStripe } from "@/lib/stripe-client";
import { jsonError, routeError } from "@/lib/api-route";

const PAID_PLANS = new Set(["STARTER", "PROFESSIONAL", "ENTERPRISE"]);

/** Unpaid subscriptions are treated as PAST_DUE; anything unknown falls back to ACTIVE. */
const STRIPE_STATUS: ReadonlyMap<string, "ACTIVE" | "CANCELED" | "PAST_DUE" | "TRIALING"> =
  new Map([
    ["active", "ACTIVE"],
    ["trialing", "TRIALING"],
    ["past_due", "PAST_DUE"],
    ["unpaid", "PAST_DUE"],
    ["canceled", "CANCELED"],
  ]);

export async function GET(request: NextRequest) {
  try {
    const stripe = getStripe();
    const user = await requireAuth(request);

    const sessionId = new URL(request.url).searchParams.get("session_id");

    if (!sessionId) {
      return jsonError("Session ID is required", 400);
    }

    const session = await stripe.checkout.sessions.retrieve(sessionId);

    // Verify session is completed and belongs to correct user
    if (session.status !== "complete") {
      return jsonError("Payment session is not complete", 400);
    }

    if (session.metadata?.userId !== user.userId) {
      return jsonError("Session does not belong to this user", 403);
    }

    if (!session.subscription) {
      return jsonError("No subscription found in session", 400);
    }

    const subscription = await stripe.subscriptions.retrieve(
      session.subscription as string
    );

    // Update subscription in database (independent of webhook)
    await prisma.subscription.update({
      where: { userId: user.userId },
      data: {
        stripeSubscriptionId: subscription.id,
        stripePriceId: subscription.items.data[0].price.id,
        status: STRIPE_STATUS.get(subscription.status) ?? "ACTIVE",
        currentPeriodStart: new Date(subscription.current_period_start * 1000),
        currentPeriodEnd: new Date(subscription.current_period_end * 1000),
        plan:
          session.metadata?.planName && PAID_PLANS.has(session.metadata.planName)
            ? (session.metadata.planName as "STARTER" | "PROFESSIONAL" | "ENTERPRISE")
            : "FREE",
      },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    return routeError("Verify session error:", error, "Failed to verify session");
  }
}
