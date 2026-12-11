"use client";

import { useEffect, useState, Suspense } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import DashboardLayout from "@/components/dashboard-layout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { PasswordInput } from "@/components/ui/password-input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Field, Panel, toTitle } from "@/components/console/page";
import { INDIAN_STATES, countryNames, validateBillingAddress } from "@/lib/billing-address";
import { cn } from "@/lib/utils";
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
  const [trialPlan, setTrialPlan] = useState<string | null>(null);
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
    const place = validateBillingAddress(billingForm);
    if ("error" in place) {
      setBillingError(place.error || "Check the billing address");
      setBillingSaved(false);
      return;
    }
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

  const startTrial = async (planName: string) => {
    setTrialPlan(planName);
    try {
      const res = await fetch("/api/user/subscription/start-trial", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ plan: planName }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || "Could not start the free trial");
      }
      await refreshSubscription();
      void alertDialog({
        title: "Trial started",
        description: `Your ${trialDays}-day trial is active. No card was charged.`,
        tone: "default",
      });
    } catch (error: any) {
      void alertDialog({
        title: "Trial unavailable",
        description: error.message || "Could not start the free trial.",
        tone: "error",
      });
    } finally {
      setTrialPlan(null);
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

  const [deleteConfirm, setDeleteConfirm] = useState("");

  const handleDeleteAccount = async () => {
    if (!user.email || deleteConfirm.trim().toLowerCase() !== user.email.toLowerCase()) {
      void alertDialog({
        title: "Type your email",
        description: "Enter the email address on this account to confirm.",
        tone: "error",
      });
      return;
    }
    const confirmed = await confirmDialog({
      title: "Schedule account deletion?",
      description:
        "You will be signed out now. Chatbots, leads, conversations, tickets and other stored data are erased 30 days later, which matches the privacy policy. Contact support before that date if this was a mistake.",
      confirmText: "Schedule deletion",
      tone: "destructive",
    });
    if (!confirmed) return;

    setDeletingAccount(true);
    try {
      const res = await fetch("/api/user/profile", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ confirm: deleteConfirm.trim() }),
      });

      if (res.ok) {
        const data = await res.json().catch(() => ({}));
        const when = data.deletionScheduledAt
          ? new Date(data.deletionScheduledAt).toLocaleDateString("en-IN", { dateStyle: "long" })
          : "30 days from today";
        clearSessionCache();
        void alertDialog({
          title: "Deletion scheduled",
          description: `Your account is closed. We erase the data on ${when}.`,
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
    // One click, no retention maze: show what comes back, then cancel.
    let refundPaise = 0;
    let refundText = "";
    try {
      const preview = await fetch("/api/cancel-subscription", { cache: "no-store" });
      if (preview.ok) {
        const data = await preview.json();
        refundPaise = Number(data.refundPaise) || 0;
        refundText = data.refundText || "";
      }
    } catch {
      // The cancel itself still works without the preview.
    }

    const untilText = subscription.currentPeriodEnd
      ? new Date(subscription.currentPeriodEnd).toLocaleDateString(undefined, { day: "numeric", month: "long", year: "numeric" })
      : null;
    let mode: "refund_now" | "period_end" = "period_end";
    if (refundPaise > 0) {
      const refundNow = await confirmDialog({
        title: "Cancel your plan?",
        description: `Your plan ends today and ${refundText} for the unused days goes back to the card or UPI account you paid with. You will not be charged again.${untilText ? ` If you'd rather keep using it until ${untilText} with no refund, choose "Keep it until then".` : ""}`,
        confirmText: `Cancel and refund ${refundText}`,
        cancelText: untilText ? "Keep it until then" : "Keep my plan",
        tone: "destructive",
      });
      if (refundNow) {
        mode = "refund_now";
      } else {
        if (!untilText) return;
        const atEnd = await confirmDialog({
          title: "Cancel at the end of the period?",
          description: `Your plan stays active until ${untilText}, then ends. No refund, and you will not be charged again.`,
          confirmText: "Cancel at period end",
          cancelText: "Keep my plan",
          tone: "destructive",
        });
        if (!atEnd) return;
      }
    } else {
      const confirmed = await confirmDialog({
        title: "Cancel your plan?",
        description: untilText
          ? `Your plan stays active until ${untilText}, then ends. You will not be charged again.`
          : "Your plan ends. You will not be charged again.",
        confirmText: "Cancel plan",
        cancelText: "Keep my plan",
        tone: "destructive",
      });
      if (!confirmed) return;
    }

    try {
      const res = await fetch("/api/cancel-subscription", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ mode }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Failed to cancel subscription");

      const sent = Number(data.refundedPaise) || 0;
      const pending = Number(data.pendingRefundPaise) || 0;
      const description =
        mode === "refund_now"
          ? pending > 0
            ? `Your plan has ended. Part of the refund (${data.refundText}) could not be sent automatically. Our team has been alerted and will send it. You'll get an email.`
            : sent > 0
              ? `Your plan has ended and ${data.refundText} is on its way back to you. Banks usually show it within 5 to 7 working days. We've emailed you the details.`
              : "Your plan has ended. You will not be charged again."
          : `Cancelled. Your plan stays active until ${untilText ?? "the end of the period"}.`;
      void alertDialog({ title: "Plan cancelled", description, tone: "default" });
      await refreshSubscription();
    } catch (error) {
      console.error("Cancel subscription error:", error);
      void alertDialog({ title: "Something went wrong", description: "Failed to cancel subscription. Please try again.", tone: "error" });
    }
  };

  const allPlanKeys = ["FREE", "STARTER", "PROFESSIONAL", "ENTERPRISE"] as const;
  const effectivePlan = getEffectiveSubscriptionPlan(subscription);
  const billingPlan = subscription.billingPlan || subscription.plan || "FREE";
  const hasPaidBillingPlan = billingPlan !== "FREE";

  const accessUntil = subscription.currentPeriodEnd
    ? new Date(subscription.currentPeriodEnd).toLocaleDateString(undefined, { day: "numeric", month: "long", year: "numeric" })
    : null;
  const canStartTrial =
    trialEnabled && trialDays > 0 && !subscription.trialUsed && !(subscription.hasAccess && effectivePlan !== "FREE");

  return (
    <PremiumProtection>
      <DashboardLayout title="Settings" description="Your plan, billing details and account.">
        <Tabs value={activeTab} onValueChange={(value) => setActiveTab(value as "billing" | "profile")}>
          <TabsList>
            <TabsTrigger value="billing">Plan &amp; billing</TabsTrigger>
            <TabsTrigger value="profile">Profile &amp; security</TabsTrigger>
          </TabsList>

          <TabsContent value="billing" className="space-y-4">
            <section className="overflow-hidden rounded-xl bg-navy text-white">
              <div className="flex flex-col gap-5 p-5 sm:flex-row sm:items-start sm:justify-between">
                <div>
                  <p className="text-xs font-medium uppercase tracking-[0.08em] text-white/55">Current plan</p>
                  <p className="mt-1.5 flex items-center gap-2 text-2xl font-semibold tracking-tight">
                    {toTitle(effectivePlan)}
                    {subscription.isTrial ? (
                      <span className="rounded-full bg-primary-yellow px-2 py-0.5 text-xs font-semibold text-navy">Trial</span>
                    ) : null}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  {subscription.isTrial ? (
                    <Button size="sm" onClick={() => handleUpgrade(effectivePlan)} disabled={checkoutLoading}>
                      {checkoutLoading ? "Please wait…" : "Subscribe now"}
                    </Button>
                  ) : null}
                  {subscription.hasAccess && hasPaidBillingPlan && subscription.status !== "CANCELED" ? (
                    <Button variant="outline-dark" size="sm" onClick={handleCancelSubscription}>
                      Cancel plan
                    </Button>
                  ) : null}
                </div>
              </div>
              <dl className="grid border-t border-white/10 sm:grid-cols-2">
                <div className="px-5 py-3.5">
                  <dt className="text-xs text-white/55">Status</dt>
                  <dd className="mt-1 flex items-center gap-2 text-sm font-medium">
                    <span
                      aria-hidden
                      className={cn(
                        "h-2 w-2 rounded-full",
                        !subscription.hasAccess ? "bg-white/40" : subscription.status === "CANCELED" ? "bg-primary-yellow" : "bg-emerald-400"
                      )}
                    />
                    {subscription.isTrial
                      ? "Trial"
                      : subscription.hasAccess
                        ? subscription.status === "CANCELED"
                          ? "Cancels at period end"
                          : "Active"
                        : "No access"}
                  </dd>
                </div>
                <div className="border-t border-white/10 px-5 py-3.5 sm:border-l sm:border-t-0">
                  <dt className="text-xs text-white/55">
                    {subscription.isTrial
                      ? "Trial ends"
                      : !hasPaidBillingPlan
                        ? "Billing period"
                        : subscription.hasAccess
                          ? "Access until"
                          : "Access ended"}
                  </dt>
                  <dd className="mt-1 text-sm font-medium">
                    {!hasPaidBillingPlan && !subscription.isTrial
                      ? "Free, no expiry"
                      : accessUntil ?? (subscription.hasAccess ? "End of billing cycle" : "—")}
                  </dd>
                </div>
              </dl>
              {hasPaidBillingPlan ? (
                <p className="border-t border-white/10 px-5 py-3 text-xs leading-5 text-white/65">
                  {subscription.hasAccess
                    ? "Cancelling keeps full access until the date above. Your chatbots, knowledge and leads are always kept, and you can pick a plan again at any time."
                    : "Your previous plan no longer grants access. Choose a plan below to reactivate the workspace. All your data is preserved."}
                </p>
              ) : null}
            </section>

            <section>
              <h2 className="console-panel-title">Plans</h2>
              <p className="mt-1 text-sm text-muted-foreground">Billed monthly in INR. Each purchase covers 30 days.</p>
              <div className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                {allPlanKeys.map((planKey) => {
                  const pricingPlan = toPricingPlanConfig(planKey, planCatalog[planKey]);
                  // Same effective state as the shell, so the sidebar and this card agree.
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
                        isCurrentPlan ? "Current plan" : isFreeDowngrade ? "Not available" : "Pay now"
                      }
                      isTrialLoading={trialPlan === planKey}
                      onStartTrial={
                        canStartTrial && pricingPlan.price > 0 && !pricingPlan.isCustom
                          ? () => startTrial(planKey)
                          : undefined
                      }
                      onPaymentAction={() => {
                        setSelectedPlan(planKey);
                        if (!isCurrentPlan) handleUpgrade(planKey);
                      }}
                    />
                  );
                })}
              </div>
            </section>

            <Panel
              title="Billing details"
              description={
                <>
                  Printed on future invoices.{" "}
                  <Link href="/dashboard/invoices" className="text-primary hover:underline">
                    View invoices
                  </Link>
                </>
              }
              footer={
                <div className="flex items-center justify-end gap-3">
                  {billingError ? <p className="mr-auto text-sm text-destructive">{billingError}</p> : null}
                  {billingSaved ? <p className="mr-auto text-sm text-emerald-700">Saved.</p> : null}
                  <Button onClick={saveBillingDetails} disabled={savingBilling}>
                    {savingBilling ? "Saving…" : "Save billing details"}
                  </Button>
                </div>
              }
            >
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Country" htmlFor="bill-country" hint="Required">
                  <select
                    id="bill-country"
                    className="native-select"
                    value={billingForm.country}
                    onChange={(e) => setBillingForm({ ...billingForm, country: e.target.value, billingState: "" })}
                    required
                  >
                    <option value="">Select a country</option>
                    {countryNames().map((name) => (
                      <option key={name} value={name}>{name}</option>
                    ))}
                  </select>
                </Field>
                <Field label="State" htmlFor="bill-state" hint="Required">
                  {billingForm.country === "India" ? (
                    <select
                      id="bill-state"
                      className="native-select"
                      value={billingForm.billingState}
                      onChange={(e) => setBillingForm({ ...billingForm, billingState: e.target.value })}
                      required
                    >
                      <option value="">Select a state</option>
                      {INDIAN_STATES.map((name) => (
                        <option key={name} value={name}>{name}</option>
                      ))}
                    </select>
                  ) : (
                    <Input
                      id="bill-state"
                      value={billingForm.billingState}
                      onChange={(e) => setBillingForm({ ...billingForm, billingState: e.target.value })}
                      placeholder="State or region"
                      maxLength={80}
                      required
                    />
                  )}
                </Field>
                <Field label="GSTIN" htmlFor="bill-gstin" hint="Optional">
                  <Input
                    id="bill-gstin"
                    value={billingForm.gstin}
                    onChange={(e) => setBillingForm({ ...billingForm, gstin: e.target.value.toUpperCase() })}
                    placeholder="27ABCDE1234F1Z5"
                    maxLength={15}
                  />
                </Field>
                <Field label="Business name" htmlFor="bill-trade" hint="Optional">
                  <Input
                    id="bill-trade"
                    value={billingForm.tradeName}
                    onChange={(e) => setBillingForm({ ...billingForm, tradeName: e.target.value })}
                  />
                </Field>
                <Field label="Billing address" htmlFor="bill-address" className="sm:col-span-2">
                  <Textarea
                    id="bill-address"
                    rows={2}
                    value={billingForm.address}
                    onChange={(e) => setBillingForm({ ...billingForm, address: e.target.value })}
                    placeholder="Street, city, PIN"
                  />
                </Field>
              </div>
            </Panel>
          </TabsContent>

          <TabsContent value="profile" className="space-y-4">
            <div className="grid gap-4 lg:grid-cols-2">
              <Panel
                title="Profile"
                footer={
                  <div className="flex justify-end">
                    <Button onClick={handleSaveProfile} disabled={!hasProfileChanges || savingProfile}>
                      {savingProfile ? "Saving…" : "Save profile"}
                    </Button>
                  </div>
                }
              >
                <div className="space-y-4">
                  <Field label="Full name" htmlFor="name">
                    <Input id="name" value={user.name} onChange={(e) => setUser({ ...user, name: e.target.value })} autoComplete="name" />
                  </Field>
                  <Field label="Email" htmlFor="email">
                    <Input
                      id="email"
                      type="email"
                      value={user.email}
                      onChange={(e) => setUser({ ...user, email: e.target.value })}
                      autoComplete="email"
                    />
                  </Field>
                </div>
              </Panel>

              <Panel title="Password">
                <form onSubmit={handleUpdatePassword} className="space-y-4">
                  <Field label="Current password" htmlFor="current">
                    <PasswordInput
                      id="current"
                      value={currentPassword}
                      onChange={(e) => setCurrentPassword(e.target.value)}
                      required
                      autoComplete="current-password"
                    />
                  </Field>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <Field label="New password" htmlFor="new">
                      <PasswordInput
                        id="new"
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                        required
                        autoComplete="new-password"
                      />
                    </Field>
                    <Field label="Confirm" htmlFor="confirm">
                      <PasswordInput
                        id="confirm"
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        required
                        autoComplete="new-password"
                      />
                    </Field>
                  </div>
                  <div className="flex justify-end">
                    <Button type="submit" variant="outline" disabled={updatingPassword}>
                      {updatingPassword ? "Updating…" : "Update password"}
                    </Button>
                  </div>
                </form>
              </Panel>
            </div>

            <Panel title="Your data" description="Download a copy of this account, or schedule it for deletion.">
              <div className="flex flex-col gap-4">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <p className="text-sm text-muted-foreground">
                    The file includes your profile, chatbots, conversations, leads, tickets and knowledge. Passwords are not included.
                  </p>
                  <Button variant="outline" onClick={() => window.location.assign("/api/user/export")}>
                    Download my data
                  </Button>
                </div>
                <div className="border-t border-red-200 pt-4">
                  <p className="text-sm text-muted-foreground">
                    Deletion signs you out immediately and erases the data 30 days later. Type your email to confirm.
                  </p>
                  <div className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-center">
                    <Input
                      value={deleteConfirm}
                      onChange={(event) => setDeleteConfirm(event.target.value)}
                      placeholder={user.email || "you@company.com"}
                      autoComplete="off"
                      aria-label="Type your email to confirm deletion"
                    />
                    <Button variant="destructive-outline" onClick={handleDeleteAccount} disabled={deletingAccount}>
                      {deletingAccount ? "Scheduling…" : "Delete account"}
                    </Button>
                  </div>
                </div>
              </div>
            </Panel>
          </TabsContent>
        </Tabs>
      </DashboardLayout>
    </PremiumProtection>
  );
}

export default function SettingsPage() {
  return (
    <Suspense
      fallback={<div className="flex min-h-screen items-center justify-center text-sm text-muted-foreground">Loading…</div>}
    >
      <SettingsContent />
    </Suspense>
  );
}
