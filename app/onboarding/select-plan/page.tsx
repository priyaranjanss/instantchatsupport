"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Check, Crown, Shield, Zap } from "lucide-react";

export default function SelectPlan() {
    const router = useRouter();
    const [selectedPlan, setSelectedPlan] = useState<string | null>(null);
    const [loading, setLoading] = useState(false);
    const [trialSettings, setTrialSettings] = useState({ enabled: true, days: 14 });

    useEffect(() => {
        fetch("/api/site-settings")
            .then(res => res.json())
            .then(data => {
                setTrialSettings({
                    enabled: data.trialEnabled ?? true,
                    days: data.trialDays ?? 14
                });
            })
            .catch(err => console.error("Failed to fetch settings:", err));
    }, []);

    const plans = [
        {
            name: "STARTER",
            displayName: "Starter",
            price: 19,
            icon: Zap,
            gradient: "from-blue-500 to-cyan-500",
            features: [
                "3 Chatbots",
                "500 Conversations/month",
                "2,000 AI Responses/month",
                "250 Leads/month",
                "Email Support",
                "Standard AI Models",
                "Standard AI Models",
                trialSettings.enabled ? `${trialSettings.days}-day Free Trial` : "Instant Access"
            ]
        },
        {
            name: "PROFESSIONAL",
            displayName: "Professional",
            price: 49,
            icon: Crown,
            gradient: "from-primary to-accent",
            popular: true,
            features: [
                "10 Chatbots",
                "2,000 Conversations/month",
                "10,000 AI Responses/month",
                "1,000 Leads/month",
                "Priority Support",
                "Custom Training",
                "Advanced AI Models",
                "Advanced AI Models",
                trialSettings.enabled ? `${trialSettings.days}-day Free Trial` : "Instant Access"
            ]
        },
        {
            name: "ENTERPRISE",
            displayName: "Enterprise",
            price: 149,
            icon: Shield,
            gradient: "from-pink-500 to-orange-500",
            features: [
                "Unlimited Chatbots",
                "Unlimited Conversations",
                "Unlimited AI Responses",
                "Unlimited Leads",
                "Dedicated Support",
                "Custom Integration",
                "White Labeling",
                "All AI Models",
                "All AI Models",
                trialSettings.enabled ? `${trialSettings.days}-day Free Trial` : "Instant Access"
            ]
        }
    ];

    const handleContinue = async () => {
        if (!selectedPlan) {
            alert("Please select a plan");
            return;
        }

        setLoading(true);

        // Plan seçimini localStorage'a kaydet
        localStorage.setItem("selectedPlan", selectedPlan);

        // Ödeme sayfasına yönlendir
        router.push(`/onboarding/payment?plan=${selectedPlan}`);
    };

    return (
        <div className="min-h-screen bg-background bg-brand-mesh p-4 py-12">
            <div className="max-w-6xl mx-auto">
                {/* Header */}
                <div className="text-center mb-12">
                    <h1 className="text-4xl font-bold bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent mb-4">
                        Choose Your Plan
                    </h1>
                    <p className="text-lg text-muted-foreground">
                        {trialSettings.enabled
                            ? `Start with a ${trialSettings.days}-day free trial. No charges until trial ends.`
                            : "Select a plan to get started immediately."}
                    </p>
                </div>

                {/* Plans Grid */}
                <div className="grid md:grid-cols-3 gap-6 mb-8">
                    {plans.map((plan) => {
                        const Icon = plan.icon;
                        const isSelected = selectedPlan === plan.name;

                        return (
                            <Card
                                key={plan.name}
                                onClick={() => setSelectedPlan(plan.name)}
                                className={`relative cursor-pointer transition-all hover:shadow-xl ${isSelected ? 'ring-2 ring-primary shadow-lg' : 'border-gray-200'
                                    } ${plan.popular ? 'ring-2 ring-primary' : ''}`}
                            >
                                {plan.popular && (
                                    <div className="absolute top-0 right-0">
                                        <div className="bg-primary text-white text-xs font-bold px-3 py-1 rounded-bl-lg">
                                            POPULAR
                                        </div>
                                    </div>
                                )}

                                <CardHeader className="text-center pb-4">
                                    <div className={`inline-flex p-3 rounded-full bg-gradient-to-r ${plan.gradient} mx-auto mb-4`}>
                                        <Icon className="h-8 w-8 text-white" />
                                    </div>
                                    <CardTitle className="text-2xl">{plan.displayName}</CardTitle>
                                    <div className="mt-4">
                                        <span className="text-4xl font-bold">${plan.price}</span>
                                        <span className="text-muted-foreground">/month</span>
                                    </div>
                                    <p className="text-sm text-primary font-semibold mt-2">
                                        {trialSettings.enabled
                                            ? `${trialSettings.days} days free, then $${plan.price}/mo`
                                            : `$${plan.price}/mo billed monthly`}
                                    </p>
                                </CardHeader>

                                <CardContent className="space-y-4">
                                    <ul className="space-y-3">
                                        {plan.features.map((feature, idx) => (
                                            <li key={idx} className="flex items-start gap-2">
                                                <Check className="h-5 w-5 text-green-500 flex-shrink-0 mt-0.5" />
                                                <span className="text-sm">{feature}</span>
                                            </li>
                                        ))}
                                    </ul>

                                    <Button
                                        variant={isSelected ? "default" : "outline"}
                                        className={`w-full ${isSelected ? `bg-gradient-to-r ${plan.gradient} text-white border-0` : ''}`}
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            setSelectedPlan(plan.name);
                                        }}
                                    >
                                        {isSelected ? "Selected" : "Select Plan"}
                                    </Button>
                                </CardContent>
                            </Card>
                        );
                    })}
                </div>

                {/* Continue Button */}
                <div className="text-center">
                    <Button
                        onClick={handleContinue}
                        disabled={!selectedPlan || loading}
                        size="lg"
                        className="bg-gradient-to-r from-primary to-accent hover:opacity-90 text-white px-12 py-6 text-lg"
                    >
                        {loading ? "Loading..." : "Continue to Payment"}
                    </Button>
                </div>

                {/* Info */}
                <p className="text-center text-sm text-muted-foreground mt-8">
                    {trialSettings.enabled
                        ? `✓ ${trialSettings.days}-day free trial • ✓ No credit card charge during trial • ✓ Cancel anytime`
                        : "✓ Instant access • ✓ Secure payment • ✓ Cancel anytime"}
                </p>
            </div>
        </div>
    );
}
