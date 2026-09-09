"use client";

import { Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import {
  type BillingCycle,
  type PricingPlanConfig,
  buildPlanFeatures,
  formatPrice,
  getDisplayPrice,
} from "@/lib/pricing-utils";

type PlanCardMode = "select" | "link" | "payment";

type PlanCardProps = {
  plan: PricingPlanConfig;
  mode?: PlanCardMode;
  /** select mode */
  isSelected?: boolean;
  onSelect?: () => void;
  /** link mode */
  billingCycle?: BillingCycle;
  trialSettings?: { enabled: boolean; days: number };
  /** payment mode */
  isCurrentPlan?: boolean;
  isPaymentLoading?: boolean;
  paymentActionLabel?: string;
  onPaymentAction?: () => void;
  children?: React.ReactNode;
  className?: string;
};

export default function PlanCard({
  plan,
  mode = "link",
  isSelected,
  onSelect,
  billingCycle = "monthly",
  trialSettings,
  isCurrentPlan,
  isPaymentLoading,
  paymentActionLabel,
  onPaymentAction,
  children,
  className,
}: PlanCardProps) {
  const features =
    trialSettings
      ? buildPlanFeatures(plan, trialSettings.enabled, trialSettings.days)
      : buildPlanFeatures(plan, false, 14);

  const priceDisplay =
    mode === "link" && billingCycle
      ? getDisplayPrice(plan.price, billingCycle)
      : { price: plan.price, original: null };

  const isPopular = plan.popular;

  return (
    <div
      className={cn(
        "relative flex flex-col rounded-xl border-2 bg-card shadow-2xs transition-all duration-300",
        mode === "select" && "cursor-pointer hover:shadow-md",
        isCurrentPlan
          ? "border-emerald-500 ring-1 ring-emerald-500/30"
          : isPopular
          ? "border-primary/50 ring-1 ring-primary/20"
          : "border-border hover:border-primary/40",
        isSelected && !isPopular && !isCurrentPlan && "border-primary",
        className
      )}
      onClick={mode === "select" ? onSelect : undefined}
    >
      {/* Badge */}
      {isCurrentPlan ? (
        <div className="absolute -top-3 left-1/2 -translate-x-1/2 z-10">
          <span className="inline-flex items-center rounded-md bg-emerald-500 px-3.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white shadow-xs">
            Active Plan
          </span>
        </div>
      ) : (plan.badge || isPopular) && (
        <div className="absolute -top-3 left-1/2 -translate-x-1/2 z-10">
          <span className="inline-flex items-center rounded-md bg-primary px-3.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-primary-foreground shadow-xs">
            {plan.badge || "Most Popular"}
          </span>
        </div>
      )}

      <div className="p-5 sm:p-6 flex flex-col flex-1">
        {/* Name */}
        <div className="mb-4 pt-1">
          <div className="mb-3">
            {mode === "link" && billingCycle === "yearly" && priceDisplay.original !== null ? (
              <>
                <div className="flex items-baseline justify-between">
                  <h3 className="text-sm font-bold text-gray-900">
                    {plan.name || plan.id}
                  </h3>
                  <div className="flex items-baseline gap-1.5">
                    <span className="text-xs text-gray-400 line-through">
                      ₹{formatPrice(priceDisplay.original)}
                    </span>
                    <span className="text-xs text-gray-500">/ mo</span>
                  </div>
                </div>
                <div className="text-right">
                  <div className="flex items-baseline justify-end gap-1.5">
                    <span className="text-2xl font-bold text-gray-900">
                      ₹{formatPrice(Math.round(priceDisplay.price * 12))}
                    </span>
                    <span className="text-xs text-gray-500">/ year</span>
                  </div>
                  <span className="text-xs text-gray-500">
                    ₹{formatPrice(Math.round(priceDisplay.price))} / month
                  </span>
                </div>
              </>
            ) : (
              <div className="flex items-baseline justify-between">
                <h3 className="text-sm font-bold text-gray-900">
                  {plan.name || plan.id}
                </h3>
                <div className="flex items-baseline gap-1.5">
                  <span className="text-2xl font-bold text-gray-900">
                    ₹{formatPrice(priceDisplay.price)}
                  </span>
                  <span className="text-xs text-gray-500">/ mo</span>
                </div>
              </div>
            )}
          </div>

        </div>

        {/* CTA area */}
        <div className="space-y-2 mb-5">
          {mode === "link" && (
            <>
              <Button
                variant="ghost"
                size="sm"
                className={cn(
                  "w-full h-9 rounded-md text-xs font-semibold transition-all hover:bg-transparent hover:opacity-95",
                  plan.isCustom
                    ? "bg-white text-brand-blue border-2 border-brand-blue hover:bg-brand-blue/5"
                    : "bg-gradient-to-r from-brand-blue to-brand-blue-dark text-white shadow-[0_4px_14px_rgba(59,130,246,0.2)]"
                )}
              >
                {plan.primaryCta}
              </Button>
              {plan.secondaryCta && plan.secondaryHref && (
                <p className="block text-center text-xs font-semibold text-brand-blue hover:text-brand-blue-dark transition-colors py-1">
                  {plan.secondaryCta}
                </p>
              )}
            </>
          )}

          {mode === "select" && (
            <Button
              variant="ghost"
              size="sm"
              className={cn(
                "w-full h-9 rounded-md text-xs font-semibold transition-all hover:bg-transparent hover:opacity-95",
                isSelected
                  ? "bg-gradient-to-r from-brand-blue to-brand-blue-dark text-white shadow-[0_4px_14px_rgba(59,130,246,0.2)]"
                  : "bg-white text-brand-blue border-2 border-brand-blue/40 hover:bg-brand-blue/5"
              )}
            >
              {isSelected ? "Selected" : "Select"}
              {isSelected && <Check className="ml-1.5 h-4 w-4" />}
            </Button>
          )}

          {mode === "payment" && (
            <Button
              variant="ghost"
              size="sm"
              className={cn(
                "w-full h-9 rounded-md text-xs transition-all",
                isCurrentPlan
                  ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30 cursor-default shadow-none font-semibold disabled:opacity-100 hover:bg-emerald-500/10"
                  : "bg-primary hover:bg-primary/90 text-primary-foreground shadow-2xs font-bold"
              )}
              disabled={isCurrentPlan || isPaymentLoading}
              onClick={onPaymentAction}
            >
              {isCurrentPlan ? (
                <span className="flex items-center justify-center gap-1.5">
                  <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400 stroke-[2.5]" />
                  Active Plan
                </span>
              ) : isPaymentLoading ? (
                "Processing..."
              ) : (
                paymentActionLabel || `Upgrade to ${plan.name}`
              )}
            </Button>
          )}

          {children}
        </div>

        {/* Features */}
        <div className="border-t border-gray-200 pt-4 flex-1">
          <ul className="space-y-2">
            {features.map((feature, i) => (
              <li key={i} className="flex items-start gap-2">
                <span
                  className={cn(
                    "mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-md transition-colors",
                    isCurrentPlan
                      ? "bg-emerald-500/15"
                      : "bg-brand-blue/10"
                  )}
                >
                  <Check
                    className={cn(
                      "h-2.5 w-2.5 stroke-[3]",
                      isCurrentPlan
                        ? "text-emerald-600 dark:text-emerald-400"
                        : "text-brand-blue"
                    )}
                  />
                </span>
                <span className="text-xs text-gray-600 leading-snug">{feature}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}


