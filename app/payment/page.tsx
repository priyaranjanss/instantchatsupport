"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { PayPalScriptProvider, PayPalButtons } from "@paypal/react-paypal-js";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  ArrowLeft,
  Check,
  ChevronDown,
  CreditCard,
  ShieldCheck,
  Smartphone,
  Zap,
  AlertCircle,
} from "lucide-react";
import SectionAmbientGlow from "@/components/section-ambient-glow";
import { siteConfig } from "@/lib/site-settings";
import { cn } from "@/lib/utils";
import { loadStripe } from "@stripe/stripe-js";
import {
  Elements,
  CardNumberElement,
  CardExpiryElement,
  CardCvcElement,
  useStripe,
  useElements,
} from "@stripe/react-stripe-js";
import { QRCodeSVG } from "qrcode.react";

const STRIPE_PUBLISHABLE_KEY =
  process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY || "";

const stripePromise = STRIPE_PUBLISHABLE_KEY
  ? loadStripe(STRIPE_PUBLISHABLE_KEY)
  : null;

const CARD_ELEMENT_OPTIONS = {
  style: {
    base: {
      fontSize: "14px",
      fontFamily: "inherit",
      color: "#1f2937",
      "::placeholder": { color: "#9ca3af" },
      ":-webkit-autofill": { color: "#1f2937" },
    },
    invalid: {
      color: "#dc2626",
      "::placeholder": { color: "#fca5a5" },
    },
  },
};

type PaymentMethod = "STRIPE" | "PAYPAL" | "UPI";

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

const COUNTRIES = [
  "United States",
  "United Kingdom",
  "Canada",
  "Australia",
  "India",
  "Germany",
  "France",
  "Netherlands",
  "Spain",
  "Italy",
  "Ireland",
  "Sweden",
  "Norway",
  "Denmark",
  "Switzerland",
  "Austria",
  "Belgium",
  "Poland",
  "Portugal",
  "United Arab Emirates",
  "Saudi Arabia",
  "Singapore",
  "Malaysia",
  "Japan",
  "South Korea",
  "New Zealand",
  "South Africa",
  "Brazil",
  "Mexico",
  "Other",
];


function PayPalMark({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
      <path d="M7.076 21.337l.794-3.957.18-.846h2.24c3.415 0 6.096-1.503 6.904-5.323.004-.018.008-.035.012-.054.437-2.073-.42-3.6-2.5-4.436-.02-.007-.038-.015-.058-.022-1.397-.504-3.238-.68-5.312-.68H4.675a1.144 1.144 0 0 0-1.125.92L1.002 19.98a.573.573 0 0 0 .564.686h3.93c.36 0 .666-.25.736-.596l.844-4.22.846-4.223 2.067-10.35zM22.023 8.35c-1.07-4.332-5.18-6.195-10.22-6.195H7.788c-1.56 0-2.887 1.162-3.085 2.705l-.01.05-.008.068-1.745 8.72h2.24c3.415 0 6.096-1.503 6.904-5.323.004-.018.008-.035.012-.054.34-1.616-.07-2.85-1.12-3.66.023-.002.046-.005.07-.008.452-.055.91-.082 1.368-.082 4.135 0 7.42 1.832 7.61 5.674z" />
    </svg>
  );
}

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

/* ─── Inline card form using Stripe Elements ─── */
interface CardPaymentFormProps {
  plan: string;
  price: number;
  planLabel: string;
  cardholderName: string;
  setCardholderName: (v: string) => void;
  address: string;
  setAddress: (v: string) => void;
  addressLine: string;
  setAddressLine: (v: string) => void;
  addressFocus: boolean;
  setAddressFocus: (v: boolean) => void;
  addressLineFocus: boolean;
  setAddressLineFocus: (v: boolean) => void;
  onError: (msg: string | null) => void;
}

