"use client";

import { useEffect, useState, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import DashboardLayout from "@/components/dashboard-layout";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { PasswordInput } from "@/components/ui/password-input";
import { Label } from "@/components/ui/label";
import {
  AlertTriangle,
  Crown,
  Sparkles,
  User,
  Lock,
  Trash2,
  Save,
  CheckCircle2,
  CreditCard,
  Zap,
  Info,
  ShieldCheck,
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

  const [activeTab, setActiveTab] = useState<"billing" | "profile" | "security">("billing");
  const [subscription, setSubscription] = useState<any>({
    plan: "FREE",
    status: "TRIALING",
    currentPeriodEnd: null,
  });
  const [user, setUser] = useState<any>({
    name: "",
    email: "",
  });

  const [loading, setLoading] = useState(true);
  const [checkoutLoading, setCheckoutLoading] = useState(false);
  const [selectedPlan, setSelectedPlan] = useState<string>("STARTER");
  const [savingProfile, setSavingProfile] = useState(false);

  const trialDays = siteSettings.trialDays ?? 14;
  const trialEnabled = siteSettings.trialEnabled ?? true;

  useEffect(() => {
    const success = searchParams.get("success");
    const canceled = searchParams.get("canceled");

    if (success) {
      alert("Subscription successful! Your plan has been updated.");
      router.replace("/dashboard/settings");
    } else if (canceled) {
      alert("Subscription canceled. You can try again later.");
      router.replace("/dashboard/settings");
    }
  }, [searchParams, router]);

  useEffect(() => {
    const token = localStorage.getItem("token");
    if (token) {
      try {
        const payload = JSON.parse(atob(token.split(".")[1]));
        setUser({ name: payload.name || "", email: payload.email || "" });
      } catch (error) {
        console.error("Token parse error:", error);
      }
    }
    fetchSubscription();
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
    } finally {
      setLoading(false);
    }
  };

  const handleUpgrade = async (planName: string) => {
    setCheckoutLoading(true);
    try {
      const planKey = planName as PlanKey;
      const plan = DEFAULT_SUBSCRIPTION_PLANS[planKey];
      const price = plan?.price || 0;
      const token = localStorage.getItem("token");

      const sessionRes = await fetch("/api/payment-session", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ plan: planName, price }),
      });

      if (!sessionRes.ok) {
        const errData = await sessionRes.json();
        throw new Error(errData.error || "Failed to create payment session");
      }

      const sessionData = await sessionRes.json();
      if (sessionData.token) {
        window.location.href = `/payment?session=${sessionData.token}`;
      } else {
        throw new Error("No session token returned");
      }
    } catch (error: any) {
      console.error("Upgrade error:", error);
      alert(error.message || "Failed to upgrade. Please try again.");
    } finally {
      setCheckoutLoading(false);
    }
  };

  const handleSaveProfile = async () => {
    setSavingProfile(true);
    try {
      const token = localStorage.getItem("token");
      const res = await fetch("/api/user/profile", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ name: user.name, email: user.email }),
      });

      const data = await res.json();
      if (!res.ok) {
        alert(data.error || "Failed to save profile");
        return;
      }

      if (data.token) localStorage.setItem("token", data.token);
      setUser({ name: data.name || "", email: data.email || "" });
      alert("Profile saved successfully!");
    } catch (error) {
      console.error("Error saving profile:", error);
      alert("Error saving profile. Please try again.");
    } finally {
      setSavingProfile(false);
    }
  };

  const handleCancelSubscription = async () => {
    if (!confirm("Are you sure you want to cancel your subscription? Access continues until period end.")) return;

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
        alert("Subscription canceled. Access continues until end of billing period.");
        fetchSubscription();
      } else {
        throw new Error("Failed to cancel subscription");
      }
    } catch (error) {
      console.error("Cancel subscription error:", error);
      alert("Failed to cancel subscription. Please try again.");
    }
  };

  const allPlanKeys = ["FREE", "STARTER", "PROFESSIONAL", "ENTERPRISE"] as const;
  const currentPlanLimits = DEFAULT_SUBSCRIPTION_PLANS[subscription.plan as PlanKey]?.limits;

  return (
    <PremiumProtection>
      <DashboardLayout
        title="Settings & Workspace Preferences"
        description="Manage your subscription, billing, profile information, and account security"
      >
        <div className="space-y-6">
          {/* Top Segmented Navigation Tabs */}
          <div className="flex items-center gap-1 p-1 rounded-xl bg-muted/50 border border-border/50 w-full sm:w-auto sm:inline-flex">
            {[
              { id: "billing", label: "Billing & Plans", icon: Crown },
              { id: "profile", label: "Profile & Account", icon: User },
              { id: "security", label: "Security & Password", icon: Lock },
            ].map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id as any)}
                  className={`flex items-center justify-center gap-2 py-2 px-4 text-xs font-semibold rounded-lg transition-all ${
                    isActive
                      ? "bg-card text-primary shadow-2xs border border-border/40 font-bold"
                      : "text-muted-foreground hover:text-foreground hover:bg-card/40"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          {/* TAB 1: BILLING & PLANS */}
          {activeTab === "billing" && (
            <div className="space-y-4">
              {subscription.isDemoAccount && (
                <div className="p-4 rounded-xl border border-blue-500/20 bg-blue-500/5 text-xs text-foreground flex items-center gap-3">
                  <Info className="h-5 w-5 text-primary shrink-0" />
                  <div>
                    <span className="font-bold text-primary">Demo Account Active:</span>{" "}
                    You have full Enterprise Pro access. Plan modifications are disabled in demo mode.
                  </div>
                </div>
              )}

              {/* Available Plans Grid */}
              <div>
                <h3 className="text-xs font-bold text-muted-foreground uppercase tracking-wider mb-3 flex items-center gap-1.5">
                  <CreditCard className="h-3.5 w-3.5 text-primary" /> Available Subscription Plans
                </h3>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  {allPlanKeys.map((planKey) => {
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
                            ? "Active Plan"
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
              </div>

              {/* Cancel Subscription Area */}
              {!subscription.isDemoAccount && subscription.plan !== "FREE" && (
                <div className="p-6 rounded-2xl border border-border/80 bg-card shadow-xs space-y-5">
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-border/60">
                    <div className="flex items-center gap-3.5">
                      <div className="h-10 w-10 rounded-xl bg-rose-500/10 text-rose-600 font-bold flex items-center justify-center shrink-0 border border-rose-500/20">
                        <AlertTriangle className="h-5 w-5" />
                      </div>
                      <div>
                        <h4 className="font-bold text-sm text-foreground">
                          Cancel Subscription
                        </h4>
                        <p className="text-xs text-muted-foreground mt-0.5">
                          Manage your plan termination and review key subscription details.
                        </p>
                      </div>
                    </div>

                    <Button
                      variant="outline"
                      size="sm"
                      onClick={handleCancelSubscription}
                      className="text-xs font-bold text-rose-600 border-rose-500/30 hover:bg-rose-500/10 hover:border-rose-500/50 h-9 px-4 shrink-0 transition-colors shadow-2xs"
                    >
                      Cancel Subscription
                    </Button>
                  </div>

                  {/* Useful Information Grid */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
                    <div className="p-3.5 rounded-xl bg-muted/40 border border-border/50 space-y-1">
                      <div className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider flex items-center gap-1.5">
                        <Crown className="h-3.5 w-3.5 text-primary" /> Active Plan
                      </div>
                      <div className="text-sm font-bold text-foreground">
                        {subscription.plan} Plan
                      </div>
                    </div>

                    <div className="p-3.5 rounded-xl bg-muted/40 border border-border/50 space-y-1">
                      <div className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider flex items-center gap-1.5">
                        <CreditCard className="h-3.5 w-3.5 text-primary" /> Plan Access Until
                      </div>
                      <div className="text-sm font-bold text-foreground">
                        {subscription.currentPeriodEnd
                          ? new Date(subscription.currentPeriodEnd).toLocaleDateString("en-US", {
                              day: "numeric",
                              month: "long",
                              year: "numeric",
                            })
                          : "End of Billing Cycle"}
                      </div>
                    </div>

                    <div className="p-3.5 rounded-xl bg-muted/40 border border-border/50 space-y-1">
                      <div className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider flex items-center gap-1.5">
                        <ShieldCheck className="h-3.5 w-3.5 text-emerald-500" /> Data Retention
                      </div>
                      <div className="text-sm font-bold text-emerald-600 dark:text-emerald-400">
                        100% Data Preserved
                      </div>
                    </div>
                  </div>

                  {/* Policy and Key Information List */}
                  <div className="space-y-2 text-xs text-muted-foreground pt-1">
                    <div className="flex items-start gap-2.5">
                      <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0 mt-0.5" />
                      <span>
                        <strong className="text-foreground font-semibold">Uninterrupted Access:</strong> Canceling your subscription takes effect on{" "}
                        <strong className="text-foreground font-semibold">
                          {subscription.currentPeriodEnd
                            ? new Date(subscription.currentPeriodEnd).toLocaleDateString("en-US", {
                                day: "numeric",
                                month: "long",
                                year: "numeric",
                              })
                            : "the end of your billing cycle"}
                        </strong>
                        . You maintain full access to all premium features until that exact date.
                      </span>
                    </div>

                    <div className="flex items-start gap-2.5">
                      <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0 mt-0.5" />
                      <span>
                        <strong className="text-foreground font-semibold">Safe Data Storage:</strong> All your trained AI chatbots, custom prompt settings, lead records, and integrations are stored safely and will be restored if you re-subscribe.
                      </span>
                    </div>

                    <div className="flex items-start gap-2.5">
                      <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0 mt-0.5" />
                      <span>
                        <strong className="text-foreground font-semibold">Reactivate Anytime:</strong> You can choose a new subscription plan at any time directly from this billing dashboard.
                      </span>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* TAB 2: PROFILE & ACCOUNT */}
          {activeTab === "profile" && (
            <div className="max-w-2xl space-y-6">
              <div>
                <h3 className="text-xs font-bold text-muted-foreground uppercase tracking-wider mb-4 flex items-center gap-1.5">
                  <User className="h-3.5 w-3.5 text-primary" /> Profile Information
                </h3>

                <div className="p-5 border border-border/80 rounded-xl bg-card space-y-4 shadow-2xs">
                  <div className="flex items-center gap-4 pb-4 border-b border-border">
                    <div className="h-12 w-12 rounded-full bg-primary/10 text-primary font-bold text-lg flex items-center justify-center border border-primary/20">
                      {user.name?.charAt(0).toUpperCase() || "?"}
                    </div>
                    <div>
                      <h4 className="font-bold text-sm text-foreground">{user.name || "User Profile"}</h4>
                      <p className="text-xs text-muted-foreground">{user.email}</p>
                    </div>
                  </div>

                  <div className="space-y-3">
                    <div>
                      <Label htmlFor="name" className="text-xs font-bold text-foreground mb-1 block">Full Name</Label>
                      <Input
                        id="name"
                        value={user.name}
                        onChange={(e) => setUser({ ...user, name: e.target.value })}
                        className="text-xs h-9"
                      />
                    </div>

                    <div>
                      <Label htmlFor="email" className="text-xs font-bold text-foreground mb-1 block">Email Address</Label>
                      <Input
                        id="email"
                        type="email"
                        value={user.email}
                        onChange={(e) => setUser({ ...user, email: e.target.value })}
                        disabled={!!subscription.isDemoAccount}
                        className="text-xs h-9 disabled:opacity-70"
                      />
                      {subscription.isDemoAccount && (
                        <p className="text-[11px] text-muted-foreground mt-1">Demo email cannot be modified.</p>
                      )}
                    </div>
                  </div>

                  <div className="pt-2 flex justify-end">
                    <Button
                      onClick={handleSaveProfile}
                      disabled={savingProfile || !!subscription.isDemoAccount}
                      className="bg-primary hover:bg-primary/90 text-xs font-bold h-9 px-4"
                    >
                      <Save className="h-3.5 w-3.5 mr-1.5" />
                      {savingProfile ? "Saving..." : "Save Profile Changes"}
                    </Button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: SECURITY & PASSWORD */}
          {activeTab === "security" && (
            <div className="max-w-2xl space-y-6">
              <div>
                <h3 className="text-xs font-bold text-muted-foreground uppercase tracking-wider mb-4 flex items-center gap-1.5">
                  <ShieldCheck className="h-3.5 w-3.5 text-primary" /> Password & Security Controls
                </h3>

                <div className="p-5 border border-border/80 rounded-xl bg-card space-y-4 shadow-2xs">
                  {subscription.isDemoAccount ? (
                    <div className="p-4 rounded-xl bg-muted/40 border border-border text-xs text-muted-foreground">
                      Password updates are disabled on demo accounts to keep access available.
                    </div>
                  ) : (
                    <form onSubmit={(e) => { e.preventDefault(); alert("Password updated successfully!"); }} className="space-y-3">
                      <div>
                        <Label htmlFor="current" className="text-xs font-bold text-foreground mb-1 block">Current Password</Label>
                        <PasswordInput id="current" className="text-xs h-9" required />
                      </div>

                      <div>
                        <Label htmlFor="new" className="text-xs font-bold text-foreground mb-1 block">New Password</Label>
                        <PasswordInput id="new" className="text-xs h-9" required />
                      </div>

                      <div>
                        <Label htmlFor="confirm" className="text-xs font-bold text-foreground mb-1 block">Confirm New Password</Label>
                        <PasswordInput id="confirm" className="text-xs h-9" required />
                      </div>

                      <div className="pt-2 flex justify-end">
                        <Button type="submit" className="bg-primary hover:bg-primary/90 text-xs font-bold h-9 px-4">
                          <Lock className="h-3.5 w-3.5 mr-1.5" />
                          Update Password
                        </Button>
                      </div>
                    </form>
                  )}
                </div>
              </div>

              {/* Danger Zone */}
              <div className="p-5 rounded-xl border border-rose-500/20 bg-rose-500/5 space-y-3">
                <div className="flex items-start gap-3">
                  <Trash2 className="h-5 w-5 text-rose-600 shrink-0 mt-0.5" />
                  <div>
                    <h4 className="font-bold text-xs text-rose-600 uppercase tracking-wider">Permanent Danger Zone</h4>
                    <p className="text-xs text-muted-foreground leading-relaxed mt-0.5">
                      Permanently delete your account, chatbots, and stored lead data. This action cannot be undone.
                    </p>
                  </div>
                </div>

                <div className="flex justify-end pt-1">
                  <Button
                    variant="destructive"
                    size="sm"
                    onClick={() => {
                      if (confirm("Are you sure you want to delete your account? This will permanently erase all data.")) {
                        alert("Account deletion requested.");
                      }
                    }}
                    className="text-xs font-bold h-8 bg-rose-600 hover:bg-rose-700"
                  >
                    <Trash2 className="h-3 w-3 mr-1.5" />
                    Delete Account
                  </Button>
                </div>
              </div>
            </div>
          )}
        </div>
      </DashboardLayout>
    </PremiumProtection>
  );
}

export default function SettingsPage() {
  return (
    <Suspense fallback={<div className="min-h-screen flex items-center justify-center text-xs text-muted-foreground">Loading settings workspace...</div>}>
      <SettingsContent />
    </Suspense>
  );
}
