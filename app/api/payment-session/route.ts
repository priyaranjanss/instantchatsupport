import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/middleware";
import { prisma } from "@/lib/prisma";
import { demoWriteForbiddenResponse, isDemoEmail } from "@/lib/demo-credentials";
import { jsonError, routeError } from "@/lib/api-route";
import { randomUUID } from "crypto";

/**
 * POST /api/payment-session
 * Creates a new payment session with a unique token (valid for 10 minutes).
 * Body: { plan: string, price: number }
 * Returns: { token, expiresAt, plan, price }
 */
export async function POST(request: NextRequest) {
  try {
    const user = await requireAuth(request);

    if (isDemoEmail(user.email)) {
      return NextResponse.json(demoWriteForbiddenResponse(), { status: 403 });
    }

    const { plan, price } = await request.json();

    if (!plan || typeof price !== "number") {
      return jsonError("Plan name and valid price are required", 400);
    }

    const validPlans = ["STARTER", "PROFESSIONAL", "ENTERPRISE"];
    if (!validPlans.includes(plan)) {
      return jsonError(`Invalid plan. Must be one of: ${validPlans.join(", ")}`, 400);
    }

    // Expire any previous ACTIVE sessions for this user
    await prisma.paymentSession.updateMany({
      where: { userId: user.userId, status: "ACTIVE" },
      data: { status: "EXPIRED" },
    });

    // Create a new session valid for 10 minutes
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000);
    const token = randomUUID();

    const session = await prisma.paymentSession.create({
      data: {
        userId: user.userId,
        plan,
        price,
        token,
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
