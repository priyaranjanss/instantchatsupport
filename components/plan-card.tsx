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
        "relative flex flex-col rounded-2xl border-2 bg-white shadow-brand transition-all duration-300",
        mode === "select" && "cursor-pointer hover:shadow-brand-lg",
        isPopular
          ? "border-brand-orange/45 bg-gradient-to-b from-brand-orange/[0.05] to-white ring-1 ring-brand-orange/15"
          : "border-gray-300 hover:border-brand-orange/35",
        isSelected && !isPopular && "border-brand-orange/45",
        mode === "payment" && isCurrentPlan && "border-brand-blue/45",
        className
      )}
      onClick={mode === "select" ? onSelect : undefined}
    >
      {/* Badge */}
      {(plan.badge || isPopular) && (
        <div className="absolute -top-3 left-1/2 -translate-x-1/2 z-10">
          <span className="inline-flex items-center rounded-full bg-gradient-to-r from-brand-orange to-brand-amber-dark px-4 py-1 text-[11px] font-bold uppercase tracking-wider text-white shadow-[0_2px_8px_rgba(245,158,11,0.3)]">
            {plan.badge || "Most Popular"}
          </span>
        </div>
      )}

      <div className="p-5 sm:p-6 flex flex-col flex-1">
        {/* Name */}
        <div className="mb-4 pt-1">
          <h3 className="text-sm font-bold text-gray-900 mb-3">
            {plan.name || plan.id}
          </h3>

          {/* Price */}
          <div className="mb-1">
            {plan.isCustom ? (
              <span className="text-2xl text-gray-900">Custom</span>
            ) : (
              <div className="flex items-end gap-2 flex-wrap">
                {priceDisplay.original !== null && (
                  <span className="text-xs text-gray-400 line-through pb-1">
                    ${formatPrice(priceDisplay.original)}
                  </span>
                )}
                <span className="text-2xl text-gray-900">
                  ${formatPrice(priceDisplay.price)}
                </span>
              </div>
            )}
          </div>

          {!plan.isCustom && (
            <p className="text-xs text-gray-500">
              per month
              {mode === "link" && billingCycle === "yearly" ? ", billed annually" : ""}
              {mode === "payment" ? "/mo" : ""}
            </p>
          )}

          {plan.description && (
            <p className="mt-3 text-xs text-gray-500 leading-relaxed">
              {plan.description}
            </p>
          )}
        </div>

        {/* CTA area */}
        <div className="space-y-2 mb-5">
          {mode === "link" && (
            <>
              <Button
                variant="ghost"
                className={cn(
                  "w-full h-10 rounded-full font-semibold text-sm transition-all hover:bg-transparent hover:opacity-95",
                  plan.isCustom
                    ? "bg-white text-brand-orange border-2 border-brand-orange hover:bg-brand-orange/5"
                    : "bg-gradient-to-r from-brand-orange to-brand-amber-dark text-white shadow-[0_4px_14px_rgba(245,158,11,0.2)]"
                )}
              >
                {plan.primaryCta}
              </Button>
              {plan.secondaryCta && plan.secondaryHref && (
                <p className="block text-center text-xs font-semibold text-brand-orange hover:text-brand-amber-dark transition-colors py-1">
                  {plan.secondaryCta}
                </p>
              )}
            </>
          )}

          {mode === "select" && (
            <Button
              variant="ghost"
              className={cn(
                "w-full h-10 rounded-full font-semibold text-sm transition-all hover:bg-transparent hover:opacity-95",
                isSelected
                  ? "bg-gradient-to-r from-brand-orange to-brand-amber-dark text-white shadow-[0_4px_14px_rgba(245,158,11,0.2)]"
                  : "bg-white text-brand-orange border-2 border-brand-orange/40 hover:bg-brand-orange/5"
              )}
            >
              {isSelected ? "Selected" : "Select"}
              {isSelected && <Check className="ml-1.5 h-4 w-4" />}
            </Button>
          )}

          {mode === "payment" && (
            <Button
              variant="ghost"
              className={cn(
                "w-full h-10 rounded-full font-semibold text-sm transition-all hover:bg-transparent hover:opacity-95",
                isCurrentPlan
                  ? "bg-gray-100 text-gray-400 border-2 border-gray-200 cursor-not-allowed"
                  : "bg-gradient-to-r from-brand-orange to-brand-amber-dark text-white shadow-[0_4px_14px_rgba(245,158,11,0.2)]"
              )}
              disabled={isCurrentPlan || isPaymentLoading}
              onClick={onPaymentAction}
            >
              {isCurrentPlan
                ? "Current Plan"
                : isPaymentLoading
                  ? "Processing..."
                  : paymentActionLabel || `Upgrade to ${plan.name}`}
            </Button>
          )}

          {/* Custom content slot (e.g., PayPal buttons) */}
          {children}
        </div>

        {/* Features */}
        <div className="border-t border-gray-200 pt-4 flex-1">
          <ul className="space-y-2">
            {features.map((feature, i) => (
              <li key={i} className="flex items-start gap-2">
                <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-brand-amber/15">
                  <Check className="h-2.5 w-2.5 text-brand-amber-dark stroke-[3]" />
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
