"use client";

import { alertDialog } from "@/components/ui/app-dialog";

import { useState, useEffect, Suspense } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import AuthShell from "@/components/auth/auth-shell";
import {
  DEFAULT_SUBSCRIPTION_PLANS,
  mergeSubscriptionPlans,
  type PlanKey,
  type SubscriptionPlansConfig,
} from "@/lib/subscription-plan-defaults";
import { type PricingPlanConfig } from "@/lib/pricing-utils";
import PlanCard from "@/components/plan-card";
import { safeHref } from "@/lib/utils";
import { fetchSession } from "@/lib/client-auth";

function PlansContent() {
  const router = useRouter();
  const [trial, setTrial] = useState({ enabled: true, days: 14 });
  const [selectedPlan, setSelectedPlan] = useState<string>("STARTER");
  const [loading, setLoading] = useState(false);
  const [user, setUser] = useState<any>(null);
  const [planCatalog, setPlanCatalog] = useState<SubscriptionPlansConfig>(
    DEFAULT_SUBSCRIPTION_PLANS
  );

  useEffect(() => {
    let cancelled = false;
    fetchSession().then((session) => {
      if (cancelled) return;
      if (!session) {
        router.push("/login");
        return;
      }
      setUser(session);
      fetch("/api/subscription-plans", { credentials: "same-origin" })
        .then((response) => (response.ok ? response.json() : null))
        .then((data) => {
          if (data?.subscriptionPlans) {
            setPlanCatalog(mergeSubscriptionPlans(data.subscriptionPlans));
          }
        })
        .catch((error) => console.error("Plan catalog fetch error:", error));
    });
    fetch("/api/site-settings")
      .then((response) => (response.ok ? response.json() : null))
      .then((data) => {
        if (!cancelled && data) setTrial({ enabled: data.trialEnabled ?? true, days: data.trialDays ?? 14 });
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [router]);

  const handleProceed = async () => {
    setLoading(true);
    try {
      if (selectedPlan === "FREE") {
        const res = await fetch("/api/user/subscription/update", {
          method: "POST",
          credentials: "same-origin",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ plan: "FREE" }),
        });

        if (!res.ok) {
          const err = await res.json();
          throw new Error(err.error || "Failed to activate free plan");
        }

        router.push("/dashboard");
        return;
      }

      const planKey = selectedPlan as PlanKey;
      const planData = planCatalog[planKey];
      if (planData?.isCustom) {
        router.push(safeHref(planData.primaryHref) || "/contact");
        return;
      }
      const price = planData?.price || 0;

      const res = await fetch("/api/payment-session", {
        method: "POST",
        credentials: "same-origin",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ plan: selectedPlan, price }),
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || "Failed to create session");
      }

      const { token: sessionToken } = await res.json();
      router.push(`/payment?session=${sessionToken}`);
    } catch (error: any) {
      console.error("Error:", error);
      void alertDialog({ title: "Something went wrong", description: error.message || "Something went wrong. Please try again.", tone: "error" });
    } finally {
      setLoading(false);
    }
  };

  if (!user) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
      </div>
    );
  }

  const planKeys = ["FREE", "STARTER", "PROFESSIONAL", "ENTERPRISE"] as const;
  const selected = planCatalog[selectedPlan as PlanKey];

  return (
    <AuthShell
      wide
      title="Choose a plan for your workspace"
      description={
        trial.enabled
          ? `Paid plans start with a ${trial.days}-day free trial. You can change plans any time from Settings.`
          : "You can change plans any time from Settings."
      }
      aside={
        <div>
          <p className="text-3xl font-semibold leading-tight tracking-tight">Almost there.</p>
          <p className="mt-4 text-sm leading-6 text-white/70">
            Pick the plan that matches your monthly conversation volume. Limits are enforced per month and reset
            automatically.
          </p>
        </div>
      }
    >
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {planKeys.map((key) => {
          const plan = planCatalog[key];
          const pricingPlan: PricingPlanConfig = {
            id: key,
            name: plan.name || key,
            price: plan.price,
            description: plan.description || null,
            limits: plan.limits || null,
            features: plan.features || [],
            popular: plan.popular || false,
            badge: plan.badge || null,
            isCustom: plan.isCustom || false,
            primaryCta: plan.primaryCta || "Get started",
            primaryHref: plan.primaryHref || "/register",
            secondaryCta: plan.secondaryCta,
            secondaryHref: plan.secondaryHref,
          };
          return (
            <PlanCard
              key={key}
              plan={pricingPlan}
              mode="select"
              isSelected={selectedPlan === key}
              onSelect={() => setSelectedPlan(key)}
              trialSettings={trial}
            />
          );
        })}
      </div>
      <div className="mt-6 flex flex-col-reverse items-stretch justify-between gap-3 border-t border-border pt-6 sm:flex-row sm:items-center">
        <p className="text-sm text-muted-foreground">
          Selected: <span className="font-medium text-foreground">{selected?.name || selectedPlan}</span>
        </p>
        <Button onClick={handleProceed} disabled={loading}>
          {loading
            ? "Please wait…"
            : selectedPlan === "FREE"
              ? "Continue with Free"
              : selected?.isCustom
                ? "Contact sales"
                : "Continue to payment"}
        </Button>
      </div>
    </AuthShell>
  );
}

export default function PlansPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center">
          <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
        </div>
      }
    >
      <PlansContent />
    </Suspense>
  );
}
