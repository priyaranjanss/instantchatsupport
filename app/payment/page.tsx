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
  Loader2,
  Lock,
} from "lucide-react";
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
  return `₹${value.toLocaleString("en-IN", { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`;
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
  const [gstForm, setGstForm] = useState({ gstin: "", tradeName: "", billingState: "" });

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
        const res = await fetch(
          `/api/payment-session/validate?token=${encodeURIComponent(sessionToken)}`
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
        const res = await fetch("/api/subscription-plans", { credentials: "same-origin" });
        if (res.ok) {
          const found = readPlan(await res.json());
          if (found) {
            setPlanInfo(found);
            return;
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

      await fetch("/api/payment-session/billing", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          country: "India",
          address: "N/A",
          gstin: gstForm.gstin.trim(),
          tradeName: gstForm.tradeName.trim(),
          billingState: gstForm.billingState.trim(),
        }),
      }).catch(() => {});

      const sessionToken = searchParams.get("session");

      const orderRes = await fetch("/api/razorpay/create-order", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          sessionToken,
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
        name: "ICS",
        description: `${planLabel} Plan - ${formatMoney(price)}/month`,
        order_id,
        handler: async function (response: any) {
          try {
            const verifyRes = await fetch("/api/razorpay/verify-payment", {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
              },
              body: JSON.stringify({
                razorpay_order_id: response.razorpay_order_id,
                razorpay_payment_id: response.razorpay_payment_id,
                razorpay_signature: response.razorpay_signature,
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
        theme: { color: "#436CF4" },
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
      <div className="min-h-screen bg-surface-deep flex items-center justify-center text-white">
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="h-8 w-8 animate-spin text-[#436CF4]" />
          <p className="text-sm text-slate-300">Validating checkout session...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-surface-deep flex flex-col justify-between p-4 sm:p-6 md:p-10 relative overflow-hidden text-white">
      {/* Background SVG Wave Overlay */}
      <div className="absolute inset-0 pointer-events-none opacity-10" aria-hidden>
        <svg className="w-full h-full" viewBox="0 0 800 800" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M-100 180 C 250 80, 450 380, 950 180" stroke="#FFFFFF" strokeWidth="1.5" />
          <path d="M-100 480 C 350 380, 550 680, 950 480" stroke="#FFFFFF" strokeWidth="1.5" />
        </svg>
      </div>

      {/* Radial Corner Glow */}
      <div className="absolute -top-24 -left-24 w-96 h-96 bg-[#436CF4]/15 rounded-full blur-3xl pointer-events-none" aria-hidden />

      {/* Top Header Bar */}
      <div className="relative z-10 flex items-center justify-between pt-2 sm:pt-4 max-w-7xl w-full mx-auto">
        <Link
          href="/plans"
          className="inline-flex items-center gap-2 text-xs sm:text-sm font-semibold text-slate-300 hover:text-white transition-colors"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to plans
        </Link>
        <Link href="/" className="text-base sm:text-lg font-bold tracking-tight text-white hover:opacity-90 transition-opacity">
          ICS - Instant Chat Support
        </Link>
      </div>

      {/* Main Checkout Section */}
      <div className="w-full max-w-7xl mx-auto my-auto relative z-10 space-y-6 py-6 sm:py-8">
        
        {/* Header Badge */}
        <div className="text-center space-y-3">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-[6px] bg-emerald-500/10 border border-emerald-400/20 text-emerald-300 w-fit mx-auto">
            <ShieldCheck className="h-3.5 w-3.5" />
            <span className="text-[11px] font-semibold uppercase tracking-wider">SECURE CHECKOUT</span>
          </div>
        </div>

        {/* 2-Column Grid */}
        <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_22rem] w-full">
          
          {/* Left Column: Checkout Card */}
          <div className="rounded-[6px] border border-slate-200/90 bg-white p-6 sm:p-8 shadow-2xl space-y-6 text-slate-900">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-4 border-b border-slate-100">
              <div>
                <h1 className="text-xl font-bold tracking-tight text-slate-900">
                  Checkout with Razorpay
                </h1>
                <p className="text-xs text-slate-500 mt-1">
                  Encrypted 256-bit payment transaction
                </p>
              </div>

              {sessionCountdown !== null && (
                <div
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-[6px] px-3 py-1.5 text-xs font-semibold tabular-nums shrink-0",
                    sessionCountdown <= 60
                      ? "bg-red-50 text-red-600 border border-red-200"
                      : "bg-slate-50 text-slate-700 border border-slate-200"
                  )}
                >
                  <Clock className="h-3.5 w-3.5 animate-pulse" />
                  Expires in {Math.floor(sessionCountdown / 60)}:
                  {String(sessionCountdown % 60).padStart(2, "0")}
                </div>
              )}
            </div>

            <div className="space-y-4">
              <div className="flex items-center gap-3.5 rounded-[6px] border border-slate-200 bg-slate-50/70 p-4">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[6px] bg-[#436CF4]/10 text-[#436CF4]">
                  <CreditCard className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-xs sm:text-sm font-semibold text-slate-900">Razorpay Payment Gateway</p>
                  <p className="text-xs text-slate-500">
                    Supports UPI, Credit/Debit Cards, NetBanking &amp; Wallets
                  </p>
                </div>
              </div>

              <div className="rounded-[6px] border border-slate-200 p-4 space-y-3">
                <div>
                  <p className="text-xs sm:text-sm font-semibold text-slate-900">GST details (optional)</p>
                  <p className="text-xs text-slate-500">
                    Enter your GSTIN to receive a GST invoice for this payment.
                  </p>
                </div>
                <div className="grid gap-3 sm:grid-cols-3">
                  <input
                    value={gstForm.gstin}
                    onChange={(e) => setGstForm((f) => ({ ...f, gstin: e.target.value.toUpperCase().slice(0, 15) }))}
                    placeholder="GSTIN (e.g. 27ABCDE1234F1Z5)"
                    className="h-9 rounded-[6px] border border-slate-200 bg-slate-50/70 px-3 text-xs font-medium outline-none focus:border-[#436CF4]"
                  />
                  <input
                    value={gstForm.tradeName}
                    onChange={(e) => setGstForm((f) => ({ ...f, tradeName: e.target.value.slice(0, 200) }))}
                    placeholder="Business / trade name"
                    className="h-9 rounded-[6px] border border-slate-200 bg-slate-50/70 px-3 text-xs font-medium outline-none focus:border-[#436CF4]"
                  />
                  <input
                    value={gstForm.billingState}
                    onChange={(e) => setGstForm((f) => ({ ...f, billingState: e.target.value.slice(0, 100) }))}
                    placeholder="State (e.g. Maharashtra)"
                    className="h-9 rounded-[6px] border border-slate-200 bg-slate-50/70 px-3 text-xs font-medium outline-none focus:border-[#436CF4]"
                  />
                </div>
              </div>

              <Button
                size="lg"
                onClick={handlePayment}
                disabled={loading || !RAZORPAY_KEY_ID}
                className="w-full h-11 text-sm font-semibold rounded-[6px] bg-primary text-white hover:bg-[#2D4FD6] shadow-md transition-all flex items-center justify-center gap-2 disabled:opacity-50"
              >
                {loading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Processing Payment...
                  </>
                ) : (
                  <>
                    Pay {formatMoney(price)} Now
                  </>
                )}
              </Button>

              {!RAZORPAY_KEY_ID && (
                <div className="rounded-[6px] border border-red-200 bg-red-50 p-4 text-center text-red-800">
                  <AlertCircle className="mx-auto mb-1 h-5 w-5 text-red-600" />
                  <p className="text-xs font-semibold">Razorpay Key ID Not Configured</p>
                  <p className="text-[11px] text-red-700 mt-0.5">
                    Please set NEXT_PUBLIC_RAZORPAY_KEY_ID in your environment variables.
                  </p>
                </div>
              )}

              {error && (
                <div className="rounded-[6px] border border-red-200 bg-red-50 p-3 text-xs font-medium text-red-800">
                  {error}
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-2 pt-4 border-t border-slate-100 text-xs text-slate-500">
                <span className="flex items-center gap-1.5">
                  <ShieldCheck className="h-4 w-4 text-emerald-600" />
                  256-bit SSL Encrypted
                </span>
                <span className="flex items-center gap-1.5">
                  <Zap className="h-4 w-4 text-[#436CF4]" />
                  Instant Activation
                </span>
                <span>Cancel Anytime</span>
              </div>
            </div>
          </div>

          {/* Right Column: Order Summary Card */}
          <aside className="rounded-[6px] border border-slate-200/90 bg-white p-6 shadow-2xl text-slate-900 space-y-5 lg:sticky lg:top-6">
            <div className="pb-4 border-b border-slate-100 flex items-center justify-between">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Order Summary</p>
                <p className="text-lg font-bold text-slate-900">{planLabel} Plan</p>
              </div>
              <div className="text-right">
                <span className="text-lg font-extrabold text-[#436CF4]">
                  {formatMoney(price)}
                </span>
                <span className="text-xs text-slate-500"> /mo</span>
              </div>
            </div>

            {planInfo?.description && (
              <p className="text-xs text-slate-600 leading-relaxed">{planInfo.description}</p>
            )}

            {features.length > 0 && (
              <div className="space-y-2">
                <p className="text-xs font-semibold text-slate-900">Included Features:</p>
                <ul className="space-y-2">
                  {features.map((feature) => (
                    <li key={feature} className="flex items-start gap-2">
                      <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-[6px] bg-[#436CF4]/10 text-[#436CF4]">
                        <Check className="h-2.5 w-2.5 stroke-[3]" />
                      </span>
                      <span className="text-xs text-slate-600 leading-snug">{feature}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <div className="space-y-2 pt-3 border-t border-slate-100 text-xs">
              <div className="flex items-center justify-between text-slate-600">
                <span>Subtotal</span>
                <span className="font-semibold text-slate-900">{formatMoney(price)}</span>
              </div>
              <div className="flex items-center justify-between text-slate-600">
                <span>Tax / GST</span>
                <span className="font-semibold text-slate-900">{formatMoney(0)}</span>
              </div>
              <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-sm font-bold text-slate-900">
                <span>Total Due</span>
                <span className="text-[#436CF4]">{formatMoney(price)}</span>
              </div>
            </div>

            <div className="p-3 rounded-[6px] bg-slate-50 border border-slate-200 text-xs text-slate-600">
              You are charged {formatMoney(price)} today for 30 days of access. Plans do not auto-renew; buying the same plan again before it ends extends your current period.
            </div>
          </aside>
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

export default function PaymentPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-surface-deep flex items-center justify-center text-white">
          <Loader2 className="h-8 w-8 animate-spin text-[#436CF4]" />
        </div>
      }
    >
      <PaymentContent />
    </Suspense>
  );
}
