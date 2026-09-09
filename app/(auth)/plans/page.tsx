"use client";

import { useState, useEffect, Suspense } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import {
  Sparkles,
  ArrowRight,
} from "lucide-react";
import { siteConfig } from "@/lib/site-settings";
import SectionAmbientGlow from "@/components/section-ambient-glow";
import { DEFAULT_SUBSCRIPTION_PLANS, type PlanKey } from "@/lib/subscription-plan-defaults";
import { type PricingPlanConfig } from "@/lib/pricing-utils";
import PlanCard from "@/components/plan-card";

function PlansContent() {
  const router = useRouter();
  const siteSettings = siteConfig;
  const [selectedPlan, setSelectedPlan] = useState<string>("STARTER");
  const [loading, setLoading] = useState(false);
  const [user, setUser] = useState<any>(null);

  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    setIsVisible(true);
  }, []);

  useEffect(() => {
    const token = localStorage.getItem("token");
    if (!token) {
      router.push("/login");
      return;
    }

    try {
      const payload = JSON.parse(atob(token.split(".")[1]));
      setUser(payload);
    } catch (error) {
      console.error("Token parse error:", error);
      router.push("/login");
    }
  }, [router]);

  const handleProceed = async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem("token");
      if (!token) {
        router.push("/login");
        return;
      }

      if (selectedPlan === "FREE") {
        const res = await fetch("/api/user/subscription/update", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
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
      const planData = DEFAULT_SUBSCRIPTION_PLANS[planKey];
      const price = planData?.price || 0;

      const res = await fetch("/api/payment-session", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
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
      alert(error.message || "Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="flex flex-col items-center gap-3">
          <svg className="h-10 w-10 animate-spin text-brand-orange" viewBox="0 0 50 50">
            <circle className="opacity-20" cx="25" cy="25" r="20" fill="none" stroke="currentColor" strokeWidth="4" />
            <circle className="opacity-90" cx="25" cy="25" r="20" fill="none" stroke="currentColor" strokeWidth="4" strokeDasharray="80" strokeDashoffset="60" strokeLinecap="round" />
          </svg>
          <p className="text-sm text-gray-500">Loading plans...</p>
        </div>
      </div>
    );
  }

  const planKeys = ["FREE", "STARTER", "PROFESSIONAL", "ENTERPRISE"] as const;

  return (
    <div className="min-h-screen flex flex-col bg-background overflow-x-clip">
      {/* Hero Section */}
      <section className="relative section-zone-pricing pt-16 pb-6 md:pb-8 overflow-hidden">
        <SectionAmbientGlow primary="bg-brand-orange/12" secondary="bg-brand-amber/10" />
        <div className="container mx-auto px-4 relative z-10 text-center max-w-7xl">
          <div className={`transition-all duration-700 ${isVisible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-8"}`}>
            <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-brand-orange/50 bg-brand-orange/5 mb-6">
              <Sparkles className="h-3.5 w-3.5 text-brand-orange" />
              <span className="text-[11px] text-brand-amber-dark">Choose Your Plan</span>
            </div>
            <h1 className="text-[1.5rem] sm:text-[1.875rem] md:text-[2.25rem] font-extrabold tracking-tight leading-[1.15] mb-5">
              Pick the perfect plan for your needs
            </h1>
            <p className="text-sm text-gray-500 leading-relaxed max-w-5xl mx-auto">
              Select the plan that best fits your needs. Scale as you grow.
              Every plan includes core chatbot features with clear usage limits.
            </p>
          </div>
        </div>
      </section>

      {/* Plans Grid — price cards */}
      <section className="relative pt-8 md:pt-10 pb-8 md:pb-12">
        <div className="container mx-auto px-4 relative z-10 max-w-7xl">
          <div className="grid md:grid-cols-2 xl:grid-cols-4 gap-5 lg:gap-6 w-full">
            {planKeys.map((key) => {
              const plan = DEFAULT_SUBSCRIPTION_PLANS[key];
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
                primaryCta: plan.primaryCta || "Get Started",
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
                  trialSettings={{ enabled: siteSettings.trialEnabled ?? true, days: siteSettings.trialDays ?? 14 }}
                />
              );
            })}
          </div>
          {siteSettings.trialEnabled && (
            <p className="text-center text-xs text-gray-500 mt-8 max-w-2xl mx-auto">
              All plans include a {siteSettings.trialDays ?? 14}-day free trial. No credit card required to get started.
            </p>
          )}
        </div>
      </section>

      {/* Proceed to Payment */}
      <section className="py-8 md:py-10">
        <div className="container mx-auto px-4 max-w-7xl">
          <div className="flex flex-col items-center text-center space-y-4">
            <div className="w-full space-y-3">
              <Button
                size="lg"
                onClick={handleProceed}
                disabled={loading}
                className="w-full text-sm h-12 shadow-sm rounded-md font-semibold bg-gradient-to-r from-brand-orange to-brand-amber-dark hover:opacity-90 text-white"
              >
                {loading ? (
                  <span className="flex items-center gap-2">
                    <div className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                    {selectedPlan === "FREE" ? "Activating..." : "Creating session..."}
                  </span>
                ) : (
                  <span className="flex items-center gap-2">
                    {selectedPlan === "FREE" ? "Get Started Free" : "Proceed to Payment"}
                    <ArrowRight className="h-4 w-4" />
                  </span>
                )}
              </Button>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

export default function PlansPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="flex flex-col items-center gap-3">
          <svg className="h-10 w-10 animate-spin text-brand-orange" viewBox="0 0 50 50">
            <circle className="opacity-20" cx="25" cy="25" r="20" fill="none" stroke="currentColor" strokeWidth="4" />
            <circle className="opacity-90" cx="25" cy="25" r="20" fill="none" stroke="currentColor" strokeWidth="4" strokeDasharray="80" strokeDashoffset="60" strokeLinecap="round" />
          </svg>
          <p className="text-sm text-gray-500">Loading...</p>
        </div>
      </div>
    }>
      <PlansContent />
    </Suspense>
  );
}

