import { prisma } from "@/lib/prisma";
import { getSiteSettings } from "@/lib/site-settings.server";

export const VALID_SUBSCRIPTION_PLANS = [
  "FREE",
  "STARTER",
  "PROFESSIONAL",
  "ENTERPRISE",
] as const;

export type EffectiveSubscriptionPlan = (typeof VALID_SUBSCRIPTION_PLANS)[number];

export type SubscriptionLike = {
  plan: string;
  status: string;
  currentPeriodEnd?: Date | null;
  razorpayPaymentId?: string | null;
};

export type SubscriptionState = {
  /** Persisted commercial plan, retained for billing/history display. */
  billingPlan: EffectiveSubscriptionPlan;
  /** Compatibility alias for older consumers. */
  plan: EffectiveSubscriptionPlan;
  /** Plan whose entitlements are available right now. */
  effectivePlan: EffectiveSubscriptionPlan;
  status: string | null;
  hasAccess: boolean;
  isExpired: boolean;
  hasRealPayment: boolean;
  isTrial: boolean;
  currentPeriodEnd: Date | null;
  message?: string;
};

/** Paid access continues through period end after cancel. */
export function isSubscriptionUsable(subscription: SubscriptionLike | null): boolean {
  if (!subscription) return false;

  const now = Date.now();
  const end = subscription.currentPeriodEnd
    ? new Date(subscription.currentPeriodEnd).getTime()
    : null;

  if (end !== null && now > end) return false;

  if (subscription.status === "CANCELED") {
    return end !== null && now <= end;
  }

  if (subscription.status !== "ACTIVE" && subscription.status !== "TRIALING") {
    return false;
  }

  // Paid plan with no payment and no trial end is an invalid leftover grant.
  if (subscription.plan !== "FREE" && !subscription.razorpayPaymentId && end === null) {
    return false;
  }

  return true;
}

export function effectivePlanFromSubscription(
  subscription: SubscriptionLike | null
): EffectiveSubscriptionPlan {
  if (!isSubscriptionUsable(subscription) || !subscription) return "FREE";
  return VALID_SUBSCRIPTION_PLANS.includes(subscription.plan as EffectiveSubscriptionPlan)
    ? (subscription.plan as EffectiveSubscriptionPlan)
    : "FREE";
}

/**
 * Single source of truth for the subscription state exposed to UI/API
 * consumers. `billingPlan` may remain paid after expiry, but every current
 * entitlement must use `effectivePlan` and `hasAccess`.
 */
export function getSubscriptionState(
  subscription: SubscriptionLike | null
): SubscriptionState {
  const billingPlan = VALID_SUBSCRIPTION_PLANS.includes(
    subscription?.plan as EffectiveSubscriptionPlan
  )
    ? (subscription?.plan as EffectiveSubscriptionPlan)
    : "FREE";
  const currentPeriodEnd = subscription?.currentPeriodEnd
    ? new Date(subscription.currentPeriodEnd)
    : null;
  const isExpired = !!currentPeriodEnd && Date.now() > currentPeriodEnd.getTime();
  const hasAccess = isSubscriptionUsable(subscription);
  const effectivePlan = hasAccess ? effectivePlanFromSubscription(subscription) : "FREE";
  const isTrial = hasAccess && subscription?.status === "TRIALING";

  return {
    billingPlan,
    plan: billingPlan,
    effectivePlan,
    status: subscription?.status || null,
    hasAccess,
    isExpired,
    hasRealPayment: !!subscription?.razorpayPaymentId,
    isTrial,
    currentPeriodEnd,
    message:
      !hasAccess && (isExpired || subscription?.status === "CANCELED")
        ? "Your plan has ended. Please upgrade to continue using paid features."
        : undefined,
  };
}

export async function trialPeriodEnd(from = new Date()) {
  const settings = await getSiteSettings();
  if (!settings.trialEnabled) return null;
  const days = settings.trialDays ?? 14;
  if (days <= 0) return null;
  return new Date(from.getTime() + days * 24 * 60 * 60 * 1000);
}

export async function ensureFreeSubscription(userId: string) {
  const existing = await prisma.subscription.findUnique({ where: { userId } });
  if (existing) return existing;

  const currentPeriodEnd = await trialPeriodEnd();
  return prisma.subscription.create({
    data: {
      userId,
      plan: "FREE",
      status: currentPeriodEnd ? "TRIALING" : "ACTIVE",
      currentPeriodStart: new Date(),
      currentPeriodEnd,
    },
  });
}
