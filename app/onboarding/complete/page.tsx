"use client";

import { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { CheckCircle2, Loader2, XCircle } from "lucide-react";
import { FormError } from "@/components/ui/alert";
import { requestJson } from "@/lib/api-errors";

export default function CompleteOnboarding() {
    const router = useRouter();
    const searchParams = useSearchParams();
    const sessionId = searchParams.get("session_id");

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState(false);
    const [trialDays, setTrialDays] = useState(14);

    useEffect(() => {
        // Fetch trial days
        fetch("/api/site-settings")
            .then(res => res.json())
            .then(data => setTrialDays(data.trialDays || 14))
            .catch(err => console.error("Failed to fetch trial days:", err));
    }, []);

    useEffect(() => {
        if (!sessionId) {
            setError("No session ID provided");
            setLoading(false);
            return;
        }

        completeTrial();
    }, [sessionId]);

    const completeTrial = async () => {
        const token = localStorage.getItem("token");
        const { error: apiError } = await requestJson(
            "/api/stripe/complete-free-trial-setup",
            {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${token}`,
                },
                body: JSON.stringify({ sessionId }),
            },
            "Failed to complete trial setup"
        );

        if (apiError) {
            setError(apiError);
        } else {
            setSuccess(true);
            setTimeout(() => router.push("/dashboard"), 2000);
        }
        setLoading(false);
    };

    return (
        <div className="min-h-screen flex items-center justify-center bg-background bg-brand-mesh p-4">
            <Card className="max-w-md w-full">
                <CardHeader className="text-center">
                    <CardTitle className="text-size-page-title">
                        {loading && "Setting up your trial..."}
                        {success && "Welcome aboard! 🎉"}
                        {error && "Setup Failed"}
                    </CardTitle>
                    <CardDescription>
                        {loading && "Please wait while we activate your account"}
                        {success && `Your ${trialDays}-day free trial has been activated`}
                        {error && "We encountered an issue"}
                    </CardDescription>
                </CardHeader>
                <CardContent className="text-center">
                    {loading && (
                        <div className="flex flex-col items-center gap-4">
                            <Loader2 className="h-12 w-12 animate-spin text-primary" />
                            <p className="text-sm text-muted-foreground">
                                Activating your trial account...
                            </p>
                        </div>
                    )}

                    {success && (
                        <div className="flex flex-col items-center gap-4">
                            <CheckCircle2 className="h-16 w-16 text-green-500" />
                            <div className="space-y-2">
                                <p className="text-sm text-muted-foreground">
                                    ✅ Payment method added
                                </p>
                                <p className="text-sm text-muted-foreground">
                                    ✅ {trialDays}-day trial activated
                                </p>
                                <p className="text-sm text-muted-foreground">
                                    ✅ No charges until trial ends
                                </p>
                            </div>
                            <p className="text-xs text-muted-foreground mt-4">
                                Redirecting to dashboard...
                            </p>
                        </div>
                    )}

                    {error && (
                        <div className="flex flex-col items-center gap-4">
                            <XCircle className="h-16 w-16 text-destructive" />
                            <FormError className="w-full text-left">{error}</FormError>
                            <Button
                                onClick={() => router.push("/onboarding/payment")}
                                variant="outline"
                            >
                                Try Again
                            </Button>
                        </div>
                    )}
                </CardContent>
            </Card>
        </div>
    );
}
