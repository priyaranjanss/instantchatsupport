"use client";

import { useEffect, useMemo, useState } from "react";
import { CreditCard } from "lucide-react";
import PlanCard from "@/components/plan-card";
import { cn } from "@/lib/utils";
import {
  type BillingCycle,
  type PricingPlanConfig,
  YEARLY_DISCOUNT_PERCENT,
} from "@/lib/pricing-utils";
import { DEFAULT_SUBSCRIPTION_PLANS } from "@/lib/subscription-plan-defaults";

type PricingPlansProps = {
  id?: string;
  className?: string;
  showSectionHeader?: boolean;
  compact?: boolean;
  embedded?: boolean;
};

function toPricingPlanConfig(
  key: string,
  plan: (typeof DEFAULT_SUBSCRIPTION_PLANS)[keyof typeof DEFAULT_SUBSCRIPTION_PLANS]
): PricingPlanConfig {
  return {
    id: key,
    name: plan.name || key,
    price: plan.price,
    description: plan.description || null,
    limits: plan.limits || null,
    features: plan.features || [],
    popular: plan.popular || false,
    badge: plan.badge || null,
    isCustom: plan.isCustom || false,
    primaryCta: plan.primaryCta || "Get Started",
    primaryHref: plan.primaryHref || "/register",
    secondaryCta: plan.secondaryCta,
    secondaryHref: plan.secondaryHref,
  };
}

export default function PricingPlans({
  id = "pricing",
  className,
  showSectionHeader = true,
  embedded = false,
}: PricingPlansProps) {
  const [billingCycle, setBillingCycle] = useState<BillingCycle>("monthly");
  const [pricingPlans, setPricingPlans] = useState<Record<string, any> | null>(null);
  const [trialSettings, setTrialSettings] = useState({ enabled: true, days: 14 });
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    setIsVisible(true);
  }, []);

  useEffect(() => {
    const fetchPricing = async () => {
      try {
        const res = await fetch("/api/site-settings");
        if (!res.ok) return;
        const data = await res.json();
        if (data.subscriptionPlans) setPricingPlans(data.subscriptionPlans);
        setTrialSettings({
          enabled: data.trialEnabled ?? true,
          days: data.trialDays ?? 14,
        });
      } catch (error) {
        console.error("Error fetching pricing plans:", error);
      }
    };
    fetchPricing();
  }, []);

  const plans = useMemo<PricingPlanConfig[]>(() => {
    const keys = ["FREE", "STARTER", "PROFESSIONAL", "ENTERPRISE"] as const;

    return keys.map((key) => {
      const defaults = toPricingPlanConfig(key, DEFAULT_SUBSCRIPTION_PLANS[key]);
      const remote = pricingPlans?.[key];
      return {
        ...defaults,
        name: remote?.name || defaults.name,
        price: typeof remote?.price === "number" ? remote.price : defaults.price,
        description: remote?.description ?? defaults.description,
        limits: remote?.limits ?? defaults.limits,
        features: remote?.features?.length ? remote.features : defaults.features,
        isCustom: typeof remote?.isCustom === "boolean" ? remote.isCustom : defaults.isCustom,
        popular: typeof remote?.popular === "boolean" ? remote.popular : defaults.popular,
        badge: remote?.badge !== undefined ? remote.badge : defaults.badge,
      };
    });
  }, [pricingPlans]);

  const billingSwitch = (
    <div className="flex flex-col items-end gap-2 shrink-0 relative z-10">
      <div className="inline-flex items-center rounded-md border border-gray-200 bg-white p-0.5 shadow-sm">
        <button
          type="button"
          onClick={() => setBillingCycle("monthly")}
          className={cn(
            "rounded-md px-3 py-1.5 text-xs font-semibold transition-all",
            billingCycle === "monthly"
              ? "bg-primary text-white shadow-sm"
              : "text-gray-600 hover:text-[#2D4FD6]"
          )}
        >
          Monthly
        </button>
        <button
          type="button"
          onClick={() => setBillingCycle("yearly")}
          className={cn(
            "rounded-md px-3 py-1.5 text-xs font-semibold transition-all flex items-center gap-1.5",
            billingCycle === "yearly"
              ? "bg-primary text-white shadow-sm"
              : "text-gray-600 hover:text-[#2D4FD6]"
          )}
        >
          Yearly
          <span
            className={cn(
              "text-xs font-bold uppercase tracking-wide px-1.5 py-0.5 rounded-md",
              billingCycle === "yearly"
                ? "bg-white/20 text-white"
                : "bg-primary/10 text-primary"
            )}
          >
            Save {YEARLY_DISCOUNT_PERCENT}%
          </span>
        </button>
      </div>
    </div>
  );

  return (
    <section
      id={id}
      className={cn(
        embedded
          ? "relative scroll-mt-24"
          : "py-16 lg:py-24 bg-white scroll-mt-24",
        className
      )}
    >
      <div className="container mx-auto px-4 lg:px-8 max-w-7xl">
        {showSectionHeader ? (
          <div className="mb-10">
            <div className="mb-3">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-md bg-blue-50 border border-blue-100 text-primary text-xs font-semibold uppercase tracking-wider">
                <CreditCard className="h-3.5 w-3.5" />
                <span>Pricing</span>
              </div>
            </div>
            <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
              <h2 className="text-2xl font-bold tracking-tight text-gray-900">
                Choose the best plan for your business
              </h2>
              {billingSwitch}
            </div>
          </div>
        ) : (
          <div className="flex flex-nowrap items-center justify-between gap-4 mb-8 md:mb-10 max-w-7xl mx-auto">
            <div
              className={`transition-all duration-700 ${isVisible ? "opacity-100 translate-x-0" : "opacity-0 -translate-x-8"}`}
            >
              <h2 className="text-2xl font-bold tracking-tight text-gray-900">
                Simple pricing that scales with you
              </h2>
            </div>
            {billingSwitch}
          </div>
        )}

        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-5 lg:gap-6 max-w-7xl mx-auto w-full">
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


      </div>
    </section>
  );
}

