import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/middleware";
import { jsonError, routeError } from "@/lib/api-route";
import { prisma } from "@/lib/prisma";
import { trialPeriodEnd } from "@/lib/subscription-access";

export async function POST(request: NextRequest) {
  try {
    const user = await requireAuth(request);

    const { plan } = await request.json();

    if (plan !== "FREE") {
      return jsonError("Paid plans can only be activated after a verified payment.", 403);
    }

    const currentPeriodEnd = await trialPeriodEnd();
    const data = {
      plan: "FREE" as const,
      status: currentPeriodEnd ? ("TRIALING" as const) : ("ACTIVE" as const),
      currentPeriodStart: new Date(),
      currentPeriodEnd,
    };

    const subscription = await prisma.subscription.upsert({
      where: { userId: user.userId },
      create: { userId: user.userId, ...data },
      update: data,
    });

    return NextResponse.json(subscription);
  } catch (error) {
    return routeError("Update subscription error:", error, "Failed to update subscription");
  }
}
