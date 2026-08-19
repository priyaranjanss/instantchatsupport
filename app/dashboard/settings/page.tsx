"use client";

import { useEffect, useState, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import DashboardLayout from "@/components/dashboard-layout";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  AlertTriangle,
  Crown,
  Sparkles
} from "lucide-react";
import { PremiumProtection } from "@/components/route-protection";
import { useSiteSettings } from "@/components/site-settings-provider";
import { DEFAULT_SUBSCRIPTION_PLANS, type PlanKey } from "@/lib/subscription-plan-defaults";
import { type PricingPlanConfig } from "@/lib/pricing-utils";
import PlanCard from "@/components/plan-card";

function toPricingPlanConfig(key: PlanKey, plan: typeof DEFAULT_SUBSCRIPTION_PLANS[PlanKey]): PricingPlanConfig {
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

function SettingsContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { settings: siteSettings } = useSiteSettings();
  const [subscription, setSubscription] = useState<any>({
    plan: "FREE",
    status: "TRIALING",
    currentPeriodEnd: null,
  });
  const [loading, setLoading] = useState(true);
  const [checkoutLoading, setCheckoutLoading] = useState(false);
  const [selectedPlan, setSelectedPlan] = useState<string>("STARTER");
  const [globalPriceIds, setGlobalPriceIds] = useState<Record<string, string>>({});

  const trialDays = siteSettings.trialDays ?? 14;
  const trialEnabled = siteSettings.trialEnabled ?? true;

  useEffect(() => {
    const success = searchParams.get("success");
    const canceled = searchParams.get("canceled");
    const sessionId = searchParams.get("session_id");

    const verifyPayment = async (sessionId: string) => {
      try {
        const token = localStorage.getItem("token");
        const res = await fetch(`/api/stripe/verify-session?session_id=${sessionId}`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        const data = await res.json();
        if (res.ok && data.success) {
          alert("Subscription successful! Your plan has been updated.");
          router.replace("/dashboard/settings");
        } else {
          alert("Could not verify payment. Please contact support.");
        }
      } catch (error) {
        console.error("Payment verification error:", error);
        alert("Error verifying payment. Please contact support.");
      }
    };

    if (success) {
      if (sessionId) {
        verifyPayment(sessionId);
      } else {
        alert("Invalid payment verification. Missing session ID.");
        router.replace("/dashboard/settings");
      }
    } else if (canceled) {
      alert("Subscription canceled. You can try again later.");
      router.replace("/dashboard/settings");
    }
  }, [searchParams, router]);

  useEffect(() => {
    const fetchSubscription = async () => {
      try {
        const token = localStorage.getItem("token");
        const res = await fetch("/api/subscription-check", {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (res.ok) {
          const data = await res.json();
          setSubscription(data);
        }
      } catch (error) {
        console.error("Error fetching subscription:", error);
      } finally {
        setLoading(false);
      }
    };
    fetchSubscription();
  }, []);

  useEffect(() => {
    const fetchPriceIds = async () => {
      try {
        const token = localStorage.getItem("token");
        const res = await fetch("/api/dashboard/settings", {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (res.ok) {
          const data = await res.json();
          setGlobalPriceIds(data.stripePriceIds || {});
        }
      } catch (error) {
        console.error("Error fetching price IDs:", error);
      }
    };
    fetchPriceIds();
  }, []);

  const fetchSubscription = async () => {
    try {
      const token = localStorage.getItem("token");
      const res = await fetch("/api/subscription-check", {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const data = await res.json();
        setSubscription(data);
      }
    } catch (error) {
      console.error("Error fetching subscription:", error);
    }
  };

  const handleUpgrade = async (planName: string) => {
    setCheckoutLoading(true);
    try {
      const planKey = planName as PlanKey;
      const plan = DEFAULT_SUBSCRIPTION_PLANS[planKey];
      const price = plan?.price || 0;

      const token = localStorage.getItem("token");
      const res = await fetch("/api/upgrade", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ plan: planName, price, priceId: globalPriceIds[planName] }),
      });

      if (res.ok) {
        const data = await res.json();
        if (data.url) {
          window.location.href = data.url;
        } else {
          alert("Upgrade successful!");
          fetchSubscription();
        }
      } else {
        throw new Error("Upgrade failed");
      }
    } catch (error) {
      console.error("Upgrade error:", error);
      alert("Failed to upgrade. Please try again.");
    } finally {
      setCheckoutLoading(false);
    }
  };

  const handleCancelSubscription = async () => {
    try {
      const token = localStorage.getItem("token");
      const res = await fetch("/api/cancel-subscription", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
      });

      if (res.ok) {
        alert("Your subscription has been canceled. You will continue to have access until the end of your billing period.");
        fetchSubscription();
      } else {
        throw new Error("Failed to cancel subscription");
      }
    } catch (error) {
      console.error("Cancel subscription error:", error);
      alert("Failed to cancel subscription. Please try again.");
    }
  };

  const paidPlanKeys = ["STARTER", "PROFESSIONAL", "ENTERPRISE"] as const;

  const currentPlanLimits = DEFAULT_SUBSCRIPTION_PLANS[subscription.plan as PlanKey]?.limits;
  const currentPlanFeatures = currentPlanLimits
    ? [
        currentPlanLimits.maxChatbots !== undefined ? `${currentPlanLimits.maxChatbots === -1 ? "Unlimited" : currentPlanLimits.maxChatbots} Chatbot${currentPlanLimits.maxChatbots === 1 ? "" : "s"}` : null,
        currentPlanLimits.maxConversationsPerMonth !== undefined ? `${currentPlanLimits.maxConversationsPerMonth === -1 ? "Unlimited" : currentPlanLimits.maxConversationsPerMonth} Conversations/month` : null,
        currentPlanLimits.maxAiResponsesPerMonth !== undefined ? `${currentPlanLimits.maxAiResponsesPerMonth === -1 ? "Unlimited" : currentPlanLimits.maxAiResponsesPerMonth} AI Responses/month` : null,
      ].filter(Boolean).join(" • ")
    : "Free plan";

  return (
    <PremiumProtection>
      <DashboardLayout
        title="Settings"
        description="Manage your subscription and billing"
      >
        <div className="space-y-4">
          {subscription.isDemoAccount && (
              <div className="rounded-md border border-brand-blue/20 bg-brand-blue/5 px-4 py-3 text-sm text-gray-700">
                <span className="font-semibold text-brand-blue">Demo account.</span>{" "}
                You have full Pro access to explore the product. Billing cannot be changed so this demo stays available for everyone.
              </div>
            )}

            {/* Current Plan Overview */}
            <Card className="border-primary/30 bg-primary/5">
              <CardContent className="pt-6">
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-3 mb-2">
                      <Crown className="h-6 w-6 text-primary" />
                      <h3 className="text-xl font-bold">
                        {DEFAULT_SUBSCRIPTION_PLANS[subscription.plan as PlanKey]?.name || subscription.plan} Plan
                      </h3>
                      <Badge
                        variant="outline"
                        className={subscription.status === "ACTIVE" ? "border-transparent bg-green-200 text-green-800 font-medium" : ""}
                      >
                        {subscription.status}
                      </Badge>
                    </div>
                    <p className="text-xs text-muted-foreground">{currentPlanFeatures}</p>
                    {subscription.currentPeriodEnd && (
                      <p className="text-xs text-muted-foreground mt-2">
                        {subscription.status === "TRIALING" ? (
                          <>
                            <span className="font-semibold text-primary">
                              Trial ends: {new Date(subscription.currentPeriodEnd).toLocaleDateString()}
                            </span>{" "}
                            ({Math.ceil((new Date(subscription.currentPeriodEnd).getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24))} days remaining)
                          </>
                        ) : subscription.status === "CANCELED" ? (
                          `Subscription ends on ${new Date(subscription.currentPeriodEnd).toLocaleDateString()}`
                        ) : (
                          `Next billing date: ${new Date(subscription.currentPeriodEnd).toLocaleDateString()}`
                        )}
                      </p>
                    )}
                  </div>
                  {subscription.plan !== "ENTERPRISE" && (
                    <Button
                      disabled={checkoutLoading}
                      onClick={() => handleUpgrade("ENTERPRISE")}
                      className="bg-primary hover:opacity-90 shadow-lg"
                    >
                      <Sparkles className="mr-2 h-4 w-4" />
                      {checkoutLoading ? "Loading..." : "Upgrade Plan"}
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>

            {/* Pricing Plans */}
            <div className="grid md:grid-cols-3 gap-4">
              {paidPlanKeys.map((planKey) => {
                const pricingPlan = toPricingPlanConfig(planKey, DEFAULT_SUBSCRIPTION_PLANS[planKey]);
                const isCurrentPlan = subscription.plan === planKey;

                return (
                  <PlanCard
                    key={planKey}
                    plan={pricingPlan}
                    mode="payment"
                    isCurrentPlan={isCurrentPlan}
                    isPaymentLoading={checkoutLoading && selectedPlan === planKey}
                    trialSettings={{ enabled: trialEnabled, days: trialDays }}
                    paymentActionLabel={
                      isCurrentPlan
                        ? "Current Plan"
                        : `Upgrade to ${pricingPlan.name}`
                    }
                    onPaymentAction={() => {
                      setSelectedPlan(planKey);
                      if (!isCurrentPlan) {
                        handleUpgrade(planKey);
                      }
                    }}
                  />
                );
              })}
            </div>

            {/* Cancel Subscription */}
            {subscription.isDemoAccount ? (
              <Card className="border-brand-blue/20 bg-brand-blue/5">
                <CardContent className="pt-6">
                  <p className="text-sm text-gray-700">
                    Demo accounts keep Enterprise Pro access permanently. Billing and plan changes are disabled.
                  </p>
                </CardContent>
              </Card>
            ) : (
              subscription.plan !== "FREE" && (subscription.status === "ACTIVE" || subscription.status === "TRIALING") && (
                <Card className="border-red-200 bg-red-50/50">
                  <CardContent className="pt-6">
                    <div className="flex items-start gap-3">
                      <AlertTriangle className="h-5 w-5 text-red-600 flex-shrink-0 mt-0.5" />
                      <div className="flex-1">
                        <h4 className="font-semibold text-red-900 mb-1">Cancel Subscription</h4>
                        <p className="text-sm text-red-700 mb-3">
                          Your subscription will remain active until the end of your current billing period.
                        </p>
                        <Button variant="destructive" size="sm" onClick={handleCancelSubscription}>
                          Cancel Subscription
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              )
            )}
          </div>
        </DashboardLayout>
      </PremiumProtection>
    );
  }

export default function SettingsPage() {
  return (
    <Suspense fallback={<div className="min-h-screen flex items-center justify-center">Loading...</div>}>
      <SettingsContent />
    </Suspense>
  );
}
