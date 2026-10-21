import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/middleware";
import { jsonError, routeError } from "@/lib/api-route";
import { prisma } from "@/lib/prisma";
import { getSubscriptionState, trialPeriodEnd } from "@/lib/subscription-access";

const VALID_PLANS = ["FREE", "STARTER", "PROFESSIONAL", "ENTERPRISE"] as const;

export async function POST(request: NextRequest) {
  try {
    const user = await requireAuth(request);

    const { plan } = await request.json();

    if (!VALID_PLANS.includes(plan)) {
      return jsonError(
        `Invalid plan "${plan}". Allowed: ${VALID_PLANS.join(", ")}`,
        400
      );
    }

    if (plan !== "FREE") {
      return jsonError(
        "Paid plans can only be activated through verified Razorpay checkout.",
        403
      );
    }

    const currentPeriodEnd = await trialPeriodEnd();
    const data: Record<string, unknown> = {
      plan,
      status: currentPeriodEnd ? "TRIALING" : "ACTIVE",
      currentPeriodStart: new Date(),
      currentPeriodEnd,
      razorpayOrderId: null,
      razorpayPaymentId: null,
    };

    const subscription = await prisma.subscription.upsert({
      where: { userId: user.userId },
      create: { userId: user.userId, ...data },
      update: data,
    });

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
