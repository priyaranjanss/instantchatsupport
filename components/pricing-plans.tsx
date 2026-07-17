"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Check, CreditCard } from "lucide-react";
import { Button } from "@/components/ui/button";
import SectionAmbientGlow from "@/components/section-ambient-glow";
import { cn } from "@/lib/utils";
import {
  type BillingCycle,
  type PricingPlanConfig,
  YEARLY_DISCOUNT_PERCENT,
  buildPlanFeatures,
  formatPrice,
  getDisplayPrice,
} from "@/lib/pricing-utils";

type PricingPlansProps = {
  id?: string;
  className?: string;
  showSectionHeader?: boolean;
  compact?: boolean;
  /** When true, skips landing-section stacking (use below a page hero). */
  embedded?: boolean;
};

const DEFAULT_PLANS: PricingPlanConfig[] = [
  {
    id: "STARTER",
    name: "Starter",
    price: 29,
    description: "Essential AI support for small teams getting started.",
    limits: {
      maxChatbots: 3,
      maxConversationsPerMonth: 500,
      maxMessagesPerConversation: 500,
      maxAiResponsesPerMonth: 2000,
      maxLeadsPerMonth: 250,
    },
    features: ["Advanced AI", "Live chat handoff", "Basic analytics"],
    primaryCta: "Get Started",
    primaryHref: "/register",
    secondaryCta: "Try it free",
    secondaryHref: "/register",
  },
  {
    id: "PROFESSIONAL",
    name: "Professional",
    price: 79,
    description: "Advanced automation and insights for growing businesses.",
    limits: {
      maxChatbots: 10,
      maxConversationsPerMonth: 2000,
      maxMessagesPerConversation: 1000,
      maxAiResponsesPerMonth: 10000,
      maxLeadsPerMonth: 1000,
    },
    features: ["Premium AI", "Priority support", "Advanced reports", "Custom training"],
    popular: true,
    badge: "Most Popular",
    primaryCta: "Get Started",
    primaryHref: "/register",
    secondaryCta: "Try it free",
    secondaryHref: "/register",
  },
  {
    id: "ENTERPRISE",
    name: "Enterprise",
    price: 199,
    description: "Custom scale, security, and dedicated support for large teams.",
    limits: {
      maxChatbots: -1,
      maxConversationsPerMonth: -1,
      maxMessagesPerConversation: -1,
      maxAiResponsesPerMonth: -1,
      maxLeadsPerMonth: -1,
    },
    features: ["Custom AI model", "VIP support", "API access", "Custom integrations"],
    isCustom: true,
    primaryCta: "Contact us",
    primaryHref: "/contact",
    secondaryCta: "Learn more",
    secondaryHref: "/features",
  },
];

