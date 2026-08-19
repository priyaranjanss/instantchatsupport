"use client";

import { useEffect, useMemo, useState } from "react";
import { CreditCard } from "lucide-react";
import SectionAmbientGlow from "@/components/section-ambient-glow";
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
      };
    });
  }, [pricingPlans]);

  const billingSwitch = (
    <div className="flex flex-col items-end gap-2 shrink-0 relative z-10">
      <div className="inline-flex items-center rounded-md border-2 border-gray-200 bg-white p-1 shadow-brand">
        <button
          type="button"
          onClick={() => setBillingCycle("monthly")}
          className={cn(
            "rounded-md px-6 py-2.5 text-sm font-semibold transition-all",
            billingCycle === "monthly"
              ? "bg-gradient-to-r from-brand-orange to-brand-amber-dark text-white shadow-[0_2px_8px_rgba(245,158,11,0.25)]"
              : "text-gray-600 hover:text-brand-orange"
          )}
        >
          Monthly
        </button>
        <button
          type="button"
          onClick={() => setBillingCycle("yearly")}
          className={cn(
            "rounded-md px-6 py-2.5 text-sm font-semibold transition-all flex items-center gap-2",
            billingCycle === "yearly"
              ? "bg-gradient-to-r from-brand-orange to-brand-amber-dark text-white shadow-[0_2px_8px_rgba(245,158,11,0.25)]"
              : "text-gray-600 hover:text-brand-orange"
          )}
        >
          Yearly
          <span className="text-[10px] font-bold uppercase tracking-wide px-2 py-0.5 rounded-md bg-brand-emerald/10 text-brand-emerald">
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
          ? "relative scroll-mt-24 pt-2 md:pt-4"
          : "section-zone-pricing landing-section scroll-mt-24",
        className
      )}
    >
      {!embedded && (
        <SectionAmbientGlow primary="bg-brand-orange/10" secondary="bg-brand-amber/10" />
      )}
      <div className="container mx-auto px-4 relative z-10 w-full">
        {showSectionHeader ? (
          <div className="w-full mb-8 md:mb-10 max-w-7xl mx-auto">
            <div className="mb-5">
              <div className="inline-flex items-center gap-2.5 px-4 py-2 rounded-md border border-brand-orange/50 bg-brand-orange/5">
                <CreditCard className="h-5 w-5 text-brand-orange" />
                <span className="text-sm font-semibold tracking-wider uppercase text-brand-amber-dark">
                  Pricing
                </span>
              </div>
            </div>
            <div className="flex flex-nowrap items-center justify-between gap-4">
              <h2
                className={cn(
                  "font-bold tracking-tight leading-tight text-left text-gray-900 whitespace-nowrap shrink min-w-0",
                  "text-[clamp(0.95rem,2.4vw,2.625rem)]"
                )}
              >
                Choose the best plan for your business
              </h2>
              {billingSwitch}
            </div>
          </div>
        ) : (
          <div className="flex justify-end mb-8 md:mb-10 max-w-7xl mx-auto">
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

        {trialSettings.enabled && (
          <p className="text-center text-xs text-gray-500 mt-8 max-w-2xl mx-auto">
            All plans include a {trialSettings.days}-day free trial. No credit card required to get
            started.
          </p>
        )}
      </div>
    </section>
  );
}

