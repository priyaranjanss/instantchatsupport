import { NextRequest, NextResponse } from "next/server";
import Stripe from "stripe";
import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getStripe } from "@/lib/stripe-client";
import { jsonError } from "@/lib/api-route";

type SubscriptionPlan = "FREE" | "STARTER" | "PROFESSIONAL" | "ENTERPRISE";
type SubscriptionStatus = "ACTIVE" | "CANCELED" | "PAST_DUE" | "TRIALING";

const PAID_PLANS = new Set(["STARTER", "PROFESSIONAL", "ENTERPRISE"]);

const STRIPE_STATUS: ReadonlyMap<string, SubscriptionStatus> = new Map([
  ["active", "ACTIVE"],
  ["canceled", "CANCELED"],
  ["past_due", "PAST_DUE"],
  ["trialing", "TRIALING"],
]);

const getPlanFromMetadata = (planName?: string): SubscriptionPlan =>
  planName && PAID_PLANS.has(planName) ? (planName as SubscriptionPlan) : "FREE";

const mapStripeStatus = (status: string): SubscriptionStatus =>
  STRIPE_STATUS.get(status) ?? "CANCELED";

/**
 * Looks the subscription up by its Stripe id before writing, so events for
 * subscriptions we don't track are ignored instead of creating rows.
 */
async function updateByStripeSubscriptionId(
  stripeSubscriptionId: string,
  data: Prisma.SubscriptionUpdateInput
) {
  const sub = await prisma.subscription.findFirst({
    where: { stripeSubscriptionId },
  });

  if (sub) {
    await prisma.subscription.update({ where: { id: sub.id }, data });
  }
}

export async function POST(request: NextRequest) {
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!webhookSecret) {
    console.error("STRIPE_WEBHOOK_SECRET is not configured");
    return jsonError("Webhook is not configured", 503);
  }

  const stripe = getStripe();
  const body = await request.text();
  const signature = request.headers.get("stripe-signature");

  if (!signature) {
    return jsonError("No signature", 400);
  }

  let event: Stripe.Event;

  try {
    event = stripe.webhooks.constructEvent(body, signature, webhookSecret);
  } catch (err: any) {
    console.error("Webhook signature verification failed:", err.message);
    return jsonError("Invalid signature", 400);
  }

  try {
    switch (event.type) {
      case "checkout.session.completed": {
        const session = event.data.object as Stripe.Checkout.Session;
        const userId = session.metadata?.userId;

        if (userId && session.subscription) {
          const subscription = await stripe.subscriptions.retrieve(
            session.subscription as string
          );

          // Stripe trial check: if status is 'trialing' use TRIALING, otherwise ACTIVE
          const subscriptionStatus = subscription.status === 'trialing'
            ? 'TRIALING'
            : subscription.status === 'active'
              ? 'ACTIVE'
              : mapStripeStatus(subscription.status);

          await prisma.subscription.update({
            where: { userId },
            data: {
              stripeSubscriptionId: subscription.id,
              stripePriceId: subscription.items.data[0].price.id,
              status: subscriptionStatus,
              currentPeriodStart: new Date(subscription.current_period_start * 1000),
              currentPeriodEnd: new Date(subscription.current_period_end * 1000),
              plan: getPlanFromMetadata(session.metadata?.planName),
            },
          });
        }
        break;
      }

      case "customer.subscription.updated": {
        const subscription = event.data.object as Stripe.Subscription;
        await updateByStripeSubscriptionId(subscription.id, {
          status: mapStripeStatus(subscription.status),
          currentPeriodStart: new Date(subscription.current_period_start * 1000),
          currentPeriodEnd: new Date(subscription.current_period_end * 1000),
        });
        break;
      }

      case "customer.subscription.deleted": {
        const subscription = event.data.object as Stripe.Subscription;
        await updateByStripeSubscriptionId(subscription.id, {
          status: "CANCELED",
          plan: "FREE",
        });
        break;
      }

      case "invoice.payment_failed": {
        const invoice = event.data.object as Stripe.Invoice;
        if (invoice.subscription) {
          await updateByStripeSubscriptionId(invoice.subscription as string, {
            status: "PAST_DUE",
          });
        }
        break;
      }

      case "invoice.payment_succeeded": {
        const invoice = event.data.object as Stripe.Invoice;
        if (invoice.subscription) {
          await updateByStripeSubscriptionId(invoice.subscription as string, {
            status: "ACTIVE",
            currentPeriodStart: new Date(invoice.period_start * 1000),
            currentPeriodEnd: new Date(invoice.period_end * 1000),
          });
        }
        break;
      }
    }

    return NextResponse.json({ received: true });
  } catch (error) {
    console.error("Webhook handler error:", error);
    return jsonError("Webhook handler failed", 500);
  }
}
