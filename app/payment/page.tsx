"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { ArrowLeft, Check, Loader2 } from "lucide-react";
import { Input } from "@/components/ui/input";
import { FormError } from "@/components/ui/alert";
import PortalFrame from "@/components/site/portal-frame";
import { Field } from "@/components/console/page";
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

            const { trackEvent } = await import("@/lib/ga");
            trackEvent("upgrade");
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
      <PortalFrame>
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin" /> Preparing secure checkout…
        </div>
      </PortalFrame>
    );
  }

  return (
    <PortalFrame width="wide" context="Checkout">
      <Link href="/plans" className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="h-4 w-4" /> Change plan
      </Link>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-xl font-semibold">Complete your purchase</h1>
        {sessionCountdown !== null && (
          <span
            className={cn(
              "text-sm tabular-nums",
              sessionCountdown <= 60 ? "font-medium text-destructive" : "text-muted-foreground"
            )}
          >
            Session expires in {Math.floor(sessionCountdown / 60)}:{String(sessionCountdown % 60).padStart(2, "0")}
          </span>
        )}
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        <section className="space-y-6 rounded-lg border border-border bg-white p-6">
          <div>
            <h2 className="text-base font-semibold">Payment</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Pay securely with UPI, cards, net banking or wallets through Razorpay.
            </p>
          </div>

          <div className="space-y-4 border-t border-border pt-6">
            <div>
              <h3 className="text-sm font-medium">GST details</h3>
              <p className="mt-0.5 text-xs text-muted-foreground">Optional. Add your GSTIN to receive a GST invoice.</p>
            </div>
            <div className="grid gap-4 sm:grid-cols-3">
              <Field label="GSTIN" htmlFor="gstin">
                <Input
                  id="gstin"
                  value={gstForm.gstin}
                  onChange={(e) => setGstForm((f) => ({ ...f, gstin: e.target.value.toUpperCase().slice(0, 15) }))}
                  placeholder="27ABCDE1234F1Z5"
                />
              </Field>
              <Field label="Business name" htmlFor="trade-name">
                <Input
                  id="trade-name"
                  value={gstForm.tradeName}
                  onChange={(e) => setGstForm((f) => ({ ...f, tradeName: e.target.value.slice(0, 200) }))}
                />
              </Field>
              <Field label="State" htmlFor="billing-state">
                <Input
                  id="billing-state"
                  value={gstForm.billingState}
                  onChange={(e) => setGstForm((f) => ({ ...f, billingState: e.target.value.slice(0, 100) }))}
                  placeholder="Maharashtra"
                />
              </Field>
            </div>
          </div>

          {error && <FormError>{error}</FormError>}
          {!RAZORPAY_KEY_ID && (
            <FormError>Payments are not configured. Set NEXT_PUBLIC_RAZORPAY_KEY_ID to enable checkout.</FormError>
          )}

          <Button size="lg" onClick={handlePayment} disabled={loading || !RAZORPAY_KEY_ID} className="w-full">
            {loading ? "Processing…" : `Pay ${formatMoney(price)}`}
          </Button>
        </section>

        <aside className="h-fit rounded-lg border border-border bg-white">
          <div className="border-b border-border p-6">
            <p className="text-sm text-muted-foreground">Plan</p>
            <p className="mt-1 text-base font-semibold">{planLabel}</p>
            {planInfo?.description ? (
              <p className="mt-1 text-sm text-muted-foreground">{planInfo.description}</p>
            ) : null}
            {features.length > 0 && (
              <ul className="mt-4 space-y-2">
                {features.map((feature) => (
                  <li key={feature} className="flex items-start gap-2 text-sm">
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                    {feature}
                  </li>
                ))}
              </ul>
            )}
          </div>
          <dl className="space-y-2 p-6 text-sm">
            <div className="flex justify-between">
              <dt className="text-muted-foreground">Subtotal</dt>
              <dd className="tabular-nums">{formatMoney(price)}</dd>
            </div>
            <div className="flex justify-between border-t border-border pt-2 font-semibold">
              <dt>Due today</dt>
              <dd className="tabular-nums">{formatMoney(price)}</dd>
            </div>
          </dl>
          <p className="border-t border-border px-6 py-4 text-xs leading-5 text-muted-foreground">
            Covers 30 days of access. Plans do not auto-renew; buying the same plan again before it ends extends your
            current period.
          </p>
        </aside>
      </div>
    </PortalFrame>
  );
}

export default function PaymentPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center">
          <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
        </div>
      }
    >
      <PaymentContent />
    </Suspense>
  );
}
