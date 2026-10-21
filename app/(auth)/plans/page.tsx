"use client";

import { alertDialog } from "@/components/ui/app-dialog";

import Image from "next/image";
import { useState, useEffect, Suspense } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import {
  Sparkles,
  ArrowRight,
  Loader2,
  Lock,
  ShieldCheck,
} from "lucide-react";
import { siteConfig } from "@/lib/site-settings";
import {
  DEFAULT_SUBSCRIPTION_PLANS,
  mergeSubscriptionPlans,
  type PlanKey,
  type SubscriptionPlansConfig,
} from "@/lib/subscription-plan-defaults";
import { type PricingPlanConfig } from "@/lib/pricing-utils";
import PlanCard from "@/components/plan-card";

function PlansContent() {
  const router = useRouter();
  const siteSettings = siteConfig;
  const [selectedPlan, setSelectedPlan] = useState<string>("STARTER");
  const [loading, setLoading] = useState(false);
  const [user, setUser] = useState<any>(null);
  const [planCatalog, setPlanCatalog] = useState<SubscriptionPlansConfig>(
    DEFAULT_SUBSCRIPTION_PLANS
  );

  useEffect(() => {
    const token = localStorage.getItem("token");
    if (!token) {
      router.push("/login");
      return;
    }

    try {
      const payload = JSON.parse(atob(token.split(".")[1]));
      setUser(payload);
      fetch("/api/subscription-plans", {
        headers: { Authorization: `Bearer ${token}` },
      })
        .then((response) => (response.ok ? response.json() : null))
        .then((data) => {
          if (data?.subscriptionPlans) {
            setPlanCatalog(mergeSubscriptionPlans(data.subscriptionPlans));
          }
        })
        .catch((error) => console.error("Plan catalog fetch error:", error));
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
       const planData = planCatalog[planKey];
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
      void alertDialog({ title: "Something went wrong", description: error.message || "Something went wrong. Please try again.", tone: "error" });
    } finally {
      setLoading(false);
    }
  };

  if (!user) {
    return (
      <div className="min-h-screen bg-surface-deep flex items-center justify-center text-white">
        <Loader2 className="h-8 w-8 animate-spin text-[#436CF4]" />
      </div>
    );
  }

  const planKeys = ["FREE", "STARTER", "PROFESSIONAL", "ENTERPRISE"] as const;

  return (
    <div className="min-h-screen bg-surface-deep flex flex-col justify-between p-4 sm:p-6 md:p-10 relative overflow-hidden text-white">
      {/* Wave Background Overlay */}
      <div className="absolute inset-0 pointer-events-none opacity-10" aria-hidden>
        <svg className="w-full h-full" viewBox="0 0 800 800" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M-100 180 C 250 80, 450 380, 950 180" stroke="#FFFFFF" strokeWidth="1.5" />
          <path d="M-100 480 C 350 380, 550 680, 950 480" stroke="#FFFFFF" strokeWidth="1.5" />
        </svg>
      </div>

      {/* Radial Glow */}
      <div className="absolute -top-24 -left-24 w-96 h-96 bg-[#436CF4]/15 rounded-full blur-3xl pointer-events-none" aria-hidden />
      <div className="absolute -bottom-24 -right-24 w-96 h-96 bg-[#436CF4]/10 rounded-full blur-3xl pointer-events-none" aria-hidden />

      {/* Top Header Bar */}
      <div className="relative z-10 flex items-center justify-center pt-2 sm:pt-4">
        <Link href="/" className="flex items-center gap-2.5 text-lg sm:text-xl font-bold tracking-tight text-white hover:opacity-90 transition-opacity text-center">
          <Image
            src="/icon.svg"
            alt="ICS"
            width={28}
            height={28}
            className="h-7 w-7 object-contain rounded-md invert"
          />
          <span>ICS - Instant Chat Support</span>
        </Link>
      </div>

      {/* Main Content Area */}
      <div className="w-full max-w-7xl mx-auto my-auto relative z-10 space-y-8 py-8">
        {/* Header Badge & Hero Section */}
        <div className="text-center space-y-3 max-w-3xl mx-auto">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-[6px] bg-primary/10 border border-primary/20 text-[#60A5FA] w-fit mx-auto">
            <Sparkles className="h-3.5 w-3.5" />
            <span className="text-[11px] font-semibold uppercase tracking-wider">SUBSCRIPTION PLANS</span>
          </div>
          <h1 className="text-2xl sm:text-3xl md:text-4xl font-extrabold tracking-tight text-white">
            Choose the Ideal Plan for Your Growth
          </h1>
          <p className="text-xs sm:text-sm text-slate-300 leading-relaxed max-w-2xl mx-auto">
            Scale your AI chatbot capabilities with flexible pricing options. Every plan includes core chatbot deployment, custom knowledge base training, and live support routing.
          </p>
        </div>

        {/* Plans Grid */}
        <div className="grid md:grid-cols-2 xl:grid-cols-4 gap-5 lg:gap-6 w-full">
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

        {/* Trial note */}
        {siteSettings.trialEnabled && (
          <p className="text-center text-xs text-slate-300 flex items-center justify-center gap-1.5">
            <ShieldCheck className="h-4 w-4 text-emerald-400 shrink-0" />
            All plans include a {siteSettings.trialDays ?? 14}-day free trial. No credit card required to start.
          </p>
        )}

        {/* Proceed Action Container */}
        <div className="max-w-md mx-auto pt-2">
          <Button
            size="lg"
            onClick={handleProceed}
            disabled={loading}
            className="w-full h-11 text-sm font-semibold rounded-[6px] bg-primary text-white hover:bg-[#2D4FD6] shadow-md transition-all flex items-center justify-center gap-2 group"
          >
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                {selectedPlan === "FREE" ? "Activating Plan..." : "Creating Checkout Session..."}
              </>
            ) : (
              <>
                {selectedPlan === "FREE" ? "Activate Free Plan Now" : `Proceed to Payment (${selectedPlan})`}
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
              </>
            )}
          </Button>
        </div>
      </div>

      {/* Bottom Footer */}
      <div className="relative z-10 pt-4 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-white/60">
        <span>&copy; {new Date().getFullYear()} ICS. All rights reserved.</span>
        <span className="inline-flex items-center gap-1.5 text-white/80">
          <Lock className="h-3.5 w-3.5 text-emerald-400" />
          256-bit Encrypted Session
        </span>
      </div>
    </div>
  );
}

export default function PlansPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-surface-deep flex items-center justify-center text-white">
          <Loader2 className="h-8 w-8 animate-spin text-[#436CF4]" />
        </div>
      }
    >
      <PlansContent />
    </Suspense>
  );
}