export default function PricingPlans({
  id = "pricing",
  className,
  showSectionHeader = true,
  compact = false,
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
    const source = [
      {
        key: "STARTER",
        defaults: DEFAULT_PLANS[0],
      },
      {
        key: "PROFESSIONAL",
        defaults: DEFAULT_PLANS[1],
      },
      {
        key: "ENTERPRISE",
        defaults: DEFAULT_PLANS[2],
      },
    ];

    return source.map(({ key, defaults }) => {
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
        {showSectionHeader && (
          <div className="w-full text-center mb-10 md:mb-12 space-y-5 max-w-4xl mx-auto">
            <div className="inline-flex items-center gap-2.5 px-4 py-2 rounded-full border border-brand-orange/50 bg-brand-orange/5">
              <CreditCard className="h-5 w-5 text-brand-orange" />
              <span className="text-sm font-semibold tracking-wider uppercase text-brand-amber-dark">
                Pricing
              </span>
            </div>
            <h2
              className={cn(
                "font-bold tracking-tight leading-tight text-gray-900",
                compact ? "text-3xl sm:text-4xl" : "text-3xl sm:text-4xl md:text-5xl"
              )}
            >
              Choose the best plan for your business
            </h2>
            <p className="text-lg text-gray-500 leading-relaxed">
              Flexible plans with transparent limits. Switch between monthly and yearly billing —
              save {YEARLY_DISCOUNT_PERCENT}% when you pay annually.
            </p>
          </div>
        )}

        {/* Monthly / Yearly switch */}
        <div className="flex flex-col sm:flex-row items-center justify-center gap-4 mb-10 md:mb-12 relative z-10">
          <div className="inline-flex items-center rounded-full border-2 border-gray-200 bg-white p-1 shadow-brand">
            <button
              type="button"
              onClick={() => setBillingCycle("monthly")}
              className={cn(
                "rounded-full px-6 py-2.5 text-sm font-semibold transition-all",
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
                "rounded-full px-6 py-2.5 text-sm font-semibold transition-all flex items-center gap-2",
                billingCycle === "yearly"
                  ? "bg-gradient-to-r from-brand-orange to-brand-amber-dark text-white shadow-[0_2px_8px_rgba(245,158,11,0.25)]"
                  : "text-gray-600 hover:text-brand-orange"
              )}
            >
              Yearly
              <span
                className={cn(
                  "text-[10px] font-bold uppercase tracking-wide px-2 py-0.5 rounded-full",
                  billingCycle === "yearly"
                    ? "bg-white/20 text-white"
                    : "bg-brand-emerald/10 text-brand-emerald"
                )}
              >
                Save {YEARLY_DISCOUNT_PERCENT}%
              </span>
            </button>
          </div>
          {billingCycle === "yearly" && (
            <p className="text-sm text-brand-emerald font-medium">
              Billed annually · {YEARLY_DISCOUNT_PERCENT}% off vs monthly
            </p>
          )}
        </div>

        <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-5 lg:gap-6 max-w-7xl mx-auto w-full">
          {plans.map((plan) => {
            const features = buildPlanFeatures(plan, trialSettings.enabled, trialSettings.days);
            const { price, original } = getDisplayPrice(plan.price, billingCycle);
            const isPopular = plan.popular;

            return (
              <div
                key={plan.id}
                className={cn(
                  "relative flex flex-col rounded-2xl border-2 bg-white shadow-brand transition-all duration-300 hover:shadow-brand-lg",
                  isPopular
                    ? "border-brand-orange/45 bg-gradient-to-b from-brand-orange/[0.05] to-white ring-1 ring-brand-orange/15"
                    : "border-gray-300 hover:border-brand-orange/35"
                )}
              >
                {(plan.badge || isPopular) && (
                  <div className="absolute -top-3 left-1/2 -translate-x-1/2 z-10">
                    <span className="inline-flex items-center rounded-full bg-gradient-to-r from-brand-orange to-brand-amber-dark px-4 py-1 text-[11px] font-bold uppercase tracking-wider text-white shadow-[0_2px_8px_rgba(245,158,11,0.3)]">
                      {plan.badge || "Most Popular"}
                    </span>
                  </div>
                )}

                <div className="p-6 sm:p-7 flex flex-col flex-1">
                  <div className="mb-5 pt-1">
                    <h3 className="text-xl font-bold text-gray-900 mb-4">{plan.name}</h3>

                    <div className="mb-1">
                      {plan.isCustom ? (
                        <span className="text-4xl sm:text-5xl font-bold text-gray-900">Custom</span>
                      ) : (
                        <div className="flex items-end gap-2 flex-wrap">
                          {original !== null && (
                            <span className="text-lg text-gray-400 line-through pb-1">
                              ${formatPrice(original)}
                            </span>
                          )}
                          <span className="text-4xl sm:text-5xl font-bold text-gray-900">
                            ${formatPrice(price)}
                          </span>
                        </div>
                      )}
                    </div>

                    {!plan.isCustom && (
                      <p className="text-sm text-gray-500">
                        per month
                        {billingCycle === "yearly" ? ", billed annually" : ""}
                      </p>
                    )}

                    {plan.description && (
                      <p className="mt-4 text-sm text-gray-500 leading-relaxed">{plan.description}</p>
                    )}
                  </div>

                  <div className="space-y-2.5 mb-6">
                    <Link href={plan.primaryHref} className="block">
                      <Button
                        variant="ghost"
                        className={cn(
                          "w-full h-11 rounded-full font-semibold text-sm transition-all hover:bg-transparent hover:opacity-95",
                          plan.isCustom
                            ? "bg-white text-brand-orange border-2 border-brand-orange hover:bg-brand-orange/5"
                            : "bg-gradient-to-r from-brand-orange to-brand-amber-dark text-white shadow-[0_4px_14px_rgba(245,158,11,0.2)]"
                        )}
                      >
                        {plan.primaryCta}
                      </Button>
                    </Link>
                    {plan.secondaryCta && plan.secondaryHref && (
                      <Link
                        href={plan.secondaryHref}
                        className="block text-center text-sm font-semibold text-brand-orange hover:text-brand-amber-dark transition-colors py-1"
                      >
                        {plan.secondaryCta}
                      </Link>
                    )}
                  </div>

                  <div className="border-t border-gray-200 pt-5 flex-1">
                    <ul className="space-y-3">
                      {features.map((feature) => (
                        <li key={feature} className="flex items-start gap-2.5">
                          <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-brand-amber/15">
                            <Check className="h-3 w-3 text-brand-amber-dark stroke-[3]" />
                          </span>
                          <span className="text-sm text-gray-600 leading-snug">{feature}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {trialSettings.enabled && (
          <p className="text-center text-sm text-gray-500 mt-8 max-w-2xl mx-auto">
            All plans include a {trialSettings.days}-day free trial. No credit card required to get
            started.
          </p>
        )}
      </div>
    </section>
  );
}
