import { NextRequest, NextResponse } from "next/server";
import { getRazorpay } from "@/lib/razorpay";
import { requireAuth } from "@/lib/middleware";
import { jsonError, routeError } from "@/lib/api-route";
import { prisma } from "@/lib/prisma";
import { getServerPlanPrice, isPaidPlan } from "@/lib/plan-pricing";

export async function POST(request: NextRequest) {
  try {
    const user = await requireAuth(request);

    const body = await request.json();
    const sessionToken = body.sessionToken || body.token;

    if (!sessionToken || typeof sessionToken !== "string") {
      return jsonError("Payment session token is required", 400);
    }

    const session = await prisma.paymentSession.findUnique({
      where: { token: sessionToken },
    });

    if (!session || session.userId !== user.userId) {
      return jsonError("Payment session not found", 404);
    }

    if (session.status !== "ACTIVE" || session.expiresAt < new Date()) {
      return jsonError("Payment session is not active", 400);
    }

    if (!isPaidPlan(session.plan)) {
      return jsonError("Invalid session plan", 400);
    }

    const priced = await getServerPlanPrice(session.plan);
    const razorpay = getRazorpay();

    const order = await razorpay.orders.create({
      amount: priced.amountPaise,
      currency: "INR",
      receipt: `rcpt_${session.plan}_${Date.now()}`.slice(0, 40),
      notes: {
        userId: user.userId,
        plan: priced.plan,
        sessionToken: session.token,
      },
    });

    await prisma.paymentSession.update({
      where: { id: session.id },
      data: {
        price: priced.price,
        razorpayOrderId: order.id,
      },
    });

    return NextResponse.json({
      order_id: order.id,
      amount: order.amount,
      currency: order.currency,
      plan: priced.plan,
      price: priced.price,
    });
  } catch (error: any) {
    console.error("Razorpay create order error:", error);

    if (error.statusCode === 401) {
      return NextResponse.json(
        { error: "Razorpay authentication failed. Check your API keys." },
        { status: 502 }
      );
    }

    return routeError("Failed to create Razorpay order:", error, "Failed to create order");
  }
}
