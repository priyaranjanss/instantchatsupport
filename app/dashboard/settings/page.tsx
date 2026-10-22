"use client";

import { useEffect, useState, Suspense } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import DashboardLayout from "@/components/dashboard-layout";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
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
  Loader2,
} from "lucide-react";
import { PremiumProtection } from "@/components/route-protection";
import { useSiteSettings } from "@/components/site-settings-provider";
import {
  getEffectiveSubscriptionPlan,
  useSubscription,
} from "@/components/subscription-context";
import {
  DEFAULT_SUBSCRIPTION_PLANS,
  mergeSubscriptionPlans,
  type PlanKey,
  type SubscriptionPlansConfig,
} from "@/lib/subscription-plan-defaults";
import { type PricingPlanConfig } from "@/lib/pricing-utils";
import PlanCard from "@/components/plan-card";
import { safeHref } from "@/lib/utils";
import { clearSessionCache, fetchSession } from "@/lib/client-auth";
import { alertDialog, confirmDialog } from "@/components/ui/app-dialog";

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
  const { settings: siteSettings } = useSiteSettings();
  const { subscription, refreshSubscription } = useSubscription();

  const [activeTab, setActiveTab] = useState<"billing" | "profile">("billing");
  const [planCatalog, setPlanCatalog] = useState<SubscriptionPlansConfig>(
    DEFAULT_SUBSCRIPTION_PLANS
  );
  const [user, setUser] = useState<any>({
    name: "",
    email: "",
  });
  const [initialUser, setInitialUser] = useState<any>({
    name: "",
    email: "",
  });

  const [checkoutLoading, setCheckoutLoading] = useState(false);
  const [selectedPlan, setSelectedPlan] = useState<string>("STARTER");
  const [savingProfile, setSavingProfile] = useState(false);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [updatingPassword, setUpdatingPassword] = useState(false);
  const [deletingAccount, setDeletingAccount] = useState(false);

  const [billingForm, setBillingForm] = useState({ country: "", address: "", gstin: "", tradeName: "", billingState: "" });
  const [savingBilling, setSavingBilling] = useState(false);
  const [billingSaved, setBillingSaved] = useState(false);
  const [billingError, setBillingError] = useState<string | null>(null);

  const trialDays = siteSettings.trialDays ?? 14;
  const trialEnabled = siteSettings.trialEnabled ?? true;

  useEffect(() => {
    const fetchPlanCatalog = async () => {
      try {
        const response = await fetch("/api/subscription-plans");
        if (!response.ok) return;
        const data = await response.json();
        setPlanCatalog(mergeSubscriptionPlans(data.subscriptionPlans));
      } catch (error) {
        console.error("Error fetching subscription plan catalog:", error);
      }
    };

    void fetchPlanCatalog();
  }, []);

  useEffect(() => {
    let active = true;
    fetch("/api/payment-session/billing")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (active && data) {
          setBillingForm({
            country: data.country || "",
            address: data.address || "",
            gstin: data.gstin || "",
            tradeName: data.tradeName || "",
            billingState: data.billingState || "",
          });
        }
      })
      .catch(() => {});
    return () => { active = false; };
  }, []);

  const saveBillingDetails = async () => {
    setSavingBilling(true);
    setBillingError(null);
    setBillingSaved(false);
    try {
      const res = await fetch("/api/payment-session/billing", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          country: billingForm.country,
          address: billingForm.address,
          gstin: billingForm.gstin,
          tradeName: billingForm.tradeName,
          billingState: billingForm.billingState,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data?.error || "Failed to save billing details");
      setBillingForm((f) => ({ ...f, gstin: f.gstin.trim().toUpperCase() }));
      setBillingSaved(true);
      void refreshSubscription();
    } catch (err) {
      setBillingError(err instanceof Error ? err.message : "Failed to save billing details");
    } finally {
      setSavingBilling(false);
    }
  };

  useEffect(() => {
    const fetchUserProfile = async () => {
      try {
        const res = await fetch("/api/user/profile");
        if (res.ok) {
          const data = await res.json();
          const fetchedUser = { name: data.name || "", email: data.email || "" };
          setUser(fetchedUser);
          setInitialUser(fetchedUser);
        } else {
          const session = await fetchSession();
          if (session) {
            const fetchedUser = { name: session.name || "", email: session.email || "" };
            setUser(fetchedUser);
            setInitialUser(fetchedUser);
          }
        }
      } catch (error) {
        console.error("Error fetching user profile:", error);
      }
    };

    fetchUserProfile();
  }, []);

  const handleUpgrade = async (planName: string) => {
    setCheckoutLoading(true);
    try {
      const planKey = planName as PlanKey;
      const plan = planCatalog[planKey];
      if (plan?.isCustom) {
        window.location.href = safeHref(plan.primaryHref) || "/contact";
        return;
      }
      const price = plan?.price || 0;

      const sessionRes = await fetch("/api/payment-session", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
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
      void alertDialog({ title: "Something went wrong", description: error.message || "Failed to upgrade. Please try again.", tone: "error" });
    } finally {
      setCheckoutLoading(false);
    }
  };

  const handleSaveProfile = async () => {
    setSavingProfile(true);
    try {
      const res = await fetch("/api/user/profile", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ name: user.name, email: user.email }),
      });

      const data = await res.json();
      if (!res.ok) {
        void alertDialog({ title: "Something went wrong", description: data.error || "Failed to save profile", tone: "error" });
        return;
      }

      const updatedUser = { name: data.name || user.name, email: data.email || user.email };
      setUser(updatedUser);
      setInitialUser(updatedUser);
      window.dispatchEvent(new Event("user-profile-updated"));
      void alertDialog({ title: "Success", description: data.message || "Profile saved successfully!", tone: "success" });
    } catch (error) {
      console.error("Error saving profile:", error);
      void alertDialog({ title: "Something went wrong", description: "Error saving profile. Please try again.", tone: "error" });
    } finally {
      setSavingProfile(false);
    }
  };

  const hasProfileChanges =
    (user.name || "").trim() !== (initialUser.name || "").trim() ||
    (user.email || "").trim().toLowerCase() !== (initialUser.email || "").trim().toLowerCase();

  const hasPasswordChanges =
    Boolean(currentPassword) &&
    Boolean(newPassword) &&
    Boolean(confirmPassword) &&
    newPassword.length >= 8 &&
    newPassword === confirmPassword;

  const handleUpdatePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentPassword || !newPassword || !confirmPassword) {
      void alertDialog({ title: "Check your input", description: "Please fill in all password fields.", tone: "error" });
      return;
    }
    if (newPassword.length < 8) {
      void alertDialog({ title: "Check your input", description: "New password must be at least 8 characters long.", tone: "error" });
      return;
    }
    if (newPassword !== confirmPassword) {
      void alertDialog({ title: "Check your input", description: "New password and confirm password do not match.", tone: "error" });
      return;
    }

    setUpdatingPassword(true);
    try {
      const res = await fetch("/api/user/profile", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ currentPassword, newPassword }),
      });

      const data = await res.json();
      if (!res.ok) {
        void alertDialog({ title: "Something went wrong", description: data.error || "Failed to update password", tone: "error" });
        return;
      }

      void alertDialog({ title: "Success", description: "Password updated successfully!", tone: "success" });
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
    } catch (error) {
      console.error("Error updating password:", error);
      void alertDialog({ title: "Something went wrong", description: "Error updating password. Please try again.", tone: "error" });
    } finally {
      setUpdatingPassword(false);
    }
  };

  const handleDeleteAccount = async () => {
    const confirmed = await confirmDialog({
      title: "Delete your account?",
      description:
        "All your chatbots, leads, conversations, tickets and stored data will be permanently erased. This action cannot be undone.",
      confirmText: "Delete account",
      tone: "destructive",
    });
    if (!confirmed) return;

    setDeletingAccount(true);
    try {
      const res = await fetch("/api/user/profile", {
        method: "DELETE",
      });

      if (res.ok) {
        clearSessionCache();
        void alertDialog({
          title: "Account deleted",
          description: "Your account and all of its data have been permanently deleted.",
          tone: "success",
        });
        router.replace("/login");
      } else {
        const data = await res.json();
        throw new Error(data.error || "Failed to delete account");
      }
    } catch (error: any) {
      console.error("Delete account error:", error);
      void alertDialog({
        title: "Couldn't delete account",
        description: error.message || "Failed to delete account. Please try again.",
        tone: "error",
      });
    } finally {
      setDeletingAccount(false);
    }
  };

  const handleCancelSubscription = async () => {
    const confirmed = await confirmDialog({
      title: "Cancel subscription?",
      description: "Your access continues until the end of the current billing period.",
      confirmText: "Cancel subscription",
      cancelText: "Keep subscription",
      tone: "destructive",
    });
    if (!confirmed) return;

    try {
      const res = await fetch("/api/cancel-subscription", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
      });

      if (res.ok) {
        void alertDialog({ title: "Notice", description: "Subscription canceled. Access continues until end of billing period.", tone: "default" });
        await refreshSubscription();
      } else {
        throw new Error("Failed to cancel subscription");
      }
    } catch (error) {
      console.error("Cancel subscription error:", error);
      void alertDialog({ title: "Something went wrong", description: "Failed to cancel subscription. Please try again.", tone: "error" });
    }
  };

  const allPlanKeys = ["FREE", "STARTER", "PROFESSIONAL", "ENTERPRISE"] as const;
  const effectivePlan = getEffectiveSubscriptionPlan(subscription);
  const billingPlan = subscription.billingPlan || subscription.plan || "FREE";
  const hasPaidBillingPlan = billingPlan !== "FREE";

  return (
    <PremiumProtection>
      <DashboardLayout
        title="Settings & Workspace Preferences"
        description="Manage your subscription, billing, profile information, and account security"
      >
        <div className="space-y-6">
          {/* Top Segmented Navigation Tabs */}
          <div className="w-full border border-border/80 rounded-xl bg-card p-2 shadow-xs">
            <div className="flex items-center gap-2 overflow-x-auto">
              {[
                { id: "billing", label: "Billing & Plans", icon: Crown },
                { id: "profile", label: "Profile & Security", icon: User },
              ].map((tab) => {
                const Icon = tab.icon;
                const isActive = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id as any)}
                    className={`flex items-center gap-2.5 py-2 px-4 text-xs font-semibold rounded-lg transition-all shrink-0 ${
                      isActive
                        ? "bg-primary/10 text-primary shadow-2xs border border-primary/20 font-bold"
                        : "text-muted-foreground hover:text-foreground hover:bg-muted/40"
                    }`}
                  >
                    <Icon className={`h-4 w-4 ${isActive ? "text-primary" : "text-muted-foreground"}`} />
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* TAB 1: BILLING & PLANS */}
          {activeTab === "billing" && (
            <div className="space-y-4">

              {/* Available Plans Grid */}
              <div>
                <h3 className="text-xs font-bold text-muted-foreground uppercase tracking-wider mb-3 flex items-center gap-1.5">
                  <CreditCard className="h-3.5 w-3.5 text-primary" /> Available Subscription Plans
                </h3>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  {allPlanKeys.map((planKey) => {
                    const pricingPlan = toPricingPlanConfig(planKey, planCatalog[planKey]);
                    // Use the same effective state as the dashboard shell.
                    // Expired paid subscriptions resolve to the FREE fallback,
                    // so the header and the green plan card always agree.
                    const isCurrentPlan = effectivePlan === planKey;
                    const isFreeDowngrade = planKey === "FREE" && !isCurrentPlan;

                    return (
                      <PlanCard
                        key={planKey}
                        plan={pricingPlan}
                        mode="payment"
                        isCurrentPlan={isCurrentPlan}
                        isActionDisabled={isFreeDowngrade}
                        isPaymentLoading={checkoutLoading && selectedPlan === planKey}
                        trialSettings={{ enabled: trialEnabled, days: trialDays }}
                        paymentActionLabel={
                          isCurrentPlan
                            ? "Active Plan"
                            : isFreeDowngrade
                              ? "Downgrade unavailable"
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
              {hasPaidBillingPlan && (
                <div className="p-6 rounded-sm border border-border/80 bg-card shadow-xs space-y-5">
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-border/60">
                    <div className="flex items-center gap-3.5">
                      <div className="h-10 w-10 rounded-sm bg-rose-500/10 text-rose-600 font-bold flex items-center justify-center shrink-0 border border-rose-500/20">
                        <AlertTriangle className="h-5 w-5" />
                      </div>
                      <div>
                        <h4 className="font-bold text-sm text-foreground">
                          {subscription.hasAccess ? "Cancel Subscription" : "Previous Subscription"}
                        </h4>
                        <p className="text-xs text-muted-foreground mt-0.5">
                          {subscription.hasAccess
                            ? "Manage your plan termination and review key subscription details."
                            : "Your previous plan no longer grants access. Choose a plan above to reactivate your workspace."}
                        </p>
                      </div>
                    </div>

                    {subscription.hasAccess && subscription.status !== "CANCELED" && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={handleCancelSubscription}
                        className="text-xs font-bold text-rose-600 border-rose-500/30 hover:bg-rose-500/10 hover:border-rose-500/50 h-9 px-4 shrink-0 transition-colors shadow-2xs"
                      >
                        Cancel Subscription
                      </Button>
                    )}
                  </div>

                  {/* Useful Information Grid */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
                    <div className="p-3.5 rounded-xl bg-muted/40 border border-border/50 space-y-1">
                      <div className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider flex items-center gap-1.5">
                        <Crown className="h-3.5 w-3.5 text-primary" /> Current Plan
                      </div>
                      <div className="text-sm font-bold text-foreground">
                        {effectivePlan} Plan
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
                          : subscription.hasAccess
                            ? "End of Billing Cycle"
                            : "Access ended"}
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
                    {subscription.hasAccess && (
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
                    )}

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
              {/* GST & Billing Details */}
              <div className="p-6 rounded-sm border border-border/80 bg-card shadow-xs space-y-4">
                <div className="pb-3 border-b border-border/60">
                  <h4 className="font-bold text-sm text-foreground">GST &amp; Billing Details</h4>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    Used for future invoices. GST invoices are issued automatically for each charge.
                    {" "}<Link href="/dashboard/invoices" className="text-primary font-semibold hover:underline">View invoices</Link>.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div>
                    <Label className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider mb-1 block">Country *</Label>
                    <Input
                      value={billingForm.country}
                      onChange={(e) => setBillingForm({ ...billingForm, country: e.target.value })}
                      placeholder="India"
                      className="text-xs h-9"
                    />
                  </div>
                  <div>
                    <Label className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider mb-1 block">State</Label>
                    <Input
                      value={billingForm.billingState}
                      onChange={(e) => setBillingForm({ ...billingForm, billingState: e.target.value })}
                      placeholder="Maharashtra"
                      className="text-xs h-9"
                    />
                  </div>
                  <div>
                    <Label className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider mb-1 block">GSTIN (optional)</Label>
                    <Input
                      value={billingForm.gstin}
                      onChange={(e) => setBillingForm({ ...billingForm, gstin: e.target.value.toUpperCase() })}
                      placeholder="27ABCDE1234F1Z5"
                      maxLength={15}
                      className="text-xs h-9 font-mono"
                    />
                  </div>
                  <div>
                    <Label className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider mb-1 block">Trade / Business Name (optional)</Label>
                    <Input
                      value={billingForm.tradeName}
                      onChange={(e) => setBillingForm({ ...billingForm, tradeName: e.target.value })}
                      placeholder="Acme Pvt Ltd"
                      className="text-xs h-9"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <Label className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider mb-1 block">Billing Address</Label>
                    <Textarea
                      value={billingForm.address}
                      onChange={(e) => setBillingForm({ ...billingForm, address: e.target.value })}
                      placeholder="Street, city, PIN"
                      rows={2}
                      className="text-xs"
                    />
                  </div>
                </div>

                {billingError && <p className="text-xs text-red-600">{billingError}</p>}
                {billingSaved && (
                  <p className="text-xs text-emerald-600 flex items-center gap-1.5">
                    <CheckCircle2 className="h-3.5 w-3.5" /> Billing details saved.
                  </p>
                )}

                <div className="flex justify-end">
                  <Button
                    size="sm"
                    onClick={saveBillingDetails}
                    disabled={savingBilling || !billingForm.country.trim()}
                    className="text-xs h-9"
                  >
                    {savingBilling ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Save className="h-4 w-4 mr-2" />}
                    Save billing details
                  </Button>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: PROFILE & SECURITY (MERGED 2-COLUMN LAYOUT) */}
          {activeTab === "profile" && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 w-full items-start">
              {/* LEFT HALF: PROFILE INFORMATION */}
              <div className="space-y-4">
                <h3 className="text-xs font-bold text-muted-foreground uppercase tracking-wider flex items-center gap-1.5">
                  <User className="h-3.5 w-3.5 text-primary" /> Profile Information
                </h3>

                <div className="p-5 border border-border/80 rounded-xl bg-card space-y-4 shadow-2xs">
                  <div className="flex items-center justify-between pb-3.5 border-b border-border/60">
                    <div className="flex items-center gap-3">
                      <div className="h-8 w-8 rounded-lg bg-primary/10 text-primary font-bold text-xs flex items-center justify-center border border-primary/20 shrink-0">
                        {initialUser.name ? initialUser.name.charAt(0).toUpperCase() : <User className="h-4 w-4 text-primary" />}
                      </div>
                      <div>
                        <h4 className="font-bold text-xs text-foreground leading-tight">{initialUser.name || "Account Profile"}</h4>
                        <p className="text-[11px] text-muted-foreground mt-0.5">{initialUser.email || "No email provided"}</p>
                      </div>
                    </div>
                    <Badge variant="outline" className="text-[10px] font-semibold text-primary bg-primary/5 border-primary/20 px-2 py-0.5">
                      Active Account
                    </Badge>
                  </div>

                  <div className="space-y-3">
                    <div>
                      <Label htmlFor="name" className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider mb-1 block">Full Name</Label>
                      <Input
                        id="name"
                        value={user.name}
                        onChange={(e) => setUser({ ...user, name: e.target.value })}
                        className="text-xs h-9 bg-muted/20 focus-visible:bg-card"
                        placeholder="Enter your full name"
                      />
                    </div>

                    <div>
                      <Label htmlFor="email" className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider mb-1 block">Email Address</Label>
                      <Input
                        id="email"
                        type="email"
                        value={user.email}
                        onChange={(e) => setUser({ ...user, email: e.target.value })}
                        className="text-xs h-9 bg-muted/20 focus-visible:bg-card"
                        placeholder="Enter your email address"
                      />
                    </div>
                  </div>

                  <div className="pt-2 flex justify-end">
                    <Button
                      onClick={handleSaveProfile}
                      disabled={!hasProfileChanges || savingProfile}
                      className={`bg-primary text-primary-foreground text-xs font-bold h-9 px-4 shadow-2xs transition-all ${
                        hasProfileChanges
                          ? "opacity-100 hover:bg-primary/90 cursor-pointer"
                          : "opacity-45 cursor-not-allowed pointer-events-none"
                      }`}
                    >
                      <Save className="h-3.5 w-3.5 mr-1.5" />
                      {savingProfile ? "Saving..." : "Save Profile Changes"}
                    </Button>
                  </div>
                </div>
              </div>

              {/* RIGHT HALF: PASSWORD & SECURITY CONTROLS */}
              <div className="space-y-4">
                <h3 className="text-xs font-bold text-muted-foreground uppercase tracking-wider flex items-center gap-1.5">
                  <ShieldCheck className="h-3.5 w-3.5 text-primary" /> Password & Security Controls
                </h3>

                <div className="p-5 border border-border/80 rounded-xl bg-card space-y-4 shadow-2xs">
                  <div className="flex items-center justify-between pb-3.5 border-b border-border/60">
                    <div className="flex items-center gap-3">
                      <div className="h-8 w-8 rounded-lg bg-primary/10 text-primary font-bold text-xs flex items-center justify-center border border-primary/20 shrink-0">
                        <Lock className="h-4 w-4 text-primary" />
                      </div>
                      <div>
                        <h4 className="font-bold text-xs text-foreground leading-tight">Security Credentials</h4>
                        <p className="text-[11px] text-muted-foreground mt-0.5">Update password & account security</p>
                      </div>
                    </div>
                    <Badge variant="outline" className="text-[10px] font-semibold text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 border-emerald-500/20 px-2 py-0.5">
                      Secured
                    </Badge>
                  </div>

                  <form onSubmit={handleUpdatePassword} className="space-y-3">
                    <div>
                      <Label htmlFor="current" className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider mb-1 block">Current Password</Label>
                      <PasswordInput
                        id="current"
                        value={currentPassword}
                        onChange={(e) => setCurrentPassword(e.target.value)}
                        className="text-xs h-9 bg-muted/20 focus-visible:bg-card"
                        required
                      />
                    </div>

                    <div>
                      <Label htmlFor="new" className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider mb-1 block">New Password</Label>
                      <PasswordInput
                        id="new"
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                        className="text-xs h-9 bg-muted/20 focus-visible:bg-card"
                        required
                      />
                    </div>

                    <div>
                      <Label htmlFor="confirm" className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider mb-1 block">Confirm New Password</Label>
                      <PasswordInput
                        id="confirm"
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        className="text-xs h-9 bg-muted/20 focus-visible:bg-card"
                        required
                      />
                    </div>

                    <div className="pt-2 flex justify-end">
                      <Button
                        type="submit"
                        disabled={updatingPassword}
                        className="bg-primary hover:bg-primary/90 text-primary-foreground text-xs font-bold h-9 px-4 shadow-2xs"
                      >
                        <Lock className="h-3.5 w-3.5 mr-1.5" />
                        {updatingPassword ? "Updating..." : "Update Password"}
                      </Button>
                    </div>
                  </form>
                </div>

                {/* Danger Zone */}
                <div className="p-4 rounded-xl border border-rose-500/20 bg-rose-500/5 space-y-3">
                  <div className="flex items-start gap-3">
                    <div className="h-8 w-8 rounded-lg bg-rose-500/10 text-rose-600 flex items-center justify-center border border-rose-500/20 shrink-0">
                      <Trash2 className="h-4 w-4" />
                    </div>
                    <div>
                      <h4 className="font-bold text-xs text-rose-600 uppercase tracking-wider">Permanent Danger Zone</h4>
                      <p className="text-[11px] text-muted-foreground leading-relaxed mt-0.5">
                        Permanently delete your account, chatbots, and stored data.
                      </p>
                    </div>
                  </div>

                  <div className="flex justify-end pt-1">
                    <Button
                      variant="destructive"
                      size="sm"
                      onClick={handleDeleteAccount}
                      disabled={deletingAccount}
                      className="text-xs font-bold h-8 bg-rose-600 hover:bg-rose-700 px-3"
                    >
                      <Trash2 className="h-3 w-3 mr-1.5" />
                      {deletingAccount ? "Deleting..." : "Delete Account"}
                    </Button>
                  </div>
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
