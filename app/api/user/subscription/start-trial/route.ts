import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/middleware";
import { jsonError, routeError } from "@/lib/api-route";
import { prisma } from "@/lib/prisma";
import { getSubscriptionState, trialPeriodEnd } from "@/lib/subscription-access";
import { getServerPlanPrice, isPaidPlan } from "@/lib/plan-pricing";

const ALREADY_USED = "This account has already used its free trial. Choose Pay now to subscribe.";

export async function POST(request: NextRequest) {
  try {
    const user = await requireAuth(request);
    const body = await request.json().catch(() => null);
    const plan = typeof body?.plan === "string" ? body.plan : "";

    if (!isPaidPlan(plan)) {
      return jsonError("Choose a paid plan to start a trial.", 400);
    }

    const now = new Date();
    const trialEndsAt = await trialPeriodEnd(now);
    if (!trialEndsAt) {
      return jsonError("Free trials are turned off.", 403);
    }

    const priced = await getServerPlanPrice(plan);
    if (!priced.purchasable) {
      return jsonError("This plan is not available as a self-serve trial.", 400);
    }

    const existing = await prisma.subscription.findUnique({ where: { userId: user.userId } });
    const state = getSubscriptionState(existing);
    if (state.hasAccess && state.effectivePlan !== "FREE") {
      return jsonError(
        state.isTrial
          ? "This account is already on a free trial."
          : "You already have a paid plan. Use Pay now to change it.",
        409
      );
    }

    const claimed = await prisma.user.updateMany({
      where: {
        id: user.userId,
        // A missing date is unused. Mongo does not treat that as null.
        OR: [{ trialUsedAt: null }, { trialUsedAt: { isSet: false } }],
      },
      data: { trialUsedAt: now },
    });
    if (claimed.count === 0) {
      return jsonError(ALREADY_USED, 409);
    }

    try {
      const subscription = existing
        ? await prisma.subscription.update({
            where: { userId: user.userId },
            data: {
              plan,
              status: "TRIALING",
              currentPeriodStart: now,
              currentPeriodEnd: trialEndsAt,
            },
          })
        : await prisma.subscription.create({
            data: {
              userId: user.userId,
              plan,
              status: "TRIALING",
              currentPeriodStart: now,
              currentPeriodEnd: trialEndsAt,
            },
          });

      return NextResponse.json({
        ...getSubscriptionState(subscription),
        trialUsed: true,
        trialEndsAt: trialEndsAt.toISOString(),
        id: subscription.id,
      });
    } catch (error) {
      await prisma.user.updateMany({
        where: { id: user.userId, trialUsedAt: now },
        data: { trialUsedAt: null },
      });
      throw error;
    }
  } catch (error) {
    return routeError("Start trial error:", error, "Could not start the free trial");
  }
}
