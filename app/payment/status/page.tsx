"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import Link from "next/link";
import { CheckCircle2, TimerReset, ArrowLeft, ShieldCheck } from "lucide-react";

function StatusContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const reason = searchParams.get("reason") || "completed";
  const isCompleted = reason === "completed";
  const isExpired = reason === "expired";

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
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-gray-50 via-white to-gray-50 px-4">
      <div className="w-full max-w-md">
        <div className="rounded-md border border-gray-200 bg-white px-8 py-12 text-center shadow-xl">
          {isCompleted && (
            <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-full bg-emerald-100">
              <CheckCircle2 className="h-8 w-8 text-emerald-600" />
            </div>
          )}
          {isExpired && (
            <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-full bg-amber-100">
              <TimerReset className="h-8 w-8 text-amber-600" />
            </div>
          )}

          <h1 className="text-2xl font-extrabold tracking-tight text-gray-900">
            {isCompleted ? "You're all done here!" : "Session expired"}
          </h1>

          <p className="mt-3 text-sm leading-relaxed text-gray-500">
            {isCompleted
              ? "You've either completed your payment or this checkout session has reached its end."
              : "Your payment session has timed out. No charges were made. Please select a plan and try again."}
          </p>

          <div className="mt-8 flex flex-col gap-3">
            <Link
              href="/plans"
              className="inline-flex items-center justify-center gap-2 rounded-md bg-gradient-to-r from-brand-orange to-brand-amber-dark px-6 py-3 text-sm font-semibold text-white shadow-[0_4px_14px_rgba(245,158,11,0.25)] transition-all hover:opacity-90"
            >
              <ArrowLeft className="h-4 w-4" />
              {isCompleted ? "Go to Dashboard" : "Select a Plan"}
            </Link>

            {isCompleted && (
              <Link
                href="/dashboard"
                className="inline-flex items-center justify-center gap-2 rounded-md border border-gray-300 bg-white px-6 py-3 text-sm font-semibold text-gray-700 transition-all hover:bg-gray-50"
              >
                <ShieldCheck className="h-4 w-4 text-brand-emerald" />
                Go to Dashboard
              </Link>
            )}
          </div>

          <p className="mt-6 text-xs text-gray-400">
            Redirecting to dashboard in {countdown}s...
          </p>
        </div>
      </div>
    </div>
  );
}

export default function PaymentStatusPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-background">
          <div className="flex flex-col items-center gap-3">
            <svg className="h-10 w-10 animate-spin text-brand-orange" viewBox="0 0 50 50">
              <circle className="opacity-20" cx="25" cy="25" r="20" fill="none" stroke="currentColor" strokeWidth="4" />
              <circle className="opacity-90" cx="25" cy="25" r="20" fill="none" stroke="currentColor" strokeWidth="4" strokeDasharray="80" strokeDashoffset="60" strokeLinecap="round" />
            </svg>
            <p className="text-sm text-gray-500">Loading...</p>
          </div>
        </div>
      }
    >
      <StatusContent />
    </Suspense>
  );
}



