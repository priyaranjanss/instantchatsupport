import { prisma } from "@/lib/prisma";
import { getSiteSettings } from "@/lib/site-settings.server";

export type SubscriptionLike = {
  plan: string;
  status: string;
  currentPeriodEnd?: Date | null;
  razorpayPaymentId?: string | null;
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
): "FREE" | "STARTER" | "PROFESSIONAL" | "ENTERPRISE" {
  if (!isSubscriptionUsable(subscription) || !subscription) return "FREE";
  return subscription.plan as "FREE" | "STARTER" | "PROFESSIONAL" | "ENTERPRISE";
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
