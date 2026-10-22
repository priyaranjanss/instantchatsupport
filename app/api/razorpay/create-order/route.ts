import { NextRequest, NextResponse } from "next/server";
import { getRazorpay } from "@/lib/razorpay";
import { requireAuth } from "@/lib/middleware";
import { jsonError, routeError } from "@/lib/api-route";
import { prisma } from "@/lib/prisma";
import { getServerPlanPrice, isPaidPlan, getServerPlanCatalog } from "@/lib/plan-pricing";

const PLAN_RANK: Record<string, number> = { FREE: 0, STARTER: 1, PROFESSIONAL: 2, ENTERPRISE: 3 };
const PERIOD_MS = 30 * 24 * 60 * 60 * 1000;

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
    if (!priced.purchasable) {
      return jsonError("This plan is available on request. Please contact us.", 400);
    }

    // Mid-period upgrade: credit the unused part of the current plan against
    // the new one (charged amount reduced; the period itself is not extended).
    let chargePaise = priced.amountPaise;
    let prorationCreditPaise = 0;
    let upgradedFromPlan: string | null = null;
    const currentSub = await prisma.subscription.findUnique({ where: { userId: user.userId } });
    if (
      currentSub &&
      isPaidPlan(currentSub.plan) &&
      currentSub.status === "ACTIVE" &&
      currentSub.currentPeriodEnd &&
      currentSub.currentPeriodEnd > new Date() &&
      (PLAN_RANK[currentSub.plan] ?? 0) < (PLAN_RANK[priced.plan] ?? 0)
    ) {
      const catalog = await getServerPlanCatalog();
      const oldPrice = catalog[currentSub.plan]?.price;
      if (typeof oldPrice === "number" && oldPrice > 0) {
        const oldAmountPaise = Math.round(oldPrice * 100);
        const remainingMs = Math.max(
          0,
          Math.min(currentSub.currentPeriodEnd.getTime() - Date.now(), PERIOD_MS)
        );
        const credit = Math.round((remainingMs / PERIOD_MS) * oldAmountPaise);
        if (credit > 0) {
          prorationCreditPaise = credit;
          upgradedFromPlan = currentSub.plan;
          chargePaise = Math.max(100, priced.amountPaise - credit); // Razorpay minimum ₹1
        }
      }
    }

    const razorpay = getRazorpay();

    // One order per session, so a payment on an earlier attempt can never be orphaned.
    if (session.razorpayOrderId) {
      try {
        const existing = await razorpay.orders.fetch(session.razorpayOrderId);
        if (existing.status === "paid") {
          return jsonError("This checkout has already been paid. Refresh your billing page.", 409);
        }
        if (Number(existing.amount) === chargePaise) {
          return NextResponse.json({
            order_id: existing.id,
            amount: existing.amount,
            currency: existing.currency,
            plan: priced.plan,
            price: priced.price,
            prorationCreditPaise: session.prorationCreditPaise ?? 0,
          });
        }
      } catch (error) {
        console.warn("Could not reuse Razorpay order, creating a new one:", error);
      }
    }

    const order = await razorpay.orders.create({
      amount: chargePaise,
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
        prorationCreditPaise: prorationCreditPaise || null,
        upgradedFromPlan,
      },
    });

    return NextResponse.json({
      order_id: order.id,
      amount: order.amount,
      currency: order.currency,
      plan: priced.plan,
      price: priced.price,
      prorationCreditPaise,
    });
  } catch (error: any) {
    console.error("Razorpay create order error:", error);

    if (error.statusCode === 401) {
      return NextResponse.json(
        { error: "Payment provider authentication failed. Please contact support." },
        { status: 502 }
      );
    }

    return routeError("Failed to create Razorpay order:", error, "Failed to create order");
  }
}