function CardPaymentForm({
  plan,
  price,
  planLabel,
  cardholderName,
  setCardholderName,
  address,
  setAddress,
  addressLine,
  setAddressLine,
  addressFocus,
  setAddressFocus,
  addressLineFocus,
  setAddressLineFocus,
  onError,
}: CardPaymentFormProps) {
  const stripe = useStripe();
  const elements = useElements();
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [cardComplete, setCardComplete] = useState({
    number: false,
    expiry: false,
    cvc: false,
  });

  const [focusState, setFocusState] = useState({
    number: false,
    expiry: false,
    cvc: false,
  });

  const allCardFieldsComplete =
    cardComplete.number && cardComplete.expiry && cardComplete.cvc;

  const getPriceId = (planName: string): string => {
    switch (planName) {
      case "STARTER": return process.env.NEXT_PUBLIC_STRIPE_STARTER_PRICE_ID || "price_1SMwhVRQaURCYhnIHfj20Uli";
      case "PROFESSIONAL": return process.env.NEXT_PUBLIC_STRIPE_PROFESSIONAL_PRICE_ID || "price_1SK4HCRQaURCYhnIbSRN9Qqh";
      case "ENTERPRISE": return process.env.NEXT_PUBLIC_STRIPE_ENTERPRISE_PRICE_ID || "price_1SK4HcRQaURCYhnIZxKbXVFs";
      default: return "";
    }
  };

  const handleSubmit = async () => {
    if (!stripe || !elements) return;

    if (!cardholderName.trim()) {
      onError("Please enter the cardholder name.");
      return;
    }
    if (!address.trim()) {
      onError("Please select your country.");
      return;
    }
    if (!addressLine.trim()) {
      onError("Please enter your billing address.");
      return;
    }

    onError(null);
    setLoading(true);

    try {
      const token = localStorage.getItem("token");

      // Save billing address first
      const billingRes = await fetch("/api/payment-session/billing", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ country: address, address: addressLine }),
      });

      if (!billingRes.ok) {
        throw new Error("Failed to save billing address");
      }

      const priceId = getPriceId(plan);

      if (!priceId) {
        throw new Error("Price ID not configured for this plan. Please contact support.");
      }

      // Simple Checkout Session — redirects to Stripe's hosted page
      const res = await fetch("/api/stripe/create-checkout", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ priceId, planName: plan }),
      });

      if (!res.ok) {
        const errData = await res.json();
        throw new Error(errData.error || "Failed to create checkout session");
      }

      const { url } = await res.json();

      if (url) {
        window.location.href = url;
      } else {
        throw new Error("No checkout URL returned");
      }
    } catch (err: any) {
      console.error("Card payment error:", err);
      onError(err.message || "Payment failed. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* Cardholder name */}
      <div className="space-y-1.5">
        <label htmlFor="stripe-cardholder" className="text-xs font-medium text-gray-600">
          Cardholder Name
        </label>
        <Input
          id="stripe-cardholder"
          value={cardholderName}
          onChange={(e) => setCardholderName(e.target.value)}
          placeholder="Full name on card"
          className="border-gray-300 placeholder:text-gray-400 focus-visible:border-brand-orange/60 focus-visible:ring-brand-orange/25"
        />
      </div>

      {/* Card information label + combined fields */}
      <div className="space-y-1.5">
        <label className="text-xs font-medium text-gray-600">Card Information</label>
        <div className="rounded-sm bg-white">
          {/* Row 1: Card Number */}
          <div
            className={cn(
              "relative rounded-t-sm border-2 transition-all",
              focusState.number
                ? "border-brand-orange/60 ring-2 ring-brand-orange/25"
                : "border-gray-300"
            )}
          >
            <CardNumberElement
              options={{
                ...CARD_ELEMENT_OPTIONS,
                placeholder: "1234 5678 9012 3456",
                showIcon: true,
              }}
              onChange={(e) =>
                setCardComplete((prev) => ({ ...prev, number: e.complete }))
              }
              onFocus={() => setFocusState((prev) => ({ ...prev, number: true }))}
              onBlur={() => setFocusState((prev) => ({ ...prev, number: false }))}
              className="px-3 py-2.5"
            />
          </div>
          {/* Row 2: Expiry + CVC */}
          <div className="flex">
            <div
              className={cn(
                "relative flex-1 rounded-bl-sm border-2 transition-all",
                focusState.expiry
                  ? "border-brand-orange/60 ring-2 ring-brand-orange/25"
                  : "border-gray-300 border-t-transparent"
              )}
            >
              <CardExpiryElement
                options={CARD_ELEMENT_OPTIONS}
                onChange={(e) =>
                  setCardComplete((prev) => ({ ...prev, expiry: e.complete }))
                }
                onFocus={() => setFocusState((prev) => ({ ...prev, expiry: true }))}
                onBlur={() => setFocusState((prev) => ({ ...prev, expiry: false }))}
                className="px-3 py-2.5"
              />
            </div>
            <div
              className={cn(
                "relative w-[120px] rounded-br-sm border-2 transition-all",
                focusState.cvc
                  ? "border-brand-orange/60 ring-2 ring-brand-orange/25"
                  : "border-gray-300 border-t-transparent border-l-transparent"
              )}
            >
              <CardCvcElement
                options={CARD_ELEMENT_OPTIONS}
                onChange={(e) =>
                  setCardComplete((prev) => ({ ...prev, cvc: e.complete }))
                }
                onFocus={() => setFocusState((prev) => ({ ...prev, cvc: true }))}
                onBlur={() => setFocusState((prev) => ({ ...prev, cvc: false }))}
                className="px-3 py-2.5" />
            </div>
          </div>
        </div>
      </div>

      {/* Billing Details */}
      <div className="space-y-1.5">
        <label className="text-xs font-medium text-gray-600">Billing Details</label>
        <div className="rounded-sm bg-white">
          {/* Row 1: Country dropdown */}
          <div className={cn(
            "relative rounded-t-sm border-2 transition-all",
            addressFocus ? "border-brand-orange/60 ring-2 ring-brand-orange/25" : "border-gray-300"
          )}>
            <select
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              onFocus={() => setAddressFocus(true)}
              onBlur={() => setAddressFocus(false)}
              className="w-full appearance-none bg-transparent px-3 py-2.5 pr-8 text-sm text-gray-900 outline-none"
            >
              <option value="" disabled>Select Country</option>
              {COUNTRIES.map((name) => (
                <option key={name} value={name}>
                  {name}
                </option>
              ))}
            </select>
            <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
          </div>
          {/* Row 2: Address text (single full-width field) */}
          <div className={cn(
            "relative rounded-b-sm border-2 transition-all",
            addressLineFocus ? "border-brand-orange/60 ring-2 ring-brand-orange/25" : "border-gray-300 border-t-transparent"
          )}>
            <input
              value={addressLine}
              onChange={(e) => setAddressLine(e.target.value)}
              placeholder="Address"
              onFocus={() => setAddressLineFocus(true)}
              onBlur={() => setAddressLineFocus(false)}
              className="w-full bg-transparent px-3 py-2.5 text-sm text-gray-900 placeholder:text-gray-400 outline-none"
            />
          </div>
        </div>
      </div>

      {/* Submit button */}
      <Button
        size="lg"
        onClick={handleSubmit}
        disabled={loading || !stripe || !elements}
        className="h-12 w-full rounded-sm bg-gradient-to-r from-brand-orange to-brand-amber-dark text-sm font-semibold text-white shadow-[0_4px_14px_rgba(245,158,11,0.25)] hover:opacity-90 disabled:opacity-50"
      >
        {loading ? "Processing..." : "Pay Now"}
      </Button>
    </div>
  );
}

function PaymentContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [plan, setPlan] = useState<string>("STARTER");
  const [price, setPrice] = useState<number>(0);
  const [sessionValidating, setSessionValidating] = useState(true);

  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("STRIPE");
  const [upiLoading, setUpiLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [planInfo, setPlanInfo] = useState<PlanInfo | null>(null);

  const [cardholderName, setCardholderName] = useState("");
  const [address, setAddress] = useState("");
  const [addressLine, setAddressLine] = useState("");
  const [addressFocus, setAddressFocus] = useState(false);
  const [addressLineFocus, setAddressLineFocus] = useState(false);
  const [inrRate, setInrRate] = useState<number | null>(null);
  const [rateLoading, setRateLoading] = useState(false);
  const [sessionCountdown, setSessionCountdown] = useState<number | null>(null);

  const planLabel = planInfo?.name || PLAN_NAMES[plan] || plan;
  const features = buildFeaturesList(planInfo).slice(0, 5);
  const orderTotal = price;

  // Validate session token — only accept ?session=xxx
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

  // Session countdown timer — ticks down every second
  useEffect(() => {
    if (sessionCountdown === null || sessionCountdown <= 0) return;

    const interval = setInterval(() => {
      setSessionCountdown((prev) => {
        if (prev === null || prev <= 1) {
          clearInterval(interval);
          router.replace("/payment/status?reason=expired");
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(interval);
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

  // Fetch live USD→INR rate when UPI is selected
  useEffect(() => {
    if (paymentMethod === "UPI" && inrRate === null && !rateLoading) {
      setRateLoading(true);
      fetch("/api/currency")
        .then((res) => res.json())
        .then((data) => {
          if (data.rate) setInrRate(data.rate);
        })
        .catch(() => {
          // fallback rate
          setInrRate(83.5);
        })
        .finally(() => setRateLoading(false));
    }
  }, [paymentMethod, inrRate, rateLoading]);

  const handleUpiPayment = async () => {
    setError(null);

    if (!address.trim()) {
      setError("Please select your country.");
      return;
    }
    if (!addressLine.trim()) {
      setError("Please enter your billing address.");
      return;
    }

    setUpiLoading(true);

    try {
      const token = localStorage.getItem("token");

      await fetch("/api/payment-session/billing", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ country: address, address: addressLine }),
      });

      alert("UPI payment request submitted! Our team will activate your plan once the payment is confirmed.");
      router.push("/dashboard");
    } catch {
      setError("Failed to save billing info. Please try again.");
    } finally {
      setUpiLoading(false);
    }
  };

  const paypalOptions = {
    clientId: process.env.NEXT_PUBLIC_PAYPAL_CLIENT_ID || "sb",
    currency: "USD",
    intent: "capture",
  };

  const methods: { id: PaymentMethod; label: string; icon: React.ReactNode }[] = [
    {
      id: "STRIPE",
      label: "Card",
      icon: <CreditCard className="h-6 w-6 text-brand-amber-dark" />,
    },
    {
      id: "PAYPAL",
      label: "PayPal",
      icon: <PayPalMark className="h-6 w-6 fill-[#003087]" />,
    },
    {
      id: "UPI",
      label: "UPI",
      icon: <Smartphone className="h-6 w-6 text-brand-emerald" />,
    },
  ];

  if (sessionValidating) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="flex flex-col items-center gap-3">
          <div className="h-10 w-10 animate-spin rounded-full border-4 border-brand-orange/30 border-t-brand-orange" />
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
            <div className="rounded-sm border border-gray-200 bg-white shadow-brand overflow-hidden">
              <div className="px-5 pt-5 pb-5 sm:px-8 bg-gray-100/70 border-b-2 border-gray-200/70">
                <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
                  <span className="flex items-center gap-1.5 text-xs font-semibold text-gray-700 whitespace-nowrap">
                    <ShieldCheck className="h-4 w-4 text-brand-emerald" />
                    {siteConfig.siteName} Secured
                  </span>
                  <div className="text-center">
                    <h1 className="text-lg font-extrabold tracking-tight text-gray-900 sm:text-xl">Secure Checkout</h1>
                    <p className="text-xs text-gray-500">Choose your preferred payment method</p>
                  </div>
                  {sessionCountdown !== null ? (
                    <span
                      className={cn(
                        "inline-flex items-center gap-1 rounded-full px-3 py-1 text-[11px] font-semibold tabular-nums whitespace-nowrap",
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

              {/* Payment method grid: left sidebar (method buttons) + right form */}
              <div className="flex flex-col gap-0 md:flex-row md:divide-x md:divide-gray-200">
                {/* Left sidebar — method buttons */}
                <div className="flex shrink-0 flex-row gap-2 overflow-x-auto p-4 sm:p-5 md:w-[15rem] md:flex-col md:overflow-visible md:bg-gray-50/60">
                  {methods.map((method) => {
                    const isSelected = paymentMethod === method.id;
                    return (
                      <button
                        key={method.id}
                        type="button"
                        onClick={() => {
                          setPaymentMethod(method.id);
                          setError(null);

                        }}
                        className={cn(
                          "relative flex shrink-0 items-center gap-3 rounded-sm border-2 p-3 transition-all",
                          "md:w-full md:rounded-sm",
                          isSelected
                            ? "border-brand-orange bg-brand-orange/[0.06] shadow-[0_4px_14px_rgba(245,158,11,0.18)]"
                            : "border-gray-300 hover:border-brand-orange/40 bg-white"
                        )}
                      >
                        {isSelected && (
                          <span className="absolute -right-1.5 -top-1.5 flex h-4 w-4 items-center justify-center rounded-full bg-brand-orange text-white shadow-sm">
                            <Check className="h-2.5 w-2.5 stroke-[3]" />
                          </span>
                        )}
                        {method.icon}
                        <span className="text-sm font-semibold text-gray-700">{method.label}</span>
                      </button>
                    );
                  })}

                  {paymentMethod === "STRIPE" && (
                    <div className="flex flex-col items-start gap-0.5 md:mt-auto">
                      <p className="text-[11px] text-gray-500 whitespace-nowrap">We accept all major debit &amp; credit cards</p>
                      <div className="flex items-center gap-1.5">
                        {["VISA", "Mastercard", "Amex", "UPI"].map((brandName) => (
                          <span
                            key={brandName}
                            className="rounded border border-gray-200 bg-white px-1.5 py-0.5 text-[9px] font-bold tracking-wide text-gray-500 shadow-sm"
                          >
                            {brandName}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                {/* Right side — form body */}
                <div className="flex-1 space-y-4 p-4 sm:p-6">
                  {paymentMethod === "STRIPE" && stripePromise && (
                    <Elements stripe={stripePromise}>
                      <CardPaymentForm
                        plan={plan}
                        price={price}
                        planLabel={planLabel}
                        cardholderName={cardholderName}
                        setCardholderName={setCardholderName}
                        address={address}
                        setAddress={setAddress}
                        addressLine={addressLine}
                        setAddressLine={setAddressLine}
                        addressFocus={addressFocus}
                        setAddressFocus={setAddressFocus}
                        addressLineFocus={addressLineFocus}
                        setAddressLineFocus={setAddressLineFocus}
                        onError={setError}
                      />
                    </Elements>
                  )}

                  {paymentMethod === "STRIPE" && !stripePromise && (
                    <div className="rounded-sm border border-destructive/30 bg-destructive/5 px-4 py-4 text-center">
                      <AlertCircle className="mx-auto mb-2 h-8 w-8 text-destructive" />
                      <p className="text-sm font-semibold text-gray-900">Stripe not configured</p>
                      <p className="mt-0.5 text-[11px] text-gray-500">
                        Please set NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY in your environment variables.
                      </p>
                    </div>
                  )}

                  {paymentMethod === "UPI" && (
                    <div className="space-y-4">
                      {/* UPI info card */}
                      <div className="rounded-sm border border-brand-emerald/30 bg-brand-emerald/[0.05] px-5 py-5 text-center">
                        <Smartphone className="mx-auto mb-3 h-8 w-8 text-brand-emerald" />
                        <p className="text-sm font-semibold text-gray-900">Pay via UPI</p>
                        <p className="mt-0.5 text-[11px] text-gray-500">
                          Pay with Google Pay, PhonePe, Paytm or any UPI app
                        </p>
                        <div className="mt-3 inline-flex items-center gap-2 rounded-sm border border-gray-200 bg-white px-4 py-2 shadow-sm">
                          <Smartphone className="h-3.5 w-3.5 text-brand-emerald" />
                          <span className="font-mono text-sm font-semibold text-gray-900">{process.env.NEXT_PUBLIC_UPI_ID || "business@laconai"}</span>
                        </div>

                        {/* Converted INR amount */}
                        {inrRate && (
                          <p className="mt-2 text-xs text-gray-500">
                            ≈ ₹{(price * inrRate).toFixed(2)} INR @ ₹{inrRate.toFixed(2)}/USD
                          </p>
                        )}
                        {rateLoading && (
                          <p className="mt-2 text-xs text-gray-400">Loading exchange rate...</p>
                        )}

                        {/* QR Code with INR amount */}
                        <div className="mt-4 flex justify-center">
                          <div className="rounded-sm border border-gray-200 bg-white p-2 shadow-sm">
                            <QRCodeSVG
                              value={`upi://pay?pa=${encodeURIComponent(process.env.NEXT_PUBLIC_UPI_ID || "business@laconai")}&pn=${encodeURIComponent(process.env.NEXT_PUBLIC_UPI_PAYEE_NAME || "LaconAI")}&am=${inrRate ? (price * inrRate).toFixed(2) : price.toFixed(2)}&cu=INR`}
                              size={180}
                              level="M"
                              className="block"
                            />
                          </div>
                        </div>
                      </div>

                      {/* Billing Details — same as Card */}
                      <div className="space-y-1.5">
                        <label className="text-xs font-medium text-gray-600">Billing Details</label>
                        <div className="rounded-sm bg-white">
                          <div className={cn(
                            "relative rounded-t-sm border-2 transition-all",
                            addressFocus ? "border-brand-orange/60 ring-2 ring-brand-orange/25" : "border-gray-300"
                          )}>
                            <select
                              value={address}
                              onChange={(e) => setAddress(e.target.value)}
                              onFocus={() => setAddressFocus(true)}
                              onBlur={() => setAddressFocus(false)}
                              className="w-full appearance-none bg-transparent px-3 py-2.5 pr-8 text-sm text-gray-900 outline-none"
                            >
                              <option value="" disabled>Select Country</option>
                              <option value="India">India</option>
                            </select>
                            <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                          </div>
                          <div className={cn(
                            "relative rounded-b-sm border-2 transition-all",
                            addressLineFocus ? "border-brand-orange/60 ring-2 ring-brand-orange/25" : "border-gray-300 border-t-transparent"
                          )}>
                            <input
                              value={addressLine}
                              onChange={(e) => setAddressLine(e.target.value)}
                              placeholder="Address"
                              onFocus={() => setAddressLineFocus(true)}
                              onBlur={() => setAddressLineFocus(false)}
                              className="w-full bg-transparent px-3 py-2.5 text-sm text-gray-900 placeholder:text-gray-400 outline-none"
                            />
                          </div>
                        </div>
                      </div>

                      {/* Confirm button */}
                      <Button
                        size="lg"
                        onClick={handleUpiPayment}
                        disabled={upiLoading}
                        className="h-12 w-full rounded-sm bg-gradient-to-r from-brand-orange to-brand-amber-dark text-sm font-semibold text-white shadow-[0_4px_14px_rgba(245,158,11,0.25)] hover:opacity-90"
                      >
                        {upiLoading ? "Processing..." : "Pay Now"}
                      </Button>
                    </div>
                  )}

                  {paymentMethod === "PAYPAL" && (
                    <PayPalScriptProvider options={paypalOptions}>
                      <div className="space-y-4">
                        {/* PayPal info card */}
                        <div className="rounded-sm border border-[#003087]/20 bg-[#003087]/[0.04] px-5 py-5 text-center">
                          <PayPalMark className="mx-auto mb-3 h-8 w-8 fill-[#003087]" />
                          <p className="text-sm font-semibold text-gray-900">Fast &amp; secure PayPal</p>
                          <p className="mt-0.5 text-[11px] text-gray-500">
                            You&apos;ll confirm the {formatMoney(orderTotal)} payment inside PayPal
                          </p>
                        </div>

                        {/* Billing Details — same as Card */}
                        <div className="space-y-1.5">
                          <label className="text-xs font-medium text-gray-600">Billing Details</label>
                          <div className="rounded-sm bg-white">
                            <div className={cn(
                              "relative rounded-t-sm border-2 transition-all",
                              addressFocus ? "border-brand-orange/60 ring-2 ring-brand-orange/25" : "border-gray-300"
                            )}>
                              <select
                                value={address}
                                onChange={(e) => setAddress(e.target.value)}
                                onFocus={() => setAddressFocus(true)}
                                onBlur={() => setAddressFocus(false)}
                                className="w-full appearance-none bg-transparent px-3 py-2.5 pr-8 text-sm text-gray-900 outline-none"
                              >
                                <option value="" disabled>Select Country</option>
                                {COUNTRIES.map((name) => (
                                  <option key={name} value={name}>
                                    {name}
                                  </option>
                                ))}
                              </select>
                              <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                            </div>
                            <div className={cn(
                              "relative rounded-b-sm border-2 transition-all",
                              addressLineFocus ? "border-brand-orange/60 ring-2 ring-brand-orange/25" : "border-gray-300 border-t-transparent"
                            )}>
                              <input
                                value={addressLine}
                                onChange={(e) => setAddressLine(e.target.value)}
                                placeholder="Address"
                                onFocus={() => setAddressLineFocus(true)}
                                onBlur={() => setAddressLineFocus(false)}
                                className="w-full bg-transparent px-3 py-2.5 text-sm text-gray-900 placeholder:text-gray-400 outline-none"
                              />
                            </div>
                          </div>
                        </div>

                        <PayPalButtons
                          style={{ layout: "horizontal", height: 48, tagline: false }}
                          forceReRender={[plan]}
                          createOrder={async () => {
                            if (!address.trim()) {
                              throw new Error("Please select your country.");
                            }
                            if (!addressLine.trim()) {
                              throw new Error("Please enter your billing address.");
                            }

                            const token = localStorage.getItem("token");

                            // Save billing address first
                            await fetch("/api/payment-session/billing", {
                              method: "POST",
                              headers: {
                                "Content-Type": "application/json",
                                Authorization: `Bearer ${token}`,
                              },
                              body: JSON.stringify({ country: address, address: addressLine }),
                            });

                            const res = await fetch("/api/paypal/create-order", {
                              method: "POST",
                              headers: {
                                "Content-Type": "application/json",
                                Authorization: `Bearer ${token}`,
                              },
                              body: JSON.stringify({ planName: plan, price }),
                            });
                            if (!res.ok) {
                              const err = await res.json();
                              throw new Error(err.error);
                            }
                            const order = await res.json();
                            return order.id;
                          }}
                          onApprove={async (data) => {
                            const token = localStorage.getItem("token");
                            const res = await fetch("/api/paypal/capture-order", {
                              method: "POST",
                              headers: {
                                "Content-Type": "application/json",
                                Authorization: `Bearer ${token}`,
                              },
                              body: JSON.stringify({ orderId: data.orderID, planName: plan }),
                            });

                            if (res.ok) {
                              router.push("/dashboard");
                            } else {
                              setError("Payment failed or cancelled.");
                            }
                          }}
                          onError={(err) => {
                            console.error("PayPal Error:", err);
                            setError("PayPal payment error. Please try another method.");
                          }}
                        />
                      </div>
                    </PayPalScriptProvider>
                  )}

                  {error && (
                    <p className="rounded-sm border border-destructive/30 bg-destructive/5 px-3 py-2 text-xs font-medium text-destructive">
                      {error}
                    </p>
                  )}



                </div>
              </div>

            </div>

            {/* Order summary — right sidebar */}
            <aside className="overflow-hidden rounded-sm border border-gray-200 bg-white shadow-brand lg:sticky lg:top-6">

              <div className="px-5 pt-5 pb-5 sm:px-8 bg-gray-100/70 border-b-2 border-gray-200/70">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="text-lg font-semibold text-gray-900">{planLabel} Plan</p>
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
          <div className="h-10 w-10 animate-spin rounded-full border-4 border-brand-orange/30 border-t-brand-orange" />
          <p className="text-sm text-gray-500">Loading payment...</p>
        </div>
      </div>
    }>
      <PaymentContent />
    </Suspense>
  );
}
