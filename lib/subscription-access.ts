import { prisma } from "@/lib/prisma";
import { getSiteSettings } from "@/lib/site-settings.server";
import { sendTrialExpiredEmail } from "@/lib/email";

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
  const isTrial = hasAccess && subscription?.plan !== "FREE" && subscription?.status === "TRIALING";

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

/**
 * The daily cron only runs when CRON_SECRET is configured, and this project
 * has no Vercel cron. Dashboard loads and sign-in call this so an ended
 * no-card trial is locked the same way the cron locks it: status CANCELED,
 * which drops entitlements to Free. The paid plan name stays for billing history.
 */
export async function settleExpiredTrial(userId: string) {
  const now = new Date();
  const existing = await prisma.subscription.findUnique({
    where: { userId },
    include: { user: { select: { email: true, name: true } } },
  });
  if (
    !existing ||
    existing.status !== "TRIALING" ||
    existing.plan === "FREE" ||
    !existing.currentPeriodEnd ||
    existing.currentPeriodEnd.getTime() > now.getTime()
  ) {
    return existing;
  }

  const settled = await prisma.subscription.updateMany({
    where: {
      id: existing.id,
      status: "TRIALING",
      currentPeriodEnd: { lte: now },
    },
    data: { status: "CANCELED" },
  });

  if (settled.count > 0) {
    try {
      await sendTrialExpiredEmail(existing.user.email, existing.user.name);
    } catch (error) {
      console.error(`Failed to send trial expiry email for user ${userId}:`, error);
    }
    return prisma.subscription.findUnique({ where: { userId } });
  }

  return existing;
}

export async function readAccountSubscription(userId: string) {
  await ensureFreeSubscription(userId);
  const subscription = await settleExpiredTrial(userId);
  const account = await prisma.user.findUnique({
    where: { id: userId },
    select: { trialUsedAt: true },
  });
  const row = subscription ?? (await prisma.subscription.findUnique({ where: { userId } }));
  return {
    ...getSubscriptionState(row),
    trialUsed: Boolean(account?.trialUsedAt),
    id: row?.id,
    createdAt: row?.createdAt,
    updatedAt: row?.updatedAt,
  };
}

export async function ensureFreeSubscription(userId: string) {
  const existing = await prisma.subscription.findUnique({ where: { userId } });
  if (existing) return existing;

  return prisma.subscription.create({
    data: {
      userId,
      plan: "FREE",
      status: "ACTIVE",
      currentPeriodStart: new Date(),
      currentPeriodEnd: null,
    },
  });
}
