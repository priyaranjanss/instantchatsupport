"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import {
  ArrowLeft,
  Check,
  CreditCard,
  ShieldCheck,
  Zap,
  AlertCircle,
  Clock,
} from "lucide-react";
import SectionAmbientGlow from "@/components/section-ambient-glow";
import { siteConfig } from "@/lib/site-settings";
import { cn } from "@/lib/utils";

declare global {
  interface Window {
    Razorpay: any;
  }
}

function loadRazorpayScript(): Promise<boolean> {
  return new Promise((resolve) => {
    if (document.getElementById("razorpay-script")) {
      resolve(true);
      return;
    }
    const script = document.createElement("script");
    script.id = "razorpay-script";
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

const RAZORPAY_KEY_ID =
  process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID || "";

interface PlanInfo {
  name?: string | null;
  description?: string | null;
  price?: number;
  features?: string[];
  limits?: {
    maxChatbots?: number;
    maxConversationsPerMonth?: number;
    maxMessagesPerConversation?: number;
    maxAiResponsesPerMonth?: number;
    maxLeadsPerMonth?: number;
  } | null;
}

const PLAN_NAMES: Record<string, string> = {
  STARTER: "Starter",
  PROFESSIONAL: "Professional",
  ENTERPRISE: "Enterprise",
};

function formatMoney(value: number) {
  return `$${value.toFixed(2)}`;
}

function formatLimit(value: number | undefined | null): string | null {
  if (value === null || value === undefined) return null;
  if (value === -1) return "Unlimited";
  return value.toLocaleString("en-US");
}

function buildFeaturesList(plan: PlanInfo | null): string[] {
  if (!plan) return [];
  const list: string[] = [];

  if (plan.limits) {
    const chatbots = formatLimit(plan.limits.maxChatbots);
    if (chatbots) list.push(`${chatbots} Chatbot${chatbots === "1" || chatbots === "Unlimited" ? "" : "s"}`);

    const conversations = formatLimit(plan.limits.maxConversationsPerMonth);
    if (conversations) list.push(`${conversations} Conversation${conversations === "1" || conversations === "Unlimited" ? "" : "s"}/month`);

    const aiResponses = formatLimit(plan.limits.maxAiResponsesPerMonth);
    if (aiResponses) list.push(`${aiResponses} AI Response${aiResponses === "1" || aiResponses === "Unlimited" ? "" : "s"}/month`);

    const leads = formatLimit(plan.limits.maxLeadsPerMonth);
    if (leads) list.push(`${leads} Lead${leads === "1" || leads === "Unlimited" ? "" : "s"}/month`);
  }

  list.push(...(plan.features || []));
  return list;
}

function PaymentContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [plan, setPlan] = useState<string>("STARTER");
  const [price, setPrice] = useState<number>(0);
  const [sessionValidating, setSessionValidating] = useState(true);

  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [planInfo, setPlanInfo] = useState<PlanInfo | null>(null);
  const [sessionCountdown, setSessionCountdown] = useState<number | null>(null);

  const planLabel = planInfo?.name || PLAN_NAMES[plan] || plan;
  const features = buildFeaturesList(planInfo).slice(0, 5);

  useEffect(() => {
    const sessionToken = searchParams.get("session");

    if (!sessionToken) {
      router.replace("/plans");
      return;
    }

    const validate = async () => {
      try {
        const authToken = localStorage.getItem("token");
        const res = await fetch(
          `/api/payment-session/validate?token=${encodeURIComponent(sessionToken)}`,
          {
            headers: authToken
              ? { Authorization: `Bearer ${authToken}` }
              : undefined,
          }
        );

        if (res.status === 410) {
          const data = await res.json();
          const reason = data.reason === "expired" ? "expired" : "completed";
          router.replace(`/payment/status?reason=${reason}`);
          return;
        }

        if (!res.ok) {
          router.replace("/plans");
          return;
        }

        const data = await res.json();
        if (data.valid) {
          setPlan(data.plan);
          setPrice(data.price);
          setSessionCountdown(data.remainingSeconds);
        } else {
          router.replace("/plans");
          return;
        }
      } catch {
        router.replace("/plans");
        return;
      }
      setSessionValidating(false);
    };

    validate();
  }, [searchParams, router]);

  useEffect(() => {
    if (sessionCountdown === null || sessionCountdown <= 0) return;

    const interval = setInterval(() => {
      setSessionCountdown((prev) => {
        if (prev === null || prev <= 1) {
          clearInterval(interval);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [sessionCountdown]);

  useEffect(() => {
    if (sessionCountdown === 0) {
      router.replace("/payment/status?reason=expired");
    }
  }, [sessionCountdown, router]);

  useEffect(() => {
    if (sessionValidating) return;

    const token = localStorage.getItem("token");

    const loadPlan = async () => {
      const readPlan = (source: any): PlanInfo | null => {
        const match = source?.subscriptionPlans?.[plan];
        if (!match) return null;
        return {
          name: match.name || null,
          description: match.description || null,
          price: match.price,
          features: match.features || [],
          limits: match.limits || null,
        };
      };

      try {
        if (token) {
          const res = await fetch("/api/subscription-plans", {
            headers: { Authorization: `Bearer ${token}` },
          });
          if (res.ok) {
            const found = readPlan(await res.json());
            if (found) {
              setPlanInfo(found);
              return;
            }
          }
        }

        const publicRes = await fetch("/api/site-settings");
        if (publicRes.ok) {
          const found = readPlan(await publicRes.json());
          if (found) setPlanInfo(found);
        }
      } catch (err) {
        console.error("Error loading plan details:", err);
      }
    };

    loadPlan();
  }, [plan, sessionValidating]);

  const handlePayment = async () => {
    if (!RAZORPAY_KEY_ID) {
      setError("Razorpay is not configured. Please set NEXT_PUBLIC_RAZORPAY_KEY_ID.");
      return;
    }

    setError(null);
    setLoading(true);

    try {
      const scriptLoaded = await loadRazorpayScript();
      if (!scriptLoaded) {
        throw new Error("Failed to load Razorpay checkout. Please check your internet connection.");
      }

      const token = localStorage.getItem("token");

      // Save billing info (country/address handled by Razorpay internally)
      await fetch("/api/payment-session/billing", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ country: "India", address: "N/A" }),
      }).catch(() => {});

      const amountInPaise = Math.round(price * 100);

      const orderRes = await fetch("/api/razorpay/create-order", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          amount: amountInPaise,
          currency: "INR",
          receipt: `rcpt_${plan}_${Date.now()}`,
        }),
      });

      if (!orderRes.ok) {
        const errData = await orderRes.json();
        throw new Error(errData.error || "Failed to create payment order");
      }

      const { order_id, amount, currency } = await orderRes.json();

      const options = {
        key: RAZORPAY_KEY_ID,
        amount,
        currency,
        name: siteConfig.siteName,
        description: `${planLabel} Plan - ${formatMoney(price)}/month`,
        order_id,
        handler: async function (response: any) {
          try {
            const verifyRes = await fetch("/api/razorpay/verify-payment", {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${token}`,
              },
              body: JSON.stringify({
                razorpay_order_id: response.razorpay_order_id,
                razorpay_payment_id: response.razorpay_payment_id,
                razorpay_signature: response.razorpay_signature,
                plan,
              }),
            });

            if (!verifyRes.ok) {
              const errData = await verifyRes.json();
              throw new Error(errData.error || "Payment verification failed");
            }

            router.push("/dashboard/settings");
          } catch (err: any) {
            console.error("Payment verification error:", err);
            setError(err.message || "Payment was processed but verification failed. Please contact support.");
          } finally {
            setLoading(false);
          }
        },
        theme: { color: "#f59e0b" },
        modal: {
          ondismiss: function () {
            setLoading(false);
            setError("Payment was cancelled. You can try again.");
          },
        },
      };

      const rzp = new window.Razorpay(options);
      rzp.on("payment.failed", function (response: any) {
        setLoading(false);
        setError(response.error?.description || "Payment failed. Please try again.");
      });
      rzp.open();
    } catch (err: any) {
      console.error("Payment error:", err);
      setError(err.message || "Payment failed. Please try again.");
      setLoading(false);
    }
  };

  if (sessionValidating) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="flex flex-col items-center gap-3">
          <svg className="h-10 w-10 animate-spin text-brand-orange" viewBox="0 0 50 50">
            <circle className="opacity-20" cx="25" cy="25" r="20" fill="none" stroke="currentColor" strokeWidth="4" />
            <circle className="opacity-90" cx="25" cy="25" r="20" fill="none" stroke="currentColor" strokeWidth="4" strokeDasharray="80" strokeDashoffset="60" strokeLinecap="round" />
          </svg>
          <p className="text-sm text-gray-500">Validating session...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background overflow-x-clip">
      <section className="relative section-zone-pricing py-6 md:py-10">
        <SectionAmbientGlow primary="bg-brand-orange/12" secondary="bg-brand-amber/10" />

        <div className="container mx-auto px-4 relative z-10 max-w-7xl">
          <Link
            href="/plans"
            className="mb-4 inline-flex items-center gap-2 text-sm font-medium text-muted-foreground transition-colors hover:text-brand-amber-dark"
          >
            <ArrowLeft className="h-4 w-4 shrink-0" />
            Back to plans
          </Link>

          <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
            {/* Checkout panel */}
            <div className="rounded-md border border-gray-200 bg-white shadow-brand overflow-hidden">
              <div className="px-5 pt-5 pb-5 sm:px-8 bg-gray-100/70 border-b-2 border-gray-200/70">
                <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
                  <span className="flex items-center gap-1.5 text-xs font-semibold text-gray-700 whitespace-nowrap">
                    <ShieldCheck className="h-4 w-4 text-brand-emerald" />
                    {siteConfig.siteName} Secured
                  </span>
                  <div className="text-center">
                    <h1 className="text-lg font-extrabold tracking-tight text-gray-900 sm:text-xl">Secure Checkout</h1>
                    <p className="text-xs text-gray-500">Pay securely with Razorpay</p>
                  </div>
                  {sessionCountdown !== null ? (
                    <span
                      className={cn(
                        "inline-flex items-center gap-1 rounded-md px-3 py-1 text-[11px] font-semibold tabular-nums whitespace-nowrap",
                        sessionCountdown <= 60
                          ? "bg-red-50 text-red-600 ring-1 ring-red-200"
                          : sessionCountdown <= 180
                            ? "bg-amber-50 text-amber-700 ring-1 ring-amber-200"
                            : "bg-gray-100 text-gray-600 ring-1 ring-gray-200"
                      )}
                    >
                      <span className="h-1.5 w-1.5 rounded-full bg-current animate-pulse" />
                      {Math.floor(sessionCountdown / 60)}:
                      {String(sessionCountdown % 60).padStart(2, "0")}
                    </span>
                  ) : (
                    <div />
                  )}
                </div>
              </div>

              <div className="space-y-4 p-4 sm:p-6">
                <div className="flex items-center gap-3 rounded-md border border-gray-200 bg-gray-50 p-4">
                  <CreditCard className="h-6 w-6 text-brand-amber-dark" />
                  <div>
                    <p className="text-sm font-semibold text-gray-900">Razorpay Secure Payment</p>
                    <p className="text-xs text-gray-500">
                      Supports Cards, UPI, NetBanking, Wallets &amp; more
                    </p>
                  </div>
                </div>

                <Button
                  size="lg"
                  onClick={handlePayment}
                  disabled={loading || !RAZORPAY_KEY_ID}
                  className="h-12 w-full rounded-md bg-gradient-to-r from-brand-orange to-brand-amber-dark text-sm font-semibold text-white shadow-[0_4px_14px_rgba(245,158,11,0.25)] hover:opacity-90 disabled:opacity-50"
                >
                  {loading ? "Processing..." : `Pay ${formatMoney(price)}`}
                </Button>

                {!RAZORPAY_KEY_ID && (
                  <div className="rounded-md border border-destructive/30 bg-destructive/5 px-4 py-3 text-center">
                    <AlertCircle className="mx-auto mb-2 h-6 w-6 text-destructive" />
                    <p className="text-sm font-semibold text-gray-900">Razorpay not configured</p>
                    <p className="mt-0.5 text-[11px] text-gray-500">
                      Please set NEXT_PUBLIC_RAZORPAY_KEY_ID in your environment variables.
                    </p>
                  </div>
                )}

                {error && (
                  <p className="rounded-md border border-destructive/30 bg-destructive/5 px-3 py-2 text-xs font-medium text-destructive">
                    {error}
                  </p>
                )}

                <div className="flex flex-wrap items-center gap-3 pt-2">
                  <span className="flex items-center gap-1 text-[11px] text-gray-500">
                    <ShieldCheck className="h-3.5 w-3.5 text-brand-emerald" /> 256-bit SSL
                  </span>
                  <span className="flex items-center gap-1 text-[11px] text-gray-500">
                    <Zap className="h-3.5 w-3.5 text-brand-emerald" /> Instant access
                  </span>
                  <span className="text-[11px] text-gray-400">Cancel anytime</span>
                </div>
              </div>
            </div>

            {/* Order summary */}
            <aside className="overflow-hidden rounded-md border border-gray-200 bg-white shadow-brand lg:sticky lg:top-6">
              <div className="px-5 pt-5 pb-5 sm:px-8 bg-gray-100/70 border-b-2 border-gray-200/70">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-semibold text-gray-900">{planLabel} Plan</p>
                  </div>
                  <div>
                    <span className="text-md font-bold text-brand-amber-dark">
                      {formatMoney(price)}
                    </span>
                    <span className="text-[0.7rem] text-black/80"> /month</span>
                  </div>
                </div>
                {planInfo?.description && (
                  <p className="mt-3 text-[11px] leading-relaxed text-gray-500">{planInfo.description}</p>
                )}
              </div>

              {features.length > 0 && (
                <div className="border-t border-gray-100 px-5 py-4">
                  <p className="text-xs font-medium text-gray-600 mb-2">Features included in your plan:</p>
                  <ul className="space-y-2">
                    {features.map((feature) => (
                      <li key={feature} className="flex items-start gap-2">
                        <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-brand-amber/15">
                          <Check className="h-2.5 w-2.5 stroke-[3] text-brand-amber-dark" />
                        </span>
                        <span className="text-[11px] leading-snug text-gray-600">{feature}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              <div className="space-y-2 border-t border-gray-100 px-5 py-4 text-xs">
                <div className="flex items-center justify-between text-gray-500">
                  <span>Subtotal</span>
                  <span className="text-gray-900">{formatMoney(price)}</span>
                </div>
                <div className="flex items-center justify-between text-gray-500">
                  <span>Promo code</span>
                  <span className="text-gray-900">- {formatMoney(0)}</span>
                </div>
                <div className="flex items-center justify-between text-gray-500">
                  <span>Setup fee</span>
                  <span className="text-gray-900">{formatMoney(0)}</span>
                </div>
                <div className="flex items-center justify-between text-gray-500">
                  <span>Estimated tax</span>
                  <span className="text-gray-900">{formatMoney(0)}</span>
                </div>
              </div>

              <div className="flex items-center justify-between border-t border-gray-100 px-5 py-4">
                <span className="text-sm font-bold text-gray-900">Total</span>
                <span className="text-sm font-bold text-brand-amber-dark">{formatMoney(price)}</span>
              </div>

              {siteConfig.trialEnabled && (
                <div className="border-t border-gray-100 px-5 py-4">
                  <p className="text-[11px] leading-relaxed text-gray-500">
                    Includes a {siteConfig.trialDays ?? 14}-day free trial — you won&apos;t be charged until it ends.
                  </p>
                </div>
              )}

              <div className="flex flex-wrap items-center gap-3 border-t border-gray-100 px-5 py-4">
                <span className="flex items-center gap-1 text-[11px] text-gray-500">
                  <ShieldCheck className="h-3.5 w-3.5 text-brand-emerald" /> 256-bit SSL
                </span>
                <span className="flex items-center gap-1 text-[11px] text-gray-500">
                  <Zap className="h-3.5 w-3.5 text-brand-emerald" /> Instant access
                </span>
                <span className="text-[11px] text-gray-400">Cancel anytime</span>
              </div>
            </aside>
          </div>
        </div>
      </section>
    </div>
  );
}

export default function PaymentPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="flex flex-col items-center gap-3">
          <svg className="h-10 w-10 animate-spin text-brand-orange" viewBox="0 0 50 50">
            <circle className="opacity-20" cx="25" cy="25" r="20" fill="none" stroke="currentColor" strokeWidth="4" />
            <circle className="opacity-90" cx="25" cy="25" r="20" fill="none" stroke="currentColor" strokeWidth="4" strokeDasharray="80" strokeDashoffset="60" strokeLinecap="round" />
          </svg>
          <p className="text-sm text-gray-500">Loading payment...</p>
        </div>
      </div>
    }>
      <PaymentContent />
    </Suspense>
  );
}
