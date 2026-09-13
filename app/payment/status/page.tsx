"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import Link from "next/link";
import { CheckCircle2, TimerReset, ArrowLeft, ShieldCheck, Loader2, Lock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { siteConfig } from "@/lib/site-settings";

function StatusContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const reason = searchParams.get("reason") || "completed";
  const isCompleted = reason === "completed";
  const isExpired = reason === "expired";

  const [countdown, setCountdown] = useState(10);
  const siteName = siteConfig.siteName;

  useEffect(() => {
    if (countdown <= 0) {
      router.push("/dashboard");
      return;
    }
    const timer = setTimeout(() => setCountdown((c) => c - 1), 1000);
    return () => clearTimeout(timer);
  }, [countdown, router]);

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
      <div className="relative z-10 flex items-center justify-center pt-2 sm:pt-4">
        <Link href="/" className="text-lg sm:text-xl font-bold tracking-tight text-white hover:opacity-90 transition-opacity text-center">
          {siteName} - Instant Chat Support
        </Link>
      </div>

      {/* Center Card */}
      <div className="w-full max-w-md mx-auto my-auto relative z-10 space-y-6 py-6 sm:py-8">
        <div className="rounded-[6px] border border-slate-200 bg-white p-7 sm:p-9 shadow-2xl space-y-6 text-slate-900 text-center">
          {isCompleted && (
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-100 text-emerald-600">
              <CheckCircle2 className="h-7 w-7" />
            </div>
          )}
          {isExpired && (
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-amber-100 text-amber-600">
              <TimerReset className="h-7 w-7" />
            </div>
          )}

          <div className="space-y-2">
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">
              {isCompleted ? "Checkout Completed" : "Session Expired"}
            </h1>

            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
              {isCompleted
                ? "Your payment or subscription update has been successfully processed. You can now access all features on your dashboard."
                : "Your checkout session has timed out. No charges were made. Please choose a plan to proceed."}
            </p>
          </div>

          <div className="space-y-2.5 pt-2">
            <Button
              asChild
              className="w-full h-10 text-sm font-semibold rounded-[6px] bg-primary text-white hover:bg-[#2D4FD6] shadow-sm transition-all"
            >
              <Link href={isCompleted ? "/dashboard" : "/plans"}>
                {isCompleted ? "Go to Dashboard" : "Back to Subscription Plans"}
              </Link>
            </Button>

            {isCompleted && (
              <Button
                asChild
                variant="outline"
                className="w-full h-10 text-sm font-semibold rounded-[6px] border-slate-200 bg-white text-slate-700 hover:bg-slate-50 transition-all"
              >
                <Link href="/dashboard/settings">
                  <ShieldCheck className="mr-1.5 h-4 w-4 text-emerald-600" />
                  View Active Subscription
                </Link>
              </Button>
            )}
          </div>

          <p className="text-xs text-slate-400">
            Automatically redirecting to dashboard in <span className="font-semibold text-slate-700">{countdown}s</span>...
          </p>
        </div>
      </div>

      {/* Bottom Footer */}
      <div className="relative z-10 pt-4 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-white/60">
        <span>&copy; {new Date().getFullYear()} {siteName}. All rights reserved.</span>
        <span className="inline-flex items-center gap-1.5 text-white/80">
          <Lock className="h-3.5 w-3.5 text-emerald-400" />
          256-bit Encrypted Session
        </span>
      </div>
    </div>
  );
}

export default function PaymentStatusPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-surface-deep flex items-center justify-center text-white">
          <Loader2 className="h-8 w-8 animate-spin text-[#436CF4]" />
        </div>
      }
    >
      <StatusContent />
    </Suspense>
  );
}
