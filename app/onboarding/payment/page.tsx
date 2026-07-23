"use client";

import { useState, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { CreditCard, Loader2, Shield, Zap } from "lucide-react";

export default function OnboardingPayment() {
    const router = useRouter();
    const searchParams = useSearchParams();
    const [loading, setLoading] = useState(false);
    const [plan, setPlan] = useState<string | null>(null);
    const [trialSettings, setTrialSettings] = useState({ enabled: true, days: 14 });

    useEffect(() => {
        // Fetch trial settings
        fetch("/api/site-settings")
            .then(res => res.json())
            .then(data => {
                setTrialSettings({
                    enabled: data.trialEnabled ?? true,
                    days: data.trialDays ?? 14
                });
            })
            .catch(err => console.error("Failed to fetch settings:", err));

        const planParam = searchParams.get("plan") || localStorage.getItem("selectedPlan");
        if (!planParam) {
            router.push("/onboarding/select-plan");
            return;
        }
        setPlan(planParam);
    }, [searchParams, router]);

    const getPlanDetails = (planName: string) => {
        const plans: Record<string, { name: string; price: number }> = {
            STARTER: { name: "Starter", price: 19 },
            PROFESSIONAL: { name: "Professional", price: 49 },
            ENTERPRISE: { name: "Enterprise", price: 149 },
        };
        return plans[planName] || plans.STARTER;
    };

    const handleContinue = async () => {
        if (!plan) return;

        setLoading(true);
        try {
            const token = localStorage.getItem("token");

            // Stripe price ID'lerini map et
            const priceIdMap: Record<string, string> = {
                STARTER: process.env.NEXT_PUBLIC_STRIPE_STARTER_PRICE_ID || "",
                PROFESSIONAL: process.env.NEXT_PUBLIC_STRIPE_PROFESSIONAL_PRICE_ID || "",
                ENTERPRISE: process.env.NEXT_PUBLIC_STRIPE_ENTERPRISE_PRICE_ID || "",
            };

            const res = await fetch("/api/stripe/create-checkout", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${token}`,
                },
                body: JSON.stringify({
                    priceId: priceIdMap[plan],
                    planName: plan,
                }),
            });

            const data = await res.json();

            if (res.ok && data.url) {
                window.location.href = data.url;
            } else {
                alert(data.error || "Failed to start checkout");
                setLoading(false);
            }
        } catch (error) {
            console.error("Checkout error:", error);
            alert("An error occurred. Please try again.");
            setLoading(false);
        }
    };

    if (!plan) {
        return <div className="min-h-screen flex items-center justify-center">
            <Loader2 className="h-8 w-8 animate-spin" />
        </div>;
    }

    const planDetails = getPlanDetails(plan);

    return (
        <div className="min-h-screen flex items-center justify-center bg-background bg-brand-mesh p-4">
            <Card className="max-w-2xl w-full">
                <CardHeader className="text-center">
                    <div className="flex justify-center mb-4">
                        <div className="p-3 bg-primary/10 rounded-full">
                            <CreditCard className="h-8 w-8 text-primary" />
                        </div>
                    </div>
                    <CardTitle className="text-size-page-title">Complete Your Signup</CardTitle>
                    <CardDescription className="text-base">
                        {trialSettings.enabled
                            ? `Add payment method to start your ${trialSettings.days}-day free trial`
                            : "Add payment method to complete your subscription"}
                    </CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                    {/* Selected Plan */}
                    <div className="bg-gradient-to-r from-secondary/60 to-background border-2 border-primary/20 rounded-lg p-6 text-center">
                        <h3 className="text-size-page-title text-foreground mb-2">
                            {planDetails.name} Plan
                        </h3>
                        <div className="text-size-price text-primary mb-2">
                            ${planDetails.price}
                            <span className="text-base font-normal text-muted-foreground">/month</span>
                        </div>
                        <p className="text-sm text-primary font-semibold">
                            {trialSettings.enabled
                                ? `${trialSettings.days} days free, then $${planDetails.price}/month`
                                : `Billed monthly at $${planDetails.price}`}
                        </p>
                    </div>

                    {/* Benefits */}
                    <div className="grid md:grid-cols-3 gap-4">
                        <div className="text-center p-4 bg-white rounded-lg border">
                            <Zap className="h-6 w-6 text-primary mx-auto mb-2" />
                            <h3 className="font-semibold text-sm">
                                {trialSettings.enabled ? `${trialSettings.days} Days Free` : "Instant Access"}
                            </h3>
                            <p className="text-xs text-muted-foreground mt-1">
                                {trialSettings.enabled ? "Full access during trial" : "Start using immediately"}
                            </p>
                        </div>
                        <div className="text-center p-4 bg-white rounded-lg border">
                            <Shield className="h-6 w-6 text-green-600 mx-auto mb-2" />
                            <h3 className="font-semibold text-sm">
                                {trialSettings.enabled ? "No Charges" : "Secure Payment"}
                            </h3>
                            <p className="text-xs text-muted-foreground mt-1">
                                {trialSettings.enabled ? "Card won't be charged yet" : "Encrypted transaction"}
                            </p>
                        </div>
                        <div className="text-center p-4 bg-white rounded-lg border">
                            <CreditCard className="h-6 w-6 text-blue-600 mx-auto mb-2" />
                            <h3 className="font-semibold text-sm">Cancel Anytime</h3>
                            <p className="text-xs text-muted-foreground mt-1">
                                {trialSettings.enabled ? "Before trial ends, no charge" : "No long-term contract"}
                            </p>
                        </div>
                    </div>

                    {/* CTA */}
                    <Button
                        onClick={handleContinue}
                        disabled={loading}
                        className="w-full bg-gradient-to-r from-primary to-accent hover:opacity-90 text-white py-6 text-lg"
                    >
                        {loading ? (
                            <>
                                <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                                Loading...
                            </>
                        ) : (
                            <>
                                <CreditCard className="mr-2 h-5 w-5" />
                                {trialSettings.enabled
                                    ? `Start ${trialSettings.days}-Day Free Trial`
                                    : `Pay $${planDetails.price} & Start Now`}
                            </>
                        )}
                    </Button>

                    <div className="text-center space-y-2">
                        <p className="text-xs text-muted-foreground">
                            By continuing, you agree to our Terms of Service and Privacy Policy.
                        </p>
                        <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => router.push("/onboarding/select-plan")}
                            className="text-primary"
                        >
                            ← Change Plan
                        </Button>
                    </div>
                </CardContent>
            </Card>
        </div>
    );
}
