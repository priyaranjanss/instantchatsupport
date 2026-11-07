"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import Link from "next/link";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import PortalFrame from "@/components/site/portal-frame";

function StatusContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const isCompleted = (searchParams.get("reason") || "completed") === "completed";
  const [countdown, setCountdown] = useState(10);

  useEffect(() => {
    if (countdown <= 0) {
      router.push("/dashboard");
      return;
    }
    const timer = setTimeout(() => setCountdown((c) => c - 1), 1000);
    return () => clearTimeout(timer);
  }, [countdown, router]);

  return (
    <PortalFrame
      context="Checkout"
      title={isCompleted ? "Payment complete" : "Checkout session expired"}
      description={
        isCompleted
          ? "Your subscription is active. Every feature on your plan is now unlocked."
          : "Your checkout timed out before payment. You were not charged."
      }
    >
      <div className="flex flex-wrap gap-3">
        <Button asChild>
          <Link href={isCompleted ? "/dashboard" : "/plans"}>{isCompleted ? "Go to dashboard" : "Choose a plan"}</Link>
        </Button>
        {isCompleted ? (
          <Button asChild variant="outline">
            <Link href="/dashboard/settings">View subscription</Link>
          </Button>
        ) : null}
      </div>
      <p className="mt-6 text-xs text-muted-foreground">Redirecting to your dashboard in {countdown}s.</p>
    </PortalFrame>
  );
}

export default function PaymentStatusPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center">
          <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
        </div>
      }
    >
      <StatusContent />
    </Suspense>
  );
}
