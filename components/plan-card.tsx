"use client";

import Link from "next/link";
import { Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import {
  type BillingCycle,
  type PricingPlanConfig,
  buildPlanFeatures,
  formatPrice,
} from "@/lib/pricing-utils";

type PlanCardMode = "select" | "link" | "payment";

type PlanCardProps = {
  plan: PricingPlanConfig;
  mode?: PlanCardMode;
  isSelected?: boolean;
  onSelect?: () => void;
  /** Kept for compatibility; checkout bills monthly. */
  billingCycle?: BillingCycle;
  trialSettings?: { enabled: boolean; days: number };
  isCurrentPlan?: boolean;
  isActionDisabled?: boolean;
  isPaymentLoading?: boolean;
  paymentActionLabel?: string;
  onPaymentAction?: () => void;
  onStartTrial?: () => void;
  isTrialLoading?: boolean;
  children?: React.ReactNode;
  className?: string;
};

export function PlanPrice({ plan }: { plan: Pick<PricingPlanConfig, "price" | "isCustom"> }) {
  if (plan.price === 0) {
    return (
      <p className="flex items-baseline gap-1">
        <span className="text-3xl font-semibold tracking-tight">Free</span>
      </p>
    );
  }
  return (
    <p className="flex items-baseline gap-1">
      <span className="text-3xl font-semibold tracking-tight">₹{formatPrice(plan.price)}</span>
      <span className="text-sm text-muted-foreground">/ month</span>
    </p>
  );
}

export default function PlanCard({
  plan,
  mode = "link",
  isSelected,
  onSelect,
  trialSettings,
  isCurrentPlan,
  isActionDisabled = false,
  isPaymentLoading,
  paymentActionLabel,
  onPaymentAction,
  onStartTrial,
  isTrialLoading,
  children,
  className,
}: PlanCardProps) {
  const features = buildPlanFeatures(plan, trialSettings?.enabled ?? false, trialSettings?.days ?? 14);
  const highlighted = isCurrentPlan || (mode === "select" ? isSelected : plan.popular);

  return (
    <div
      onClick={mode === "select" ? onSelect : undefined}
      className={cn(
        "relative flex flex-col rounded-lg border bg-white p-5",
        highlighted ? "border-primary ring-1 ring-primary" : "border-border",
        mode === "select" && "cursor-pointer hover:border-primary/60",
        className
      )}
    >
      {highlighted ? (
        <span
          aria-hidden
          className="absolute inset-x-0 -top-px h-1 rounded-t-lg bg-primary"
        />
      ) : null}
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-base font-semibold">{plan.name}</h3>
        {isCurrentPlan ? (
          <span className="rounded bg-emerald-50 px-1.5 py-0.5 text-xs font-medium text-emerald-700">Current</span>
        ) : plan.badge || plan.popular ? (
          <span className="rounded bg-navy px-1.5 py-0.5 text-xs font-medium text-white">
            {plan.badge || "Popular"}
          </span>
        ) : null}
      </div>
      {plan.description ? <p className="mt-1 text-sm text-muted-foreground">{plan.description}</p> : null}

      <div className="mt-5">
        <PlanPrice plan={plan} />
      </div>

      <div className="mt-5">
        {mode === "link" && (
          <Button asChild variant={plan.popular ? "default" : "outline"} className="w-full">
            <Link href={plan.primaryHref}>{plan.primaryCta}</Link>
          </Button>
        )}

        {mode === "select" && (
          <Button variant={isSelected ? "default" : "outline"} className="w-full" type="button">
            {isSelected ? "Selected" : "Select plan"}
          </Button>
        )}

        {mode === "payment" && (
          <Button
            variant={isCurrentPlan || isActionDisabled ? "outline" : "default"}
            className="w-full"
            disabled={isCurrentPlan || isActionDisabled || isPaymentLoading}
            onClick={onPaymentAction}
          >
            {isCurrentPlan
              ? "Current plan"
              : isPaymentLoading
                ? "Processing…"
                : paymentActionLabel || (isActionDisabled ? "Unavailable" : `Upgrade to ${plan.name}`)}
          </Button>
        )}
        {trialSettings?.enabled && trialSettings.days > 0 && plan.price > 0 && !plan.isCustom ? (
          mode === "link" ? (
            <Button asChild variant="outline" className="mt-2 w-full">
              <Link href={`/plans?startTrial=${encodeURIComponent(plan.id)}`}>
                Start {trialSettings.days}-day free trial
              </Link>
            </Button>
          ) : onStartTrial ? (
            <Button
              type="button"
              variant="outline"
              className="mt-2 w-full"
              disabled={isTrialLoading}
              onClick={(event) => {
                event.stopPropagation();
                onStartTrial();
              }}
            >
              {isTrialLoading ? "Starting trial…" : `Start ${trialSettings.days}-day free trial`}
            </Button>
          ) : null
        ) : null}
        {children}
      </div>

      <ul className="mt-5 flex-1 space-y-2.5 border-t border-border pt-5">
        {features.map((feature) => (
          <li key={feature} className="flex items-start gap-2.5 text-sm">
            <span aria-hidden className="mt-0.5 grid h-4 w-4 shrink-0 place-items-center rounded-full bg-blue-50 text-blue-600 ring-1 ring-blue-100">
              <Check className="h-2.5 w-2.5" strokeWidth={3} />
            </span>
            <span className="text-muted-foreground">{feature}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
