import { prisma } from "@/lib/prisma";
import {
  DEFAULT_SUBSCRIPTION_PLANS,
  mergeSubscriptionPlans,
  type PlanKey,
} from "@/lib/subscription-plan-defaults";

export const PAID_PLANS = ["STARTER", "PROFESSIONAL", "ENTERPRISE"] as const;
export type PaidPlan = (typeof PAID_PLANS)[number];

export function isPaidPlan(plan: string): plan is PaidPlan {
  return (PAID_PLANS as readonly string[]).includes(plan);
}

export async function getServerPlanCatalog() {
  const settings = await prisma.siteSettings.findFirst({
    orderBy: { createdAt: "asc" },
    select: { subscriptionPlans: true },
  });
  return mergeSubscriptionPlans(settings?.subscriptionPlans);
}

export async function getServerPlanPrice(plan: PaidPlan) {
  const catalog = await getServerPlanCatalog();
  const price = catalog[plan]?.price ?? DEFAULT_SUBSCRIPTION_PLANS[plan].price;
  if (typeof price !== "number" || price <= 0) {
    throw new Error(`Plan ${plan} does not have a billable price`);
  }
  return {
    plan,
    price,
    amountPaise: Math.round(price * 100),
    // Custom plans are sold through sales, not self-serve checkout.
    purchasable: !catalog[plan]?.isCustom,
  };
}

export function asPlanKey(value: unknown): PlanKey | null {
  if (value === "FREE" || isPaidPlan(String(value))) return value as PlanKey;
  return null;
}
