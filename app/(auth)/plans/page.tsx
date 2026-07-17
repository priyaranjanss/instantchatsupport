"use client";

import { useState, useEffect, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Check, MessageSquare, CreditCard, Lock, ShieldCheck, Zap, CheckCircle2 } from "lucide-react";
import Link from "next/link";
import { useSiteSettings } from "@/components/site-settings-provider";
import { PayPalScriptProvider, PayPalButtons } from "@paypal/react-paypal-js";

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

function PlansContent() {
  const router = useRouter();
  const { settings: siteSettings } = useSiteSettings();
  const [selectedPlan, setSelectedPlan] = useState<string>("STARTER");
  const [loading, setLoading] = useState(false);
  const [user, setUser] = useState<any>(null);
  const [plans, setPlans] = useState<PlansData>({});
  const [plansLoading, setPlansLoading] = useState(true);
  const [globalPriceIds, setGlobalPriceIds] = useState<Record<string, string>>({});
  const [paymentMethod, setPaymentMethod] = useState<"STRIPE" | "PAYPAL">("PAYPAL");

  useEffect(() => {
    // Check if user is authenticated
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

    // Fetch subscription plans from database (with Stripe Price IDs)
    const fetchPlans = async () => {
      try {
        const token = localStorage.getItem("token");
        if (!token) {
          setPlansLoading(false);
          return;
        }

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

            if (data.subscriptionPlans.STARTER) {
              plansData.STARTER = {
                price: data.subscriptionPlans.STARTER.price || 0,
                features: data.subscriptionPlans.STARTER.features || [],
                stripePriceId: data.subscriptionPlans.STARTER.stripePriceId || "",
                name: data.subscriptionPlans.STARTER.name || null,
                description: data.subscriptionPlans.STARTER.description || null,
                limits: data.subscriptionPlans.STARTER.limits || null,
              };
            }

            if (data.subscriptionPlans.PROFESSIONAL) {
              plansData.PROFESSIONAL = {
                price: data.subscriptionPlans.PROFESSIONAL.price || 0,
                features: data.subscriptionPlans.PROFESSIONAL.features || [],
                stripePriceId: data.subscriptionPlans.PROFESSIONAL.stripePriceId || "",
                name: data.subscriptionPlans.PROFESSIONAL.name || null,
                description: data.subscriptionPlans.PROFESSIONAL.description || null,
                limits: data.subscriptionPlans.PROFESSIONAL.limits || null,
              };
            }

            if (data.subscriptionPlans.ENTERPRISE) {
              plansData.ENTERPRISE = {
                price: data.subscriptionPlans.ENTERPRISE.price || 0,
                features: data.subscriptionPlans.ENTERPRISE.features || [],
                stripePriceId: data.subscriptionPlans.ENTERPRISE.stripePriceId || "",
                name: data.subscriptionPlans.ENTERPRISE.name || null,
                description: data.subscriptionPlans.ENTERPRISE.description || null,
                limits: data.subscriptionPlans.ENTERPRISE.limits || null,
              };
            }

            setPlans(plansData);

            // Also check for global stripe price IDs if returned
            if (data.stripePriceIds) {
              setGlobalPriceIds(data.stripePriceIds);
            }
          }
        } else {
          // If admin endpoint fails, try public endpoint (without Stripe IDs usually, but let's check site-settings)
          await fetchPublicSettings();
        }
      } catch (error) {
        console.error("Error fetching plans:", error);
        await fetchPublicSettings();
      } finally {
        setPlansLoading(false);
      }
    };

    const fetchPublicSettings = async () => {
      try {
        const publicResponse = await fetch("/api/site-settings");
        if (publicResponse.ok) {
          const publicData = await publicResponse.json();

          if (publicData.stripePriceIds) {
            setGlobalPriceIds(publicData.stripePriceIds);
          }

          if (publicData.subscriptionPlans) {
            // Map public data to PlansData structure
            const plansData: PlansData = {};
            if (publicData.subscriptionPlans.STARTER) plansData.STARTER = publicData.subscriptionPlans.STARTER;
            if (publicData.subscriptionPlans.PROFESSIONAL) plansData.PROFESSIONAL = publicData.subscriptionPlans.PROFESSIONAL;
            if (publicData.subscriptionPlans.ENTERPRISE) plansData.ENTERPRISE = publicData.subscriptionPlans.ENTERPRISE;
            setPlans(plansData);
          }
        }
      } catch (publicError) {
        console.error("Error fetching public plans:", publicError);
      }
    }

    fetchPlans();
  }, [router]);

  const handleContinue = async () => {
    if (paymentMethod === "PAYPAL") {
      // Logic handled by PayPal buttons
      return;
    }

    setLoading(true);

    try {
      // Get Stripe Price ID from database
      const priceId = getPriceId(selectedPlan);
      if (!priceId) {
        alert("Stripe Price ID not configured for this plan. Please contact support.");
        setLoading(false);
        return;
      }
      await createCheckoutSession(priceId, selectedPlan);
    } catch (error: any) {
      console.error("Error:", error);
      alert(error.message || "Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const createCheckoutSession = async (priceId: string, planName: string) => {
    const token = localStorage.getItem("token");
    const res = await fetch("/api/stripe/create-checkout", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        priceId,
        planName,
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
  };

  const getPriceId = (plan: string): string => {
    // 1. Check specific plan data
    const planData = plans[plan as keyof PlansData];
    if (planData?.stripePriceId) {
      return planData.stripePriceId;
    }

    // 2. Check global price IDs (fetched from site-settings)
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

  const paypalInitialOptions = {
    clientId: process.env.NEXT_PUBLIC_PAYPAL_CLIENT_ID || "sb",
    currency: "USD",
    intent: "capture",
  };

  if (!user || plansLoading) {
    return <div className="min-h-screen flex items-center justify-center">Loading...</div>;
  }

  // Default plans if API doesn't return data (matching homepage defaults)
  const defaultPlans: PlansData = {
    STARTER: { price: 29, features: ["Advanced AI", "Live Support", "Basic Reports"], limits: { maxChatbots: 3, maxConversationsPerMonth: 500, maxMessagesPerConversation: 500, maxAiResponsesPerMonth: 2000, maxLeadsPerMonth: 250 } },
    PROFESSIONAL: { price: 79, features: ["Premium AI", "Priority Support", "Advanced Reports", "Custom Training"], limits: { maxChatbots: 10, maxConversationsPerMonth: 2000, maxMessagesPerConversation: 1000, maxAiResponsesPerMonth: 10000, maxLeadsPerMonth: 1000 } },
    ENTERPRISE: { price: 199, features: ["Custom AI Model", "VIP Support", "API Access", "Custom Integration"], limits: { maxChatbots: -1, maxConversationsPerMonth: -1, maxMessagesPerConversation: -1, maxAiResponsesPerMonth: -1, maxLeadsPerMonth: -1 } },
  };

  const displayPlans = Object.keys(plans).length > 0 ? plans : defaultPlans;

  return (
    <PayPalScriptProvider options={paypalInitialOptions}>
      <div className="min-h-screen flex flex-col items-center justify-center px-4 py-8 bg-muted/30">
        <div className="w-full max-w-7xl">
          <div className="flex justify-center mb-6">
            <Link href="/" className="flex items-center space-x-2">
              <MessageSquare className="h-10 w-10 text-primary" />
              <span className="text-3xl font-bold">{siteSettings.siteName || "ChatFlow"}</span>
            </Link>
          </div>

          <div className="text-center mb-8">
            <h1 className="text-3xl md:text-4xl font-bold mb-3 text-foreground">Choose Your Plan</h1>
            <p className="text-base text-muted-foreground max-w-2xl mx-auto">
              Select the plan that best fits your needs. Scale as you grow.
            </p>
          </div>

          {/* Payment Method Selection */}
          <div className="max-w-4xl mx-auto mb-10">
            <h2 className="text-lg font-semibold mb-4 text-center">Payment Method</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Stripe Card */}
              <div
                className={`cursor-pointer rounded-xl border-2 p-4 transition-all hover:bg-muted/50 ${paymentMethod === "STRIPE" ? "border-primary bg-primary/5 shadow-md" : "border-border"}`}
                onClick={() => setPaymentMethod("STRIPE")}
              >
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    <div className={`p-2 rounded-full ${paymentMethod === "STRIPE" ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"}`}>
                      <CreditCard className="h-5 w-5" />
                    </div>
                    <div>
                      <h3 className="font-semibold text-foreground">Credit/Debit Card</h3>
                      <p className="text-sm text-muted-foreground">Visa, Mastercard, Amex</p>
                    </div>
                  </div>
                  {paymentMethod === "STRIPE" && (
                    <CheckCircle2 className="h-5 w-5 text-primary" />
                  )}
                </div>
              </div>

              {/* PayPal Card */}
              <div
                className={`relative cursor-pointer rounded-xl border-2 p-4 transition-all hover:bg-muted/50 ${paymentMethod === "PAYPAL" ? "border-[#003087] bg-blue-50/50 shadow-md" : "border-border"}`}
                onClick={() => setPaymentMethod("PAYPAL")}
              >
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    <div className={`p-2 rounded-full ${paymentMethod === "PAYPAL" ? "bg-[#003087] text-white" : "bg-muted text-muted-foreground"}`}>
                      <svg className="h-5 w-5 fill-current" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path d="M7.076 21.337l.794-3.957.18-.846h2.24c3.415 0 6.096-1.503 6.904-5.323.004-.018.008-.035.012-.054.437-2.073-.42-3.6-2.5-4.436-.02-.007-.038-.015-.058-.022-1.397-.504-3.238-.68-5.312-.68H4.675a1.144 1.144 0 0 0-1.125.92L1.002 19.98a.573.573 0 0 0 .564.686h3.93c.36 0 .666-.25.736-.596l.844-4.22.846-4.223 2.067-10.35zM22.023 8.35c-1.07-4.332-5.18-6.195-10.22-6.195H7.788c-1.56 0-2.887 1.162-3.085 2.705l-.01.05-.008.068-1.745 8.72h2.24c3.415 0 6.096-1.503 6.904-5.323.004-.018.008-.035.012-.054.34-1.616-.07-2.85-1.12-3.66.023-.002.046-.005.07-.008.452-.055.91-.082 1.368-.082 4.135 0 7.42 1.832 7.61 5.674z" /></svg>
                    </div>
                    <div>
                      <h3 className="font-semibold text-foreground">PayPal Account</h3>
                      <div className="flex items-center gap-2">
                        <p className="text-sm text-muted-foreground">Fast & secure checkout</p>
                      </div>
                    </div>
                  </div>
                  {paymentMethod === "PAYPAL" && (
                    <CheckCircle2 className="h-5 w-5 text-[#003087]" />
                  )}
                </div>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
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

              if (paymentMethod === "STRIPE" && siteSettings.trialEnabled) {
                allFeatures.push(`${siteSettings.trialDays ?? 14}-day Free Trial`);
              }

              return (
                <Card className={`relative h-full flex flex-col transition-all duration-300 hover:shadow-lg ${selectedPlan === "STARTER" ? "border-primary border-2 shadow-lg scale-105" : "border-2"}`}>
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
                      <span className="text-4xl font-bold text-foreground">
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

                    <Button
                      variant={selectedPlan === "STARTER" ? "default" : "outline"}
                      className="w-full font-semibold h-11"
                      onClick={() => setSelectedPlan("STARTER")}
                    >
                      {selectedPlan === "STARTER" ? "Selected" : "Select"}
                    </Button>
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

              if (paymentMethod === "STRIPE" && siteSettings.trialEnabled) {
                allFeatures.push(`${siteSettings.trialDays ?? 14}-day Free Trial`);
              }

              return (
                <Card className={`relative h-full flex flex-col transition-all duration-300 hover:shadow-lg ${selectedPlan === "PROFESSIONAL" ? "border-primary border-2 shadow-lg scale-105" : "border-2"}`}>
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
                      <span className="text-4xl font-bold text-foreground">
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
                    <Button
                      variant={selectedPlan === "PROFESSIONAL" ? "default" : "outline"}
                      className="w-full font-semibold h-11"
                      onClick={() => setSelectedPlan("PROFESSIONAL")}
                    >
                      {selectedPlan === "PROFESSIONAL" ? "Selected" : "Select"}
                    </Button>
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

              if (paymentMethod === "STRIPE" && siteSettings.trialEnabled) {
                allFeatures.push(`${siteSettings.trialDays ?? 14}-day Free Trial`);
              }

              return (
                <Card className={`relative h-full flex flex-col transition-all duration-300 hover:shadow-lg ${selectedPlan === "ENTERPRISE" ? "border-primary border-2 shadow-lg scale-105" : "border-2"}`}>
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
                      <span className="text-4xl font-bold text-foreground">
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
                    <Button
                      variant={selectedPlan === "ENTERPRISE" ? "default" : "outline"}
                      className="w-full font-semibold h-11"
                      onClick={() => setSelectedPlan("ENTERPRISE")}
                    >
                      {selectedPlan === "ENTERPRISE" ? "Selected" : "Select"}
                    </Button>
                  </CardContent>
                </Card>
              );
            })()}
          </div>

          <div className="flex justify-center flex-col items-center">
            {paymentMethod === "STRIPE" ? (
              <div className="w-full max-w-md space-y-4">
                <Button size="lg" onClick={handleContinue} disabled={loading} className="w-full text-lg h-12 shadow-lg bg-emerald-600 hover:bg-emerald-700 text-white">
                  <Lock className="h-5 w-5 mr-2" />
                  {loading ? "Processing..." : "Complete Secure Checkout"}
                </Button>

                <div className="flex flex-col items-center justify-center space-y-2 mt-4 text-xs text-muted-foreground">
                  <div className="flex items-center gap-4">
                    <div className="flex items-center gap-1"><ShieldCheck className="h-4 w-4 text-emerald-600" /> 256-bit SSL</div>
                    <div className="flex items-center gap-1"><Check className="h-4 w-4 text-emerald-600" /> PCI Compliant</div>
                    <div className="flex items-center gap-1"><Zap className="h-4 w-4 text-emerald-600" /> Instant Access</div>
                  </div>
                  <p>Your payment information is encrypted and secure</p>
                </div>
              </div>
            ) : (
              <div className="w-full max-w-md space-y-4">
                <PayPalButtons
                  style={{ layout: "horizontal", height: 48, tagline: false }}
                  forceReRender={[selectedPlan]} // Re-render when plan changes
                  createOrder={async (data, actions) => {
                    const token = localStorage.getItem("token");
                    const plan = plans[selectedPlan as keyof PlansData];
                    const price = plan?.price || 0;

                    // Basic check
                    if (price <= 0) {
                      throw new Error("Invalid price");
                    }

                    const res = await fetch("/api/paypal/create-order", {
                      method: "POST",
                      headers: {
                        "Content-Type": "application/json",
                        "Authorization": `Bearer ${token}`
                      },
                      body: JSON.stringify({
                        planName: selectedPlan,
                        price: price
                      })
                    });
                    if (!res.ok) {
                      const err = await res.json();
                      throw new Error(err.error);
                    }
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
                        planName: selectedPlan
                      })
                    });

                    if (res.ok) {
                      alert("Payment successful! Redirecting...");
                      router.push("/dashboard");
                    } else {
                      alert("Payment failed or cancelled.");
                    }
                  }}
                  onError={(err) => {
                    console.error("PayPal Error:", err);
                    alert("PayPal payment error.");
                  }}
                />
                <div className="flex flex-col items-center justify-center space-y-2 mt-4 text-xs text-muted-foreground">
                  <div className="flex items-center gap-4">
                    <div className="flex items-center gap-1"><ShieldCheck className="h-4 w-4 text-emerald-600" /> 256-bit SSL</div>
                    <div className="flex items-center gap-1"><Check className="h-4 w-4 text-emerald-600" /> PCI Compliant</div>
                    <div className="flex items-center gap-1"><Zap className="h-4 w-4 text-emerald-600" /> Instant Access</div>
                  </div>
                  <p>Your payment information is encrypted and secure</p>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </PayPalScriptProvider>
  );
}

export default function PlansPage() {
  return (
    <Suspense fallback={<div className="min-h-screen flex items-center justify-center">Loading...</div>}>
      <PlansContent />
    </Suspense>
  );
}
