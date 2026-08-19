"use client";

import { useState, useEffect, Suspense } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import {
  Check,
  Sparkles,
  ArrowRight,
} from "lucide-react";
import { siteConfig } from "@/lib/site-settings";
import SectionAmbientGlow from "@/components/section-ambient-glow";
import { cn } from "@/lib/utils";

interface SubscriptionPlan {
  price: number;
  features: string[];
  stripePriceId?: string;
  name?: string;
  description?: string;
  limits?: {
    maxChatbots?: number;
    maxConversationsPerMonth?: number;
    maxMessagesPerConversation?: number;
    maxAiResponsesPerMonth?: number;
    maxLeadsPerMonth?: number;
  };
}

interface PlansData {
  FREE?: SubscriptionPlan;
  STARTER?: SubscriptionPlan;
  PROFESSIONAL?: SubscriptionPlan;
  ENTERPRISE?: SubscriptionPlan;
}

function formatLimit(value: number | undefined | null): string | null {
  if (value === null || value === undefined) return null;
  if (value === -1) return "Unlimited";
  return value.toLocaleString("en-US");
}

function buildFeaturesList(plan: SubscriptionPlan | undefined): string[] {
  if (!plan) return [];
  const allFeatures: string[] = [];

  if (plan.limits) {
    const chatbotText = formatLimit(plan.limits.maxChatbots);
    if (chatbotText) {
      allFeatures.push(
        `${chatbotText === "Unlimited" ? "Unlimited" : chatbotText} Chatbot${chatbotText === "1" || chatbotText === "Unlimited" ? "" : "s"}`
      );
    }
    const convText = formatLimit(plan.limits.maxConversationsPerMonth);
    if (convText) {
      allFeatures.push(
        `${convText} Conversation${convText === "1" || convText === "Unlimited" ? "" : "s"}/month`
      );
    }
    const msgText = formatLimit(plan.limits.maxMessagesPerConversation);
    if (msgText) {
      allFeatures.push(
        `${msgText} Message${msgText === "1" || msgText === "Unlimited" ? "" : "s"}/conversation`
      );
    }
    const aiText = formatLimit(plan.limits.maxAiResponsesPerMonth);
    if (aiText) {
      allFeatures.push(
        `${aiText} AI Response${aiText === "1" || aiText === "Unlimited" ? "" : "s"}/month`
      );
    }
    const leadText = formatLimit(plan.limits.maxLeadsPerMonth);
    if (leadText) {
      allFeatures.push(
        `${leadText} Lead${leadText === "1" || leadText === "Unlimited" ? "" : "s"}/month`
      );
    }
  }

  allFeatures.push(...(plan.features || []));
  return allFeatures;
}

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
      const planData = displayPlans[selectedPlan as keyof PlansData];
      const price = planData?.price || 0;

      const token = localStorage.getItem("token");
      if (!token) {
        router.push("/login");
        return;
      }

      // Create a payment session with 10-minute expiry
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

      // Redirect to payment page with session token only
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
          <div className="h-10 w-10 animate-spin rounded-full border-4 border-brand-orange/30 border-t-brand-orange" />
          <p className="text-sm text-gray-500">Loading plans...</p>
        </div>
      </div>
    );
  }

  const displayPlans: PlansData = {
    FREE: { price: 0, features: ["1 Chatbot", "50 Conversations/month", "Basic AI"], limits: { maxChatbots: 1, maxConversationsPerMonth: 50, maxMessagesPerConversation: 100, maxAiResponsesPerMonth: 200, maxLeadsPerMonth: 25 } },
    STARTER: { price: 29, features: ["Advanced AI", "Live Support", "Basic Reports"], limits: { maxChatbots: 3, maxConversationsPerMonth: 500, maxMessagesPerConversation: 500, maxAiResponsesPerMonth: 2000, maxLeadsPerMonth: 250 } },
    PROFESSIONAL: { price: 79, features: ["Premium AI", "Priority Support", "Advanced Reports", "Custom Training"], limits: { maxChatbots: 10, maxConversationsPerMonth: 2000, maxMessagesPerConversation: 1000, maxAiResponsesPerMonth: 10000, maxLeadsPerMonth: 1000 } },
    ENTERPRISE: { price: 199, features: ["Custom AI Model", "VIP Support", "API Access", "Custom Integration"], limits: { maxChatbots: -1, maxConversationsPerMonth: -1, maxMessagesPerConversation: -1, maxAiResponsesPerMonth: -1, maxLeadsPerMonth: -1 } },
  };
  const planKeys = ["FREE", "STARTER", "PROFESSIONAL", "ENTERPRISE"] as const;

  const planMeta: Record<string, { badge: string | null; popular: boolean }> = {
    FREE: { badge: null, popular: false },
    STARTER: { badge: null, popular: false },
    PROFESSIONAL: { badge: "Most Popular", popular: true },
    ENTERPRISE: { badge: null, popular: false },
  };

  return (
    <div className="min-h-screen flex flex-col bg-background overflow-x-clip">
      {/* Hero Section */}
      <section className="relative section-zone-pricing pt-16 pb-6 md:pb-8 overflow-hidden">
        <SectionAmbientGlow primary="bg-brand-orange/12" secondary="bg-brand-amber/10" />
        <div className="container mx-auto px-4 relative z-10 text-center max-w-6xl">
          <div className={`transition-all duration-700 ${isVisible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-8"}`}>
            <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-brand-orange/50 bg-brand-orange/5 mb-6">
              <Sparkles className="h-3.5 w-3.5 text-brand-orange" />
              <span className="text-size-badge text-brand-amber-dark">Choose Your Plan</span>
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
        <div className="container mx-auto px-4 relative z-10 max-w-6xl">
          <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-5 lg:gap-6 max-w-7xl mx-auto w-full">
            {planKeys.map((key) => {
              const plan = displayPlans[key];
              if (!plan) return null;
              const meta = planMeta[key];
              const features = buildFeaturesList(plan);
              const isPopular = meta.popular;
              const isSelected = selectedPlan === key;
              return (
                <div
                  key={key}
                  className={cn(
                    "relative flex flex-col rounded-2xl border-2 bg-white shadow-brand transition-all duration-300 hover:shadow-brand-lg cursor-pointer",
                    isPopular ? "border-brand-orange/45 bg-gradient-to-b from-brand-orange/[0.05] to-white ring-1 ring-brand-orange/15" : "border-gray-200 hover:border-brand-orange/35",
                    isSelected && !isPopular && "border-brand-orange/45"
                  )}
                  onClick={() => setSelectedPlan(key)}
                >
                  {meta.badge && (
                    <div className="absolute -top-3 left-1/2 -translate-x-1/2 z-10">
                      <span className="inline-flex items-center rounded-full bg-gradient-to-r from-brand-orange to-brand-amber-dark px-4 py-1 text-[11px] font-bold uppercase tracking-wider text-white shadow-[0_2px_8px_rgba(245,158,11,0.3)]">
                        {meta.badge}
                      </span>
                    </div>
                  )}
                  <div className="p-5 sm:p-6 flex flex-col flex-1">
                    <div className="mb-4 pt-1">
                      <h3 className="text-sm font-bold text-gray-900 mb-3">
                        {plan.name || key.charAt(0) + key.slice(1).toLowerCase()}
                      </h3>
                      <div className="mb-1">
                        <div className="flex items-end gap-2 flex-wrap">
                          <span className="text-2xl sm:text-3xl font-bold tracking-tight text-gray-900">${plan.price}</span>
                        </div>
                      </div>
                      <p className="text-xs text-gray-500">per month</p>
                      {plan.description && (
                        <p className="mt-3 text-xs text-gray-500 leading-relaxed">{plan.description}</p>
                      )}
                    </div>
                    <div className="space-y-2 mb-5">
                      <Button
                        variant="ghost"
                        className={cn(
                          "w-full h-10 rounded-full font-semibold text-sm transition-all hover:bg-transparent hover:opacity-95",
                          isSelected ? "bg-gradient-to-r from-brand-orange to-brand-amber-dark text-white shadow-[0_4px_14px_rgba(245,158,11,0.2)]" : "bg-white text-brand-orange border-2 border-brand-orange/40 hover:bg-brand-orange/5"
                        )}
                      >
                        {isSelected ? "Selected" : "Select"}
                        {isSelected && <Check className="ml-1.5 h-4 w-4" />}
                      </Button>
                    </div>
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
        <div className="container mx-auto px-4 max-w-md">
          <div className="flex flex-col items-center text-center space-y-4">
            <p className="text-sm text-gray-500">
              You selected the <strong className="text-gray-900">{selectedPlan}</strong> plan — ${displayPlans[selectedPlan as keyof PlansData]?.price || 0}/month
            </p>
            <div className="w-full space-y-3">
              <Button
                size="lg"
                onClick={handleProceed}
                disabled={loading}
                className="w-full text-sm h-12 shadow-sm rounded-lg font-semibold bg-gradient-to-r from-brand-orange to-brand-amber-dark hover:opacity-90 text-white"
              >
                {loading ? (
                  <span className="flex items-center gap-2">
                    <div className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                    Creating session...
                  </span>
                ) : (
                  <span className="flex items-center gap-2">
                    Proceed to Payment
                    <ArrowRight className="h-4 w-4" />
                  </span>
                )}
              </Button>
              <p className="text-xs text-gray-400">
                Choose your payment method on the next page — Card, PayPal, or UPI
              </p>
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
          <div className="h-10 w-10 animate-spin rounded-full border-4 border-brand-orange/30 border-t-brand-orange" />
          <p className="text-sm text-gray-500">Loading...</p>
        </div>
      </div>
    }>
      <PlansContent />
    </Suspense>
  );
}
