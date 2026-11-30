import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { bearerAuth, routeError } from "@/lib/api-route";
import { cleanPlanFeatures, DEFAULT_SUBSCRIPTION_PLANS, type PlanConfig, type PlanKey } from "@/lib/subscription-plan-defaults";

/** Canonical plan keys — any extra or misspelled keys in DB are filtered out. */
const ALL_PLAN_KEYS: readonly PlanKey[] = [
  "FREE",
  "STARTER",
  "PROFESSIONAL",
  "ENTERPRISE",
];

// GET - Fetch subscription plans (authenticated users can access)
export async function GET(request: NextRequest) {
  try {
    const auth = await bearerAuth(request);
    if (auth instanceof NextResponse) return auth;

    const settings = await prisma.siteSettings.findFirst();

    const dbPlans = (settings?.subscriptionPlans as Partial<Record<PlanKey, unknown>>) || {};

    const merged: Record<PlanKey, typeof DEFAULT_SUBSCRIPTION_PLANS[PlanKey]> =
      {} as Record<PlanKey, typeof DEFAULT_SUBSCRIPTION_PLANS[PlanKey]>;

    for (const key of ALL_PLAN_KEYS) {
      const dbEntry = dbPlans[key] as Partial<PlanConfig> | undefined;
      merged[key] = {
        ...DEFAULT_SUBSCRIPTION_PLANS[key],
        ...dbEntry,
        features: cleanPlanFeatures(dbEntry?.features ?? DEFAULT_SUBSCRIPTION_PLANS[key].features),
        limits: {
          ...DEFAULT_SUBSCRIPTION_PLANS[key].limits,
          ...dbEntry?.limits,
        },
      };
    }

    return NextResponse.json({
      subscriptionPlans: merged,
    });
  } catch (error) {
    return routeError("Error fetching subscription plans:", error);
  }
}
