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

/** What an ended trial or paid period becomes: the Free plan, which never ends. */
export const ENDED_PLAN_TO_FREE = {
  plan: "FREE",
  status: "ACTIVE",
  currentPeriodEnd: null,
} as const;

/**
 * An ended no-card trial, or a paid period that ran out without renewal,
 * drops the account to Free so its chatbot keeps answering within Free
 * limits. It never locks the account. The daily cron only runs when
 * CRON_SECRET is configured, so dashboard loads and sign-in call this too.
 * The user's trialUsedAt stays set, so a second trial is still refused.
 */
export async function settleEndedPlan(userId: string) {
  const existing = await prisma.subscription.findUnique({
    where: { userId },
    include: { user: { select: { email: true, name: true } } },
  });
  if (!existing || existing.plan === "FREE" || isSubscriptionUsable(existing)) {
    if (existing && existing.plan === "FREE" && existing.status !== "ACTIVE") {
      // A Free row is never a trial and never ends. Older rows were stored otherwise.
      return prisma.subscription.update({
        where: { id: existing.id },
        data: { status: "ACTIVE", currentPeriodEnd: null },
      });
    }
    return existing;
  }

  const wasTrial = existing.status === "TRIALING";
  const settled = await prisma.subscription.updateMany({
    where: { id: existing.id, plan: existing.plan, status: existing.status },
    data: ENDED_PLAN_TO_FREE,
  });

  if (settled.count > 0 && wasTrial) {
    try {
      await sendTrialExpiredEmail(existing.user.email, existing.user.name);
    } catch (error) {
      console.error(`Failed to send trial expiry email for user ${userId}:`, error);
    }
  }

  return prisma.subscription.findUnique({ where: { userId } });
}

/** Older name kept for callers that only meant trials. */
export const settleExpiredTrial = settleEndedPlan;

export async function readAccountSubscription(userId: string) {
  await ensureFreeSubscription(userId);
  const subscription = await settleEndedPlan(userId);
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
