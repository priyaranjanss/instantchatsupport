"use client";

import { cn } from "@/lib/utils";
import {
  type BillingCycle,
  type PricingPlanConfig,
  buildPlanFeatures,
  getDisplayPrice,
} from "@/lib/pricing-utils";
import PlanCard from "@/components/plan-card";

type PricingPlanCardsProps = {
  plans: PricingPlanConfig[];
  billingCycle: BillingCycle;
  trialSettings: { enabled: boolean; days: number };
  className?: string;
};

export default function PricingPlanCards({
  plans,
  billingCycle,
  trialSettings,
  className,
}: PricingPlanCardsProps) {
  return (
    <div className={cn("grid md:grid-cols-2 lg:grid-cols-4 gap-5 lg:gap-6 max-w-7xl mx-auto w-full", className)}>
      {plans.map((plan) => (
        <PlanCard
          key={plan.id}
          plan={plan}
          mode="link"
          billingCycle={billingCycle}
          trialSettings={trialSettings}
        />
      ))}
    </div>
  );
}
