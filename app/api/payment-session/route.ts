import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/middleware";
import { prisma } from "@/lib/prisma";
import { jsonError, routeError } from "@/lib/api-route";
import { randomUUID } from "crypto";
import { getServerPlanPrice, isPaidPlan } from "@/lib/plan-pricing";

export async function POST(request: NextRequest) {
  try {
    const user = await requireAuth(request);

    const { plan } = await request.json();

    if (!isPaidPlan(plan)) {
      return jsonError("Invalid plan. Must be STARTER, PROFESSIONAL, or ENTERPRISE.", 400);
    }

    const priced = await getServerPlanPrice(plan);
    if (!priced.purchasable) {
      return jsonError("This plan is available on request. Please contact us.", 400);
    }

    await prisma.paymentSession.updateMany({
      where: { userId: user.userId, status: "ACTIVE" },
      data: { status: "EXPIRED" },
    });

    const expiresAt = new Date(Date.now() + 10 * 60 * 1000);
    const session = await prisma.paymentSession.create({
      data: {
        userId: user.userId,
        plan: priced.plan,
        price: priced.price,
        token: randomUUID(),
        expiresAt,
        status: "ACTIVE",
      },
    });

    return NextResponse.json({
      token: session.token,
      expiresAt: session.expiresAt.toISOString(),
      plan: session.plan,
      price: session.price,
    });
  } catch (error) {
    return routeError("Payment session error:", error, "Failed to create payment session");
  }
}
