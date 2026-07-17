"use client";

import { useEffect, useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Sparkles, X } from "lucide-react";

const SESSION_KEY = "subscription_disclaimer_dismissed";

export const SUBSCRIPTION_DISCLAIMER_SESSION_KEY = SESSION_KEY;

type SubscriptionDisclaimerCardProps = {
  visible: boolean;
  message?: string;
};

export function SubscriptionDisclaimerCard({
  visible,
  message,
}: SubscriptionDisclaimerCardProps) {
  const [show, setShow] = useState(false);

  useEffect(() => {
    if (!visible) {
      setShow(false);
      return;
    }
    const dismissed = sessionStorage.getItem(SESSION_KEY) === "true";
    setShow(!dismissed);
  }, [visible]);

  if (!show) return null;

  const dismiss = () => {
    sessionStorage.setItem(SESSION_KEY, "true");
    setShow(false);
  };

  return (
    <Card className="mb-6 border-brand-orange/25 bg-gradient-to-br from-brand-orange/[0.06] via-white to-brand-blue/[0.04] shadow-brand">
      <CardContent className="p-5 sm:p-6">
        <div className="flex gap-4">
          <div className="hidden sm:flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-brand-orange/15 text-brand-orange">
            <Sparkles className="h-5 w-5" />
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="font-semibold text-base sm:text-lg mb-1">
                  Browse freely — upgrade to unlock actions
                </h3>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  {message ||
                    "You can explore the dashboard and preview features. Creating chatbots, saving changes, and sending messages requires an active plan."}
                </p>
              </div>
              <Button
                variant="ghost"
                size="icon"
                className="h-8 w-8 shrink-0 text-muted-foreground hover:text-foreground"
                onClick={dismiss}
                aria-label="Dismiss"
              >
                <X className="h-4 w-4" />
              </Button>
            </div>
            <div className="mt-3">
              <Button size="sm" variant="outline" onClick={dismiss}>
                Got it
              </Button>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
