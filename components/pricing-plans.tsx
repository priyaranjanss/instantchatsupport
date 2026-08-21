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
              ? "bg-gradient-to-r from-brand-blue to-brand-blue-dark text-white shadow-[0_2px_8px_rgba(59,130,246,0.25)]"
              : "text-gray-600 hover:text-brand-blue"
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
              ? "bg-gradient-to-r from-brand-blue to-brand-blue-dark text-white shadow-[0_2px_8px_rgba(59,130,246,0.25)]"
              : "text-gray-600 hover:text-brand-blue"
          )}
        >
          Yearly            <span className="text-[9px] font-bold uppercase tracking-wide px-1.5 py-0.5 rounded-md bg-brand-emerald/10 text-brand-emerald">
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
          : "section-zone-pricing landing-section scroll-mt-24",
        className
      )}
    >
      {!embedded && (
        <SectionAmbientGlow primary="bg-brand-blue/10" secondary="bg-brand-cyan/10" />
      )}
      <div className="container mx-auto px-4 relative z-10 w-full max-w-7xl">
        {showSectionHeader ? (
          <div className="w-full mb-8 md:mb-10 max-w-7xl mx-auto">
            <div className="mb-2.5">
              <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-brand-blue/10 border border-brand-blue/30">
                <CreditCard className="h-4 w-4 text-brand-blue" />
                <span className="text-xs font-semibold tracking-wider uppercase text-brand-blue-dark">
                  Pricing
                </span>
              </div>
            </div>
            <div className="flex flex-nowrap items-center justify-between gap-4">
              <h2
                className={cn(
                  "font-bold tracking-tight leading-tight text-left text-gray-900 whitespace-nowrap shrink min-w-0",
                  "text-[clamp(0.95rem,2.4vw,2.1875rem)]"
                )}
              >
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
              <h2 className="text-[30px] font-semibold text-gray-900 whitespace-nowrap">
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

