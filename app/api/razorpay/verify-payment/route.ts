import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/middleware";
import { jsonError, routeError } from "@/lib/api-route";
import { isPaidPlan } from "@/lib/plan-pricing";

export async function POST(request: NextRequest) {
  try {
    const user = await requireAuth(request);

    const body = await request.json();
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = body;

    if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
      return jsonError("Missing payment verification fields", 400);
    }

    const keySecret = process.env.RAZORPAY_KEY_SECRET;
    if (!keySecret) {
      return jsonError("Razorpay key secret not configured", 500);
    }

    const expectedSignature = crypto
      .createHmac("sha256", keySecret)
      .update(`${razorpay_order_id}|${razorpay_payment_id}`)
      .digest("hex");

    if (expectedSignature !== razorpay_signature) {
      return jsonError("Payment verification failed. Invalid signature.", 400);
    }

    const session = await prisma.paymentSession.findFirst({
      where: {
        razorpayOrderId: razorpay_order_id,
        userId: user.userId,
        status: "ACTIVE",
      },
    });

    if (!session || !isPaidPlan(session.plan)) {
      return jsonError("No matching payment session for this order", 400);
    }

    const currentPeriodEnd = new Date();
    currentPeriodEnd.setDate(currentPeriodEnd.getDate() + 30);

    await prisma.subscription.upsert({
      where: { userId: user.userId },
      update: {
        plan: session.plan as "STARTER" | "PROFESSIONAL" | "ENTERPRISE",
        status: "ACTIVE",
        razorpayOrderId: razorpay_order_id,
        razorpayPaymentId: razorpay_payment_id,
        currentPeriodStart: new Date(),
        currentPeriodEnd,
      },
      create: {
        userId: user.userId,
        plan: session.plan as "STARTER" | "PROFESSIONAL" | "ENTERPRISE",
        status: "ACTIVE",
        razorpayOrderId: razorpay_order_id,
        razorpayPaymentId: razorpay_payment_id,
        currentPeriodStart: new Date(),
        currentPeriodEnd,
      },
    });

    await prisma.paymentSession.update({
      where: { id: session.id },
      data: { status: "COMPLETED" },
    });

    return NextResponse.json({ success: true, plan: session.plan });
  } catch (error: any) {
    console.error("Razorpay verify payment error:", error);
    return routeError("Failed to verify payment:", error, "Payment verification failed");
  }
}
