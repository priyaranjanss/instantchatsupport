"use client";

import { useEffect, useState, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import DashboardLayout from "@/components/dashboard-layout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { PasswordInput } from "@/components/ui/password-input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { PayPalScriptProvider, PayPalButtons } from "@paypal/react-paypal-js";
import {
  Save,
  CreditCard,
  Check,
  Zap as ZapIcon,
  Users,
  Bot,
  MessageSquare,
  AlertTriangle,
  User,
  Lock,
  Crown,
  Shield,
  Trash2,
  Sparkles
} from "lucide-react";
import { PremiumProtection } from "@/components/route-protection";
import { useSiteSettings } from "@/components/site-settings-provider";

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
  STARTER?: SubscriptionPlan;
  PROFESSIONAL?: SubscriptionPlan;
  ENTERPRISE?: SubscriptionPlan;
}

function SettingsContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { settings: siteSettings } = useSiteSettings();
  const [user, setUser] = useState<any>({
    name: "",
    email: "",
  });
  const [subscription, setSubscription] = useState<any>({
    plan: "FREE",
    status: "TRIALING",
    currentPeriodEnd: null,
  });
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);
  const [checkoutLoading, setCheckoutLoading] = useState(false);
  const [plans, setPlans] = useState<PlansData>({});
  const [plansLoading, setPlansLoading] = useState(true);
  const [selectedPlan, setSelectedPlan] = useState<string>("STARTER");
  const [globalPriceIds, setGlobalPriceIds] = useState<Record<string, string>>({});
  const [paymentMethod, setPaymentMethod] = useState<"STRIPE" | "PAYPAL">("STRIPE");

  // Trial settings come from siteSettings context now mostly, but we can keep local state if needed or direct access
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
          headers: {
            Authorization: `Bearer ${token}`,
          },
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
    const token = localStorage.getItem("token");
    if (token) {
      try {
        const payload = JSON.parse(atob(token.split(".")[1]));
        setUser({ name: payload.name || "", email: payload.email });
        fetchSubscription();
        fetchPlans();
      } catch (error) {
        console.error("Token parse error:", error);
        setLoading(false);
      }
    } else {
      setLoading(false);
    }
  }, []);

  const fetchPlans = async () => {
    try {
      const token = localStorage.getItem("token");

      // Fetch subscription plans from database (with Stripe Price IDs)
      const response = await fetch("/api/subscription-plans", {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (response.ok) {
        const data = await response.json();
        if (data.subscriptionPlans) {
          // Map the data to our PlansData structure
          const plansData: PlansData = {};
          if (data.subscriptionPlans.STARTER) plansData.STARTER = data.subscriptionPlans.STARTER;
          if (data.subscriptionPlans.PROFESSIONAL) plansData.PROFESSIONAL = data.subscriptionPlans.PROFESSIONAL;
          if (data.subscriptionPlans.ENTERPRISE) plansData.ENTERPRISE = data.subscriptionPlans.ENTERPRISE;

          setPlans(plansData);

          // Also check for global stripe price IDs if returned
          if (data.stripePriceIds) {
            setGlobalPriceIds(data.stripePriceIds);
          }
        }
      }
    } catch (error) {
      console.error("Error fetching plans:", error);
    } finally {
      setPlansLoading(false);
    }
  };

  const fetchSubscription = async () => {
    try {
      const token = localStorage.getItem("token");
      const res = await fetch("/api/user/subscription", {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (res.ok) {
        const data = await res.json();
        setSubscription(data);
      }
    } catch (error) {
      console.error("Fetch subscription error:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    setSaving(true);
    setTimeout(() => {
      setSaving(false);
      alert("Settings saved!");
    }, 1000);
  };

  const getPriceId = (plan: string): string => {
    // 1. Check specific plan data
    const planData = plans[plan as keyof PlansData];
    if (planData?.stripePriceId) {
      return planData.stripePriceId;
    }

    // 2. Check global price IDs (from state fetched from plans api or public settings)
    if (globalPriceIds[plan]) {
      return globalPriceIds[plan];
    }

    // 3. Fallback to hardcoded values or env vars
    switch (plan) {
      case "STARTER":
        return process.env.NEXT_PUBLIC_STRIPE_STARTER_PRICE_ID || "price_1SMwhVRQaURCYhnIHfj20Uli";
      case "PROFESSIONAL":
        return process.env.NEXT_PUBLIC_STRIPE_PROFESSIONAL_PRICE_ID || "price_1SK4HCRQaURCYhnIbSRN9Qqh";
      case "ENTERPRISE":
        return process.env.NEXT_PUBLIC_STRIPE_ENTERPRISE_PRICE_ID || "price_1SK4HcRQaURCYhnIZxKbXVFs";
      default:
        return "";
    }
  };

  const handleUpgrade = async (plan: string) => {
    if (paymentMethod === "PAYPAL") {
      return;
    }

    setCheckoutLoading(true);

    try {
      const token = localStorage.getItem("token");
      const priceId = getPriceId(plan);

      if (!priceId) {
        throw new Error("Invalid plan selected or missing Price ID");
      }

      const res = await fetch("/api/stripe/create-checkout", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          priceId,
          planName: plan,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Failed to create checkout session");
      }

      if (data.url) {
        window.location.href = data.url;
      } else {
        throw new Error("No checkout URL returned from Stripe");
      }
    } catch (error: any) {
      console.error("Checkout error:", error);
      alert(error.message || "Failed to create checkout session. Please try again.");
    } finally {
      setCheckoutLoading(false);
    }
  };

  const handleCancelSubscription = async () => {
    if (!confirm("Are you sure you want to cancel your subscription? You will lose access to premium features at the end of your billing period.")) {
      return;
    }

    try {
      const token = localStorage.getItem("token");
      const res = await fetch("/api/stripe/cancel-subscription", {
        method: "POST",
        headers: {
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

  // Default plans if API doesn't return data
  const defaultPlans: PlansData = {
    STARTER: { price: 29, features: ["Advanced AI", "Live Support", "Basic Reports"], name: "STARTER", limits: { maxChatbots: 3, maxConversationsPerMonth: 500, maxMessagesPerConversation: 500, maxAiResponsesPerMonth: 2000, maxLeadsPerMonth: 250 } },
    PROFESSIONAL: { price: 79, features: ["Premium AI", "Priority Support", "Advanced Reports", "Custom Training"], name: "PROFESSIONAL", limits: { maxChatbots: 10, maxConversationsPerMonth: 2000, maxMessagesPerConversation: 1000, maxAiResponsesPerMonth: 10000, maxLeadsPerMonth: 1000 } },
    ENTERPRISE: { price: 199, features: ["Custom AI Model", "VIP Support", "API Access", "Custom Integration"], name: "ENTERPRISE", limits: { maxChatbots: -1, maxConversationsPerMonth: -1, maxMessagesPerConversation: -1, maxAiResponsesPerMonth: -1, maxLeadsPerMonth: -1 } },
  };

  const displayPlans = Object.keys(plans).length > 0 ? plans : defaultPlans;

  const paypalInitialOptions = {
    clientId: process.env.NEXT_PUBLIC_PAYPAL_CLIENT_ID || "sb", // "sb" for sandbox
    currency: "USD",
    intent: "capture",
  };

  return (
    <PayPalScriptProvider options={paypalInitialOptions}>
      <PremiumProtection>
        <DashboardLayout>
          <div className="space-y-6 max-w-6xl">
            {/* Header */}
            <div>
              <h1 className="text-size-page-title bg-gradient-to-r from-brand-blue-light to-brand-blue-dark bg-clip-text text-transparent">
                Settings
              </h1>
              <p className="text-size-muted mt-1">
                Manage your account, subscription, and preferences
              </p>
            </div>

            {subscription.isDemoAccount && (
              <div className="rounded-xl border border-brand-blue/20 bg-gradient-to-r from-brand-blue/5 to-brand-cyan/5 px-4 py-3 text-sm text-gray-700">
                <span className="font-semibold text-brand-blue">Demo account.</span>{" "}
                You have full Pro access to explore the product. Email, password, and billing cannot be changed so this demo stays available for everyone.
              </div>
            )}

            {/* Tabs */}
            <Tabs defaultValue="account" className="space-y-6">
              <TabsList className="grid w-full grid-cols-3 lg:w-auto lg:inline-grid">
                <TabsTrigger value="account" className="gap-2">
                  <User className="h-4 w-4" />
                  <span className="hidden sm:inline">Account</span>
                </TabsTrigger>
                <TabsTrigger value="subscription" className="gap-2">
                  <Crown className="h-4 w-4" />
                  <span className="hidden sm:inline">Subscription</span>
                </TabsTrigger>
                <TabsTrigger value="security" className="gap-2">
                  <Lock className="h-4 w-4" />
                  <span className="hidden sm:inline">Security</span>
                </TabsTrigger>
              </TabsList>

              {/* Account Tab */}
              <TabsContent value="account" className="space-y-6">
                <Card className="border-primary/20">
                  <CardHeader className="bg-gradient-to-r from-primary/5 to-secondary/60">
                    <CardTitle className="flex items-center gap-2">
                      <User className="h-5 w-5 text-primary" />
                      Profile Information
                    </CardTitle>
                    <CardDescription>
                      Update your personal information and account details
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4 pt-6">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label htmlFor="name">Full Name</Label>
                        <Input
                          id="name"
                          value={user.name}
                          onChange={(e) => setUser({ ...user, name: e.target.value })}
                          className="border-primary/20 focus:border-primary"
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="email">Email Address</Label>
                        <Input
                          id="email"
                          type="email"
                          value={user.email}
                          onChange={(e) => setUser({ ...user, email: e.target.value })}
                          disabled={!!subscription.isDemoAccount}
                          className="border-primary/20 focus:border-primary disabled:opacity-70"
                        />
                        {subscription.isDemoAccount && (
                          <p className="text-xs text-muted-foreground">
                            Demo email cannot be changed.
                          </p>
                        )}
                      </div>
                    </div>
                    <Button
                      onClick={handleSave}
                      disabled={saving}
                      className="bg-primary hover:opacity-90"
                    >
                      <Save className="mr-2 h-4 w-4" />
                      {saving ? "Saving..." : "Save Changes"}
                    </Button>
                  </CardContent>
                </Card>
              </TabsContent>

              {/* Subscription Tab */}
              <TabsContent value="subscription" className="space-y-6">
                {/* Current Plan Overview */}
                <Card className="border-primary/30 bg-gradient-to-br from-primary/5 to-secondary/60">
                  <CardContent className="pt-6">
                    <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                      <div>
                        <div className="flex items-center gap-3 mb-2">
                          <Crown className="h-6 w-6 text-primary" />
                          <h3 className="text-xl font-bold">
                            {subscription.plan === "STARTER" && "Starter Plan"}
                            {subscription.plan === "PROFESSIONAL" && "Professional Plan"}
                            {subscription.plan === "ENTERPRISE" && "Enterprise Plan"}
                            {subscription.plan === "FREE" && "Free Plan"}
                          </h3>
                          <Badge
                            variant={subscription.status === "ACTIVE" ? "default" : "outline"}
                            className={subscription.status === "ACTIVE" ? "bg-green-500" : ""}
                          >
                            {subscription.status === "ACTIVE" && "Active"}
                            {subscription.status === "TRIALING" && "Trial"}
                            {subscription.status === "PAST_DUE" && "Past Due"}
                            {subscription.status === "CANCELED" && "Canceled"}
                          </Badge>
                        </div>
                        <p className="text-sm text-muted-foreground">
                          {subscription.plan === "STARTER" && "3 Chatbots • 500 Conversations/month"}
                          {subscription.plan === "PROFESSIONAL" && "10 Chatbots • 2,000 Conversations/month"}
                          {subscription.plan === "ENTERPRISE" && "Unlimited Chatbots • Unlimited Conversations"}
                          {subscription.plan === "FREE" && "1 Chatbot • 50 Conversations/month • 200 AI Responses/month"}
                        </p>
                        {subscription.currentPeriodEnd && (
                          <p className="text-xs text-muted-foreground mt-2">
                            {subscription.status === "TRIALING" ? (
                              <>
                                <span className="font-semibold text-primary">
                                  Trial ends: {new Date(subscription.currentPeriodEnd).toLocaleDateString()}
                                </span>
                                {" "}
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

                {/* Payment Method Selector */}
                <div className="flex justify-center my-6">
                  <div className="bg-white p-1 rounded-lg border shadow-sm inline-flex">
                    <button
                      onClick={() => setPaymentMethod("STRIPE")}
                      className={`flex items-center gap-2 px-4 py-2 rounded-md transition-all ${paymentMethod === "STRIPE" ? "bg-primary text-white shadow" : "text-gray-600 hover:bg-gray-100"}`}
                    >
                      <CreditCard className="h-4 w-4" />
                      <span className="font-medium">Credit Card (Stripe)</span>
                    </button>
                    <button
                      onClick={() => setPaymentMethod("PAYPAL")}
                      className={`flex items-center gap-2 px-4 py-2 rounded-md transition-all ${paymentMethod === "PAYPAL" ? "bg-[#003087] text-white shadow" : "text-gray-600 hover:bg-gray-100"}`}
                    >
                      <svg className="h-4 w-4 fill-current" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path d="M7.076 21.337l.794-3.957.18-.846h2.24c3.415 0 6.096-1.503 6.904-5.323.004-.018.008-.035.012-.054.437-2.073-.42-3.6-2.5-4.436-.02-.007-.038-.015-.058-.022-1.397-.504-3.238-.68-5.312-.68H4.675a1.144 1.144 0 0 0-1.125.92L1.002 19.98a.573.573 0 0 0 .564.686h3.93c.36 0 .666-.25.736-.596l.844-4.22.846-4.223 2.067-10.35zM22.023 8.35c-1.07-4.332-5.18-6.195-10.22-6.195H7.788c-1.56 0-2.887 1.162-3.085 2.705l-.01.05-.008.068-1.745 8.72h2.24c3.415 0 6.096-1.503 6.904-5.323.004-.018.008-.035.012-.054.34-1.616-.07-2.85-1.12-3.66.023-.002.046-.005.07-.008.452-.055.91-.082 1.368-.082 4.135 0 7.42 1.832 7.61 5.674z" /></svg>
                      <span className="font-medium">PayPal</span>
                    </button>
                  </div>
                </div>

                {/* Pricing Plans */}
                <div className="grid md:grid-cols-3 gap-6">
                  {/* Starter Plan */}
                  {displayPlans.STARTER && (() => {
                    const formatLimit = (value: number | undefined | null) => {
                      if (value === null || value === undefined) return null;
                      if (value === -1) return "Unlimited";
                      return value.toLocaleString('en-US');
                    };

                    const allFeatures: string[] = [];

                    if (displayPlans.STARTER.limits) {
                      if (displayPlans.STARTER.limits.maxChatbots !== undefined) {
                        const chatbotText = formatLimit(displayPlans.STARTER.limits.maxChatbots);
                        if (chatbotText) {
                          allFeatures.push(`${chatbotText === "Unlimited" ? "Unlimited" : chatbotText} Chatbot${chatbotText === "1" || chatbotText === "Unlimited" ? "" : "s"}`);
                        }
                      }
                      if (displayPlans.STARTER.limits.maxConversationsPerMonth !== undefined) {
                        const convText = formatLimit(displayPlans.STARTER.limits.maxConversationsPerMonth);
                        if (convText) {
                          allFeatures.push(`${convText} Conversation${convText === "1" || convText === "Unlimited" ? "" : "s"}/month`);
                        }
                      }
                      if (displayPlans.STARTER.limits.maxMessagesPerConversation !== undefined) {
                        const msgText = formatLimit(displayPlans.STARTER.limits.maxMessagesPerConversation);
                        if (msgText) {
                          allFeatures.push(`${msgText} Message${msgText === "1" || msgText === "Unlimited" ? "" : "s"}/conversation`);
                        }
                      }
                      if (displayPlans.STARTER.limits.maxAiResponsesPerMonth !== undefined) {
                        const aiText = formatLimit(displayPlans.STARTER.limits.maxAiResponsesPerMonth);
                        if (aiText) {
                          allFeatures.push(`${aiText} AI Response${aiText === "1" || aiText === "Unlimited" ? "" : "s"}/month`);
                        }
                      }
                      if (displayPlans.STARTER.limits.maxLeadsPerMonth !== undefined) {
                        const leadText = formatLimit(displayPlans.STARTER.limits.maxLeadsPerMonth);
                        if (leadText) {
                          allFeatures.push(`${leadText} Lead${leadText === "1" || leadText === "Unlimited" ? "" : "s"}/month`);
                        }
                      }
                    }

                    allFeatures.push(...(displayPlans.STARTER.features || []));

                    if (paymentMethod === "STRIPE" && trialEnabled) {
                      allFeatures.push(`${trialDays}-day Free Trial`);
                    }

                    // Check if this is current plan
                    const isCurrentPlan = subscription.plan === "STARTER";

                    return (
                      <Card className={`relative flex flex-col transition-all duration-300 hover:shadow-lg ${selectedPlan === "STARTER" ? "border-primary border-2 shadow-lg scale-105" : "border-2"}`}>
                        <CardHeader className="pb-4">
                          <div className="flex items-center justify-between mb-2">
                            <CardTitle className="text-xl font-bold">
                              {displayPlans.STARTER.name || "Starter"}
                            </CardTitle>
                            <Badge variant="default" className="bg-primary">Popular</Badge>
                          </div>
                          {displayPlans.STARTER.description && (
                            <p className="text-sm text-muted-foreground mb-3">{displayPlans.STARTER.description}</p>
                          )}
                          <div className="flex items-baseline gap-1">
                            <span className="text-size-price text-foreground">
                              ${displayPlans.STARTER.price}
                            </span>
                            <span className="text-sm font-normal text-muted-foreground">/mo</span>
                          </div>
                        </CardHeader>
                        <CardContent className="flex-1 flex flex-col">
                          <ul className="space-y-3 mb-6 flex-1">
                            {allFeatures.map((feature, index) => (
                              <li key={index} className="flex items-start text-sm">
                                <Check className="h-5 w-5 mr-2 text-primary shrink-0 mt-0.5" />
                                <span className="text-foreground">{feature}</span>
                              </li>
                            ))}
                          </ul>

                          {paymentMethod === "STRIPE" ? (
                            <Button
                              variant={isCurrentPlan ? "outline" : (selectedPlan === "STARTER" ? "default" : "outline")}
                              className="w-full font-semibold h-11"
                              disabled={isCurrentPlan}
                              onClick={() => {
                                setSelectedPlan("STARTER");
                                if (!isCurrentPlan) handleUpgrade("STARTER");
                              }}
                            >
                              {isCurrentPlan ? "Current Plan" : (selectedPlan === "STARTER" ? "Upgrade to Starter" : "Select")}
                            </Button>
                          ) : (
                            // PayPal button logic for this card if selected
                            selectedPlan === "STARTER" && !isCurrentPlan ? (
                              <div className="w-full h-11">
                                <PayPalButtons
                                  style={{ layout: "horizontal", height: 44 }}
                                  forceReRender={[displayPlans.STARTER.price, "STARTER"]}
                                  createOrder={async (data, actions) => {
                                    const token = localStorage.getItem("token");
                                    const res = await fetch("/api/paypal/create-order", {
                                      method: "POST",
                                      headers: {
                                        "Content-Type": "application/json",
                                        "Authorization": `Bearer ${token}`
                                      },
                                      body: JSON.stringify({
                                        planName: "STARTER",
                                        price: displayPlans.STARTER?.price
                                      })
                                    });
                                    if (!res.ok) throw new Error("Order creation failed");
                                    const order = await res.json();
                                    return order.id;
                                  }}
                                  onApprove={async (data, actions) => {
                                    const token = localStorage.getItem("token");
                                    const res = await fetch("/api/paypal/capture-order", {
                                      method: "POST",
                                      headers: {
                                        "Content-Type": "application/json",
                                        "Authorization": `Bearer ${token}`
                                      },
                                      body: JSON.stringify({
                                        orderId: data.orderID,
                                        planName: "STARTER"
                                      })
                                    });
                                    if (res.ok) {
                                      alert("Payment successful!");
                                      fetchSubscription();
                                    } else alert("Payment failed.");
                                  }}
                                />
                              </div>
                            ) : (
                              <Button
                                variant={isCurrentPlan ? "outline" : "outline"}
                                className="w-full font-semibold h-11"
                                disabled={isCurrentPlan}
                                onClick={() => setSelectedPlan("STARTER")}
                              >
                                {isCurrentPlan ? "Current Plan" : "Select with PayPal"}
                              </Button>
                            )
                          )}
                        </CardContent>
                      </Card>
                    );
                  })()}

                  {/* Professional Plan */}
                  {displayPlans.PROFESSIONAL && (() => {
                    const formatLimit = (value: number | undefined | null) => {
                      if (value === null || value === undefined) return null;
                      if (value === -1) return "Unlimited";
                      return value.toLocaleString('en-US');
                    };

                    const allFeatures: string[] = [];

                    if (displayPlans.PROFESSIONAL.limits) {
                      if (displayPlans.PROFESSIONAL.limits.maxChatbots !== undefined) {
                        const chatbotText = formatLimit(displayPlans.PROFESSIONAL.limits.maxChatbots);
                        if (chatbotText) {
                          allFeatures.push(`${chatbotText === "Unlimited" ? "Unlimited" : chatbotText} Chatbot${chatbotText === "1" || chatbotText === "Unlimited" ? "" : "s"}`);
                        }
                      }
                      if (displayPlans.PROFESSIONAL.limits.maxConversationsPerMonth !== undefined) {
                        const convText = formatLimit(displayPlans.PROFESSIONAL.limits.maxConversationsPerMonth);
                        if (convText) {
                          allFeatures.push(`${convText} Conversation${convText === "1" || convText === "Unlimited" ? "" : "s"}/month`);
                        }
                      }
                      if (displayPlans.PROFESSIONAL.limits.maxMessagesPerConversation !== undefined) {
                        const msgText = formatLimit(displayPlans.PROFESSIONAL.limits.maxMessagesPerConversation);
                        if (msgText) {
                          allFeatures.push(`${msgText} Message${msgText === "1" || msgText === "Unlimited" ? "" : "s"}/conversation`);
                        }
                      }
                      if (displayPlans.PROFESSIONAL.limits.maxAiResponsesPerMonth !== undefined) {
                        const aiText = formatLimit(displayPlans.PROFESSIONAL.limits.maxAiResponsesPerMonth);
                        if (aiText) {
                          allFeatures.push(`${aiText} AI Response${aiText === "1" || aiText === "Unlimited" ? "" : "s"}/month`);
                        }
                      }
                      if (displayPlans.PROFESSIONAL.limits.maxLeadsPerMonth !== undefined) {
                        const leadText = formatLimit(displayPlans.PROFESSIONAL.limits.maxLeadsPerMonth);
                        if (leadText) {
                          allFeatures.push(`${leadText} Lead${leadText === "1" || leadText === "Unlimited" ? "" : "s"}/month`);
                        }
                      }
                    }

                    allFeatures.push(...(displayPlans.PROFESSIONAL.features || []));

                    if (paymentMethod === "STRIPE" && trialEnabled) {
                      allFeatures.push(`${trialDays}-day Free Trial`);
                    }

                    const isCurrentPlan = subscription.plan === "PROFESSIONAL";

                    return (
                      <Card className={`relative flex flex-col transition-all duration-300 hover:shadow-lg ${selectedPlan === "PROFESSIONAL" ? "border-primary border-2 shadow-lg scale-105" : "border-2"}`}>
                        <CardHeader className="pb-4">
                          <div className="flex items-center justify-between mb-2">
                            <CardTitle className="text-xl font-bold">
                              {displayPlans.PROFESSIONAL.name || "Professional"}
                            </CardTitle>
                            <Badge variant="secondary" className="bg-primary/10 text-primary bg-primary/10 text-primary">Best Value</Badge>
                          </div>
                          {displayPlans.PROFESSIONAL.description && (
                            <p className="text-sm text-muted-foreground mb-3">{displayPlans.PROFESSIONAL.description}</p>
                          )}
                          <div className="flex items-baseline gap-1">
                            <span className="text-size-price text-foreground">
                              ${displayPlans.PROFESSIONAL.price}
                            </span>
                            <span className="text-sm font-normal text-muted-foreground">/mo</span>
                          </div>
                        </CardHeader>
                        <CardContent className="flex-1 flex flex-col">
                          <ul className="space-y-3 mb-6 flex-1">
                            {allFeatures.map((feature, index) => (
                              <li key={index} className="flex items-start text-sm">
                                <Check className="h-5 w-5 mr-2 text-primary shrink-0 mt-0.5" />
                                <span className="text-foreground">{feature}</span>
                              </li>
                            ))}
                          </ul>
                          {paymentMethod === "STRIPE" ? (
                            <Button
                              variant={isCurrentPlan ? "outline" : (selectedPlan === "PROFESSIONAL" ? "default" : "outline")}
                              className="w-full font-semibold h-11"
                              disabled={isCurrentPlan}
                              onClick={() => {
                                setSelectedPlan("PROFESSIONAL");
                                if (!isCurrentPlan) handleUpgrade("PROFESSIONAL");
                              }}
                            >
                              {isCurrentPlan ? "Current Plan" : (selectedPlan === "PROFESSIONAL" ? "Upgrade to Professional" : "Select")}
                            </Button>
                          ) : (
                            // PayPal button logic for this card if selected
                            selectedPlan === "PROFESSIONAL" && !isCurrentPlan ? (
                              <div className="w-full h-11">
                                <PayPalButtons
                                  style={{ layout: "horizontal", height: 44 }}
                                  forceReRender={[displayPlans.PROFESSIONAL.price, "PROFESSIONAL"]}
                                  createOrder={async (data, actions) => {
                                    const token = localStorage.getItem("token");
                                    const res = await fetch("/api/paypal/create-order", {
                                      method: "POST",
                                      headers: {
                                        "Content-Type": "application/json",
                                        "Authorization": `Bearer ${token}`
                                      },
                                      body: JSON.stringify({
                                        planName: "PROFESSIONAL",
                                        price: displayPlans.PROFESSIONAL?.price
                                      })
                                    });
                                    if (!res.ok) throw new Error("Order creation failed");
                                    const order = await res.json();
                                    return order.id;
                                  }}
                                  onApprove={async (data, actions) => {
                                    const token = localStorage.getItem("token");
                                    const res = await fetch("/api/paypal/capture-order", {
                                      method: "POST",
                                      headers: {
                                        "Content-Type": "application/json",
                                        "Authorization": `Bearer ${token}`
                                      },
                                      body: JSON.stringify({
                                        orderId: data.orderID,
                                        planName: "PROFESSIONAL"
                                      })
                                    });
                                    if (res.ok) {
                                      alert("Payment successful!");
                                      fetchSubscription();
                                    } else alert("Payment failed.");
                                  }}
                                />
                              </div>
                            ) : (
                              <Button
                                variant={isCurrentPlan ? "outline" : "outline"}
                                className="w-full font-semibold h-11"
                                disabled={isCurrentPlan}
                                onClick={() => setSelectedPlan("PROFESSIONAL")}
                              >
                                {isCurrentPlan ? "Current Plan" : "Select with PayPal"}
                              </Button>
                            )
                          )}
                        </CardContent>
                      </Card>
                    );
                  })()}

                  {/* Enterprise Plan */}
                  {displayPlans.ENTERPRISE && (() => {
                    const formatLimit = (value: number | undefined | null) => {
                      if (value === null || value === undefined) return null;
                      if (value === -1) return "Unlimited";
                      return value.toLocaleString('en-US');
                    };

                    const allFeatures: string[] = [];

                    if (displayPlans.ENTERPRISE.limits) {
                      if (displayPlans.ENTERPRISE.limits.maxChatbots !== undefined) {
                        const chatbotText = formatLimit(displayPlans.ENTERPRISE.limits.maxChatbots);
                        if (chatbotText) {
                          allFeatures.push(`${chatbotText === "Unlimited" ? "Unlimited" : chatbotText} Chatbot${chatbotText === "1" || chatbotText === "Unlimited" ? "" : "s"}`);
                        }
                      }
                      if (displayPlans.ENTERPRISE.limits.maxConversationsPerMonth !== undefined) {
                        const convText = formatLimit(displayPlans.ENTERPRISE.limits.maxConversationsPerMonth);
                        if (convText) {
                          allFeatures.push(`${convText} Conversation${convText === "1" || convText === "Unlimited" ? "" : "s"}/month`);
                        }
                      }
                      if (displayPlans.ENTERPRISE.limits.maxMessagesPerConversation !== undefined) {
                        const msgText = formatLimit(displayPlans.ENTERPRISE.limits.maxMessagesPerConversation);
                        if (msgText) {
                          allFeatures.push(`${msgText} Message${msgText === "1" || msgText === "Unlimited" ? "" : "s"}/conversation`);
                        }
                      }
                      if (displayPlans.ENTERPRISE.limits.maxAiResponsesPerMonth !== undefined) {
                        const aiText = formatLimit(displayPlans.ENTERPRISE.limits.maxAiResponsesPerMonth);
                        if (aiText) {
                          allFeatures.push(`${aiText} AI Response${aiText === "1" || aiText === "Unlimited" ? "" : "s"}/month`);
                        }
                      }
                      if (displayPlans.ENTERPRISE.limits.maxLeadsPerMonth !== undefined) {
                        const leadText = formatLimit(displayPlans.ENTERPRISE.limits.maxLeadsPerMonth);
                        if (leadText) {
                          allFeatures.push(`${leadText} Lead${leadText === "1" || leadText === "Unlimited" ? "" : "s"}/month`);
                        }
                      }
                    }

                    allFeatures.push(...(displayPlans.ENTERPRISE.features || []));

                    if (paymentMethod === "STRIPE" && trialEnabled) {
                      allFeatures.push(`${trialDays}-day Free Trial`);
                    }

                    const isCurrentPlan = subscription.plan === "ENTERPRISE";

                    return (
                      <Card className={`relative flex flex-col transition-all duration-300 hover:shadow-lg ${selectedPlan === "ENTERPRISE" ? "border-primary border-2 shadow-lg scale-105" : "border-2"}`}>
                        <CardHeader className="pb-4">
                          <div className="flex items-center justify-between mb-2">
                            <CardTitle className="text-xl font-bold">
                              {displayPlans.ENTERPRISE.name || "Enterprise"}
                            </CardTitle>
                          </div>
                          {displayPlans.ENTERPRISE.description && (
                            <p className="text-sm text-muted-foreground mb-3">{displayPlans.ENTERPRISE.description}</p>
                          )}
                          <div className="flex items-baseline gap-1">
                            <span className="text-size-price text-foreground">
                              ${displayPlans.ENTERPRISE.price}
                            </span>
                            <span className="text-sm font-normal text-muted-foreground">/mo</span>
                          </div>
                        </CardHeader>
                        <CardContent className="flex-1 flex flex-col">
                          <ul className="space-y-3 mb-6 flex-1">
                            {allFeatures.map((feature, index) => (
                              <li key={index} className="flex items-start text-sm">
                                <Check className="h-5 w-5 mr-2 text-primary shrink-0 mt-0.5" />
                                <span className="text-foreground">{feature}</span>
                              </li>
                            ))}
                          </ul>
                          {paymentMethod === "STRIPE" ? (
                            <Button
                              variant={isCurrentPlan ? "outline" : (selectedPlan === "ENTERPRISE" ? "default" : "outline")}
                              className="w-full font-semibold h-11"
                              disabled={isCurrentPlan}
                              onClick={() => {
                                setSelectedPlan("ENTERPRISE");
                                if (!isCurrentPlan) handleUpgrade("ENTERPRISE");
                              }}
                            >
                              {isCurrentPlan ? "Current Plan" : (selectedPlan === "ENTERPRISE" ? "Upgrade to Enterprise" : "Select")}
                            </Button>
                          ) : (
                            // PayPal button logic for this card if selected
                            selectedPlan === "ENTERPRISE" && !isCurrentPlan ? (
                              <div className="w-full h-11">
                                <PayPalButtons
                                  style={{ layout: "horizontal", height: 44 }}
                                  forceReRender={[displayPlans.ENTERPRISE.price, "ENTERPRISE"]}
                                  createOrder={async (data, actions) => {
                                    const token = localStorage.getItem("token");
                                    const res = await fetch("/api/paypal/create-order", {
                                      method: "POST",
                                      headers: {
                                        "Content-Type": "application/json",
                                        "Authorization": `Bearer ${token}`
                                      },
                                      body: JSON.stringify({
                                        planName: "ENTERPRISE",
                                        price: displayPlans.ENTERPRISE?.price
                                      })
                                    });
                                    if (!res.ok) throw new Error("Order creation failed");
                                    const order = await res.json();
                                    return order.id;
                                  }}
                                  onApprove={async (data, actions) => {
                                    const token = localStorage.getItem("token");
                                    const res = await fetch("/api/paypal/capture-order", {
                                      method: "POST",
                                      headers: {
                                        "Content-Type": "application/json",
                                        "Authorization": `Bearer ${token}`
                                      },
                                      body: JSON.stringify({
                                        orderId: data.orderID,
                                        planName: "ENTERPRISE"
                                      })
                                    });
                                    if (res.ok) {
                                      alert("Payment successful!");
                                      fetchSubscription();
                                    } else alert("Payment failed.");
                                  }}
                                />
                              </div>
                            ) : (
                              <Button
                                variant={isCurrentPlan ? "outline" : "outline"}
                                className="w-full font-semibold h-11"
                                disabled={isCurrentPlan}
                                onClick={() => setSelectedPlan("ENTERPRISE")}
                              >
                                {isCurrentPlan ? "Current Plan" : "Select with PayPal"}
                              </Button>
                            )
                          )}
                        </CardContent>
                      </Card>
                    );
                  })()}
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
              </TabsContent>

              {/* Security Tab */}
              <TabsContent value="security" className="space-y-6">
                <Card className="border-primary/20">
                  <CardHeader className="bg-gradient-to-r from-primary/5 to-secondary/60">
                    <CardTitle className="flex items-center gap-2">
                      <Lock className="h-5 w-5 text-primary" />
                      Change Password
                    </CardTitle>
                    <CardDescription>
                      {subscription.isDemoAccount
                        ? "Demo account passwords are fixed so visitors can always sign in."
                        : "Update your password regularly to keep your account secure"}
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4 pt-6">
                    {subscription.isDemoAccount ? (
                      <p className="text-sm text-muted-foreground">
                        Password changes are disabled on demo accounts.
                      </p>
                    ) : (
                      <>
                    <div className="space-y-2">
                      <Label htmlFor="current">Current Password</Label>
                      <PasswordInput
                        id="current"
                        className="border-primary/20 focus:border-primary"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="new">New Password</Label>
                      <PasswordInput
                        id="new"
                        className="border-primary/20 focus:border-primary"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="confirm">Confirm New Password</Label>
                      <PasswordInput
                        id="confirm"
                        className="border-primary/20 focus:border-primary"
                      />
                    </div>
                    <Button className="bg-primary hover:opacity-90">
                      <Lock className="mr-2 h-4 w-4" />
                      Update Password
                    </Button>
                      </>
                    )}
                  </CardContent>
                </Card>

                <Card className="border-red-300 bg-red-50/50">
                  <CardHeader>
                    <CardTitle className="text-red-900 flex items-center gap-2">
                      <Trash2 className="h-5 w-5" />
                      Danger Zone
                    </CardTitle>
                    <CardDescription className="text-red-700">
                      Permanent actions - please be careful
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-3">
                      <p className="text-sm text-red-800">
                        Once you delete your account, there is no going back. All your data, chatbots, and conversations will be permanently deleted.
                      </p>
                      <Button variant="destructive">
                        <Trash2 className="mr-2 h-4 w-4" />
                        Delete Account
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              </TabsContent>
            </Tabs>
          </div>
        </DashboardLayout>
      </PremiumProtection>
    </PayPalScriptProvider>
  );
}

export default function SettingsPage() {
  return (
    <Suspense fallback={<div className="min-h-screen flex items-center justify-center">Loading...</div>}>
      <SettingsContent />
    </Suspense>
  );
}
