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
  isActionDisabled?: boolean;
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
  isActionDisabled = false,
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
        "relative flex flex-col rounded-[6px] border bg-white card-floating transition-all duration-300",
        mode === "select" && "cursor-pointer",
        isCurrentPlan
          ? "border-emerald-500 border"
          : isPopular
          ? "border-primary border"
          : "border-slate-200/90 hover:border-[#2D4FD6]/50",
        isSelected && !isPopular && !isCurrentPlan && "border-primary border",
        className
      )}
      onClick={mode === "select" ? onSelect : undefined}
    >
      {/* Badge */}
      {isCurrentPlan ? (
        <div className="absolute -top-3 left-1/2 -translate-x-1/2 z-10">
          <span className="inline-flex items-center rounded-[6px] bg-emerald-600 px-3.5 py-0.5 text-xs font-bold uppercase tracking-wider text-white shadow-sm">
            Active Plan
          </span>
        </div>
      ) : (plan.badge || isPopular) && (
        <div className="absolute -top-3 left-1/2 -translate-x-1/2 z-10">
          <span className="inline-flex items-center rounded-[6px] bg-primary px-3.5 py-0.5 text-xs font-bold uppercase tracking-wider text-primary-foreground shadow-sm">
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
                  <h3 className="text-sm font-bold text-slate-900">
                    {plan.name || plan.id}
                  </h3>
                  <div className="flex items-baseline gap-1.5">
                    <span className="text-xs text-slate-400 line-through">
                      ₹{formatPrice(priceDisplay.original)}
                    </span>
                    <span className="text-xs text-slate-500">/ mo</span>
                  </div>
                </div>
                <div className="text-right">
                  <div className="flex items-baseline justify-end gap-1.5">
                    <span className="text-2xl font-bold text-slate-900">
                      ₹{formatPrice(Math.round(priceDisplay.price * 12))}
                    </span>
                    <span className="text-xs text-slate-500">/ year</span>
                  </div>
                  <span className="text-xs text-slate-500">
                    ₹{formatPrice(Math.round(priceDisplay.price))} / month
                  </span>
                </div>
              </>
            ) : (
              <div className="flex items-baseline justify-between">
                <h3 className="text-sm font-bold text-slate-900">
                  {plan.name || plan.id}
                </h3>
                <div className="flex items-baseline gap-1.5">
                  <span className="text-2xl font-bold text-slate-900">
                    ₹{formatPrice(priceDisplay.price)}
                  </span>
                  <span className="text-xs text-slate-500">/ mo</span>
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
                size="sm"
                className={cn(
                  "w-full h-9 rounded-[6px] text-xs font-semibold transition-all",
                  plan.isCustom
                    ? "bg-white text-slate-900 border border-slate-200 hover:bg-blue-50/80 hover:text-primary hover:border-primary/40 transition-colors"
                    : "bg-primary text-primary-foreground hover:bg-[#2D4FD6] shadow-sm"
                )}
              >
                {plan.primaryCta}
              </Button>
              {plan.secondaryCta && plan.secondaryHref && (
                <p className="block text-center text-xs font-semibold text-primary hover:text-[#2D4FD6] hover:underline transition-colors py-1">
                  {plan.secondaryCta}
                </p>
              )}
            </>
          )}

          {mode === "select" && (
            <Button
              size="sm"
              className={cn(
                "w-full h-9 rounded-[6px] text-xs font-semibold transition-all",
                isSelected
                  ? "bg-primary text-primary-foreground hover:bg-[#2D4FD6] shadow-sm"
                  : "bg-white text-slate-900 border border-slate-200 hover:bg-blue-50/80 hover:text-primary hover:border-primary/40 transition-colors"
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
                "w-full h-9 rounded-[6px] text-xs transition-all",
                isCurrentPlan
                  ? "bg-emerald-500/10 text-emerald-700 border border-emerald-500/30 cursor-default shadow-none font-semibold disabled:opacity-100"
                  : isActionDisabled
                  ? "bg-slate-100 text-slate-500 border border-slate-200 cursor-not-allowed shadow-none disabled:opacity-100"
                  : "bg-primary hover:bg-[#2D4FD6] text-primary-foreground font-semibold shadow-sm"
              )}
              disabled={isCurrentPlan || isActionDisabled || isPaymentLoading}
              onClick={onPaymentAction}
            >
              {isCurrentPlan ? (
                <span className="flex items-center justify-center gap-1.5">
                  <Check className="h-3.5 w-3.5 text-emerald-600 stroke-[2.5]" />
                  Active Plan
                </span>
              ) : isPaymentLoading ? (
                "Processing..."
              ) : (
                paymentActionLabel ||
                (isActionDisabled ? "Unavailable" : `Upgrade to ${plan.name}`)
              )}
            </Button>
          )}

          {children}
        </div>

        {/* Features */}
        <div className="border-t border-slate-100 pt-4 flex-1">
          <ul className="space-y-2">
            {features.map((feature, i) => (
              <li key={i} className="flex items-start gap-2">
                <span
                  className={cn(
                    "mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-[6px] transition-colors",
                    isCurrentPlan
                      ? "bg-emerald-500/15"
                      : "bg-primary/10"
                  )}
                >
                  <Check
                    className={cn(
                      "h-2.5 w-2.5 stroke-[3]",
                      isCurrentPlan
                        ? "text-emerald-600"
                        : "text-primary"
                    )}
                  />
                </span>
                <span className="text-xs text-slate-600 leading-snug">{feature}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
