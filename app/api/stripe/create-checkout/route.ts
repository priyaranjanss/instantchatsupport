import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/middleware";
import { prisma } from "@/lib/prisma";
import { getStripe } from "@/lib/stripe-client";
import { demoWriteForbiddenResponse, isDemoEmail } from "@/lib/demo-credentials";
import { jsonError, routeError } from "@/lib/api-route";

export async function POST(request: NextRequest) {
  try {
    const stripe = getStripe();
    const user = await requireAuth(request);

    if (isDemoEmail(user.email)) {
      return NextResponse.json(demoWriteForbiddenResponse(), { status: 403 });
    }

    const { priceId, planName } = await request.json();

    if (!priceId) {
      return jsonError("Price ID is required", 400);
    }

    const userRecord = await prisma.user.findUnique({
      where: { id: user.userId },
      include: { subscription: true },
    });

    let customerId = userRecord?.subscription?.stripeCustomerId;

    if (!customerId) {
      const customer = await stripe.customers.create({
        email: user.email,
        metadata: { userId: user.userId },
      });
      customerId = customer.id;

      await prisma.subscription.upsert({
        where: { userId: user.userId },
        update: { stripeCustomerId: customerId },
        create: {
          userId: user.userId,
          stripeCustomerId: customerId,
          plan: "FREE",
          status: "CANCELED",
        },
      });
    }

    const settings = await prisma.siteSettings.findFirst({
      orderBy: { createdAt: 'asc' },
      select: { trialDays: true, trialEnabled: true }
    });
    const trialDays = settings?.trialDays || 14;
    const isTrialEnabled = settings?.trialEnabled ?? true;

    let effectiveTrialDays: number | undefined = isTrialEnabled ? trialDays : undefined;

    if (userRecord?.subscription) {
      const { status, createdAt } = userRecord.subscription;

      // If user is currently in a trial (internal status), calculate remaining days
      if (status === 'TRIALING') {
        const trialStartedAt = new Date(createdAt).getTime();
        const now = Date.now();
        const daysUsed = Math.floor((now - trialStartedAt) / (1000 * 60 * 60 * 24));
        const remaining = (trialDays || 14) - daysUsed;

        // If trial is still valid (at least 1 day left), use remaining days
        // Otherwise, charge immediately
        if (remaining > 0) {
          effectiveTrialDays = remaining;
        } else {
          effectiveTrialDays = undefined;
        }
      }
      // If user was previously active or canceled (implies they already had a chance), no new trial
      else if (status === 'ACTIVE' || status === 'CANCELED') {
        effectiveTrialDays = undefined;
      }
    }

    const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
    const session = await stripe.checkout.sessions.create({
      customer: customerId,
      mode: "subscription",
      payment_method_types: ["card"],
      line_items: [{ price: priceId, quantity: 1 }],
      subscription_data: {
        trial_period_days: effectiveTrialDays,
        metadata: { userId: user.userId, planName },
      },
      payment_method_collection: "always", // Always request payment method
      allow_promotion_codes: true, // Allow promotion codes
      success_url: `${appUrl}/dashboard/settings?success=true&session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${appUrl}/dashboard/settings?canceled=true`,
      metadata: { userId: user.userId, planName },
    });

    return NextResponse.json({ url: session.url });
  } catch (error) {
    return routeError("Stripe checkout error:", error, "Failed to create checkout session");
  }
}
