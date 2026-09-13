"use client";

import Image from "next/image";
import { useEffect, useState, useRef, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { FormError } from "@/components/ui/alert";
import {
  CheckCircle2,
  XCircle,
  Loader2,
  Mail,
  ArrowRight,
  ShieldCheck,
  AlertTriangle,
  Lock,
} from "lucide-react";
import { siteConfig } from "@/lib/site-settings";
import { parseApiResponse } from "@/lib/api-errors";

function VerificationContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const tokenParam = searchParams.get("token");

  const [status, setStatus] = useState<"loading" | "success" | "error">("loading");
  const [message, setMessage] = useState("");
  const hasVerifiedRef = useRef(false);

  const siteName = siteConfig.siteName;

  useEffect(() => {
    if (tokenParam && !hasVerifiedRef.current) {
      hasVerifiedRef.current = true;
      verifyEmailToken(tokenParam);
    } else if (!tokenParam) {
      setStatus("error");
      setMessage("Verification token is missing from the link.");
    }
  }, [tokenParam]);

  const verifyEmailToken = async (token: string) => {
    setStatus("loading");
    const response = await fetch("/api/auth/verify-email", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token }),
    });

    const { data, error: apiError } = await parseApiResponse<{
      success?: boolean;
      token?: string;
      error?: string;
      message?: string;
    }>(response, "Failed to verify email");

    if (apiError) {
      setStatus("error");
      setMessage(apiError);
      return;
    }

    const isVerified = data?.success === true || !!data?.token;
    if (!isVerified) {
      setStatus("error");
      setMessage("Failed to verify email token");
      return;
    }

    setStatus("success");
    setMessage(data?.message || "Email verified successfully!");
    if (data?.token) {
      localStorage.setItem("token", data.token);
      setTimeout(() => router.push("/plans"), 2000);
    }
  };

  return (
    <div className="min-h-screen bg-surface-deep flex flex-col justify-between p-4 sm:p-6 md:p-10 relative overflow-hidden text-white">
      {/* Subtle Wave SVG background graphics */}
      <div className="absolute inset-0 pointer-events-none opacity-10" aria-hidden>
        <svg className="w-full h-full" viewBox="0 0 800 800" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M-100 180 C 250 80, 450 380, 950 180" stroke="#FFFFFF" strokeWidth="1.5" />
          <path d="M-100 480 C 350 380, 550 680, 950 480" stroke="#FFFFFF" strokeWidth="1.5" />
        </svg>
      </div>

      {/* Radial Corner Glow */}
      <div className="absolute -top-24 -left-24 w-96 h-96 bg-[#436CF4]/15 rounded-full blur-3xl pointer-events-none" aria-hidden />

      {/* Top Header Bar: Site Name Centered */}
      <div className="relative z-10 flex items-center justify-center pt-2 sm:pt-4">
        <Link href="/" className="flex items-center gap-2.5 text-lg sm:text-xl font-bold tracking-tight text-white hover:opacity-90 transition-opacity text-center">
          <Image
            src="/icon.svg"
            alt={siteName}
            width={28}
            height={28}
            className="h-7 w-7 object-contain rounded-md invert"
          />
          <span>{siteName} - Instant Chat Support</span>
        </Link>
      </div>

      {/* Center Container */}
      <div className="w-full max-w-md mx-auto my-auto relative z-10 space-y-6 py-6 sm:py-8">
        
        {/* Header Badge */}
        <div className="text-center space-y-3">
          {status === "loading" && (
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-[6px] bg-blue-500/10 border border-blue-400/20 text-blue-300 w-fit mx-auto">
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
              <span className="text-[11px] font-semibold uppercase tracking-wider">VERIFYING ACCOUNT</span>
            </div>
          )}

          {status === "success" && (
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-[6px] bg-emerald-500/10 border border-emerald-400/20 text-emerald-300 w-fit mx-auto">
              <ShieldCheck className="h-3.5 w-3.5" />
              <span className="text-[11px] font-semibold uppercase tracking-wider">ACCOUNT VERIFIED</span>
            </div>
          )}

          {status === "error" && (
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-[6px] bg-amber-500/10 border border-amber-400/20 text-amber-300 w-fit mx-auto">
              <AlertTriangle className="h-3.5 w-3.5" />
              <span className="text-[11px] font-semibold uppercase tracking-wider">EMAIL VERIFICATION</span>
            </div>
          )}
        </div>

        {/* Main Card */}
        <div className="rounded-[6px] border border-slate-200/90 bg-white p-7 sm:p-9 shadow-2xl space-y-6 text-slate-900">
          
          {/* LOADING STATE */}
          {status === "loading" && (
            <div className="text-center py-6 space-y-6">
              <div className="mx-auto relative flex items-center justify-center">
                <div className="w-20 h-20 rounded-full bg-blue-50 border border-blue-100 flex items-center justify-center animate-pulse">
                  <Mail className="h-8 w-8 text-[#436CF4]" />
                </div>
                <div className="absolute inset-0 flex items-center justify-center">
                  <Loader2 className="w-24 h-24 text-[#436CF4]/30 animate-spin" />
                </div>
              </div>

              <div className="space-y-2">
                <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900">
                  Verifying your email...
                </h2>
                <p className="text-xs text-slate-600 max-w-xs mx-auto">
                  Please hold on while we validate your security token.
                </p>
              </div>

              <div className="pt-2 flex items-center justify-center gap-2 text-xs text-slate-500 font-medium">
                <Loader2 className="h-3.5 w-3.5 animate-spin text-[#436CF4]" />
                Connecting to authorization service
              </div>
            </div>
          )}

          {/* SUCCESS STATE */}
          {status === "success" && (
            <div className="text-center py-4 space-y-6">
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-100 text-emerald-600 border border-emerald-200 shadow-sm">
                <CheckCircle2 className="h-9 w-9 text-emerald-600" />
              </div>

              <div className="space-y-2">
                <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900">
                  Email Verified!
                </h2>
                <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                  {message || "Your email address has been successfully confirmed."}
                </p>
              </div>

              <div className="rounded-[6px] border border-emerald-200 bg-emerald-50/70 p-4 text-xs text-emerald-800 font-medium flex items-center justify-center gap-2">
                <Loader2 className="h-4 w-4 animate-spin text-emerald-600" />
                <span>Redirecting to plan selection...</span>
              </div>

              <Button
                onClick={() => router.push("/plans")}
                className="w-full h-10 text-sm font-semibold rounded-[6px] bg-primary text-white hover:bg-[#2D4FD6] shadow-sm transition-all flex items-center justify-center gap-2 group"
              >
                Continue Now
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
              </Button>
            </div>
          )}

          {/* ERROR STATE (NO INPUT BOX ON THIS PAGE) */}
          {status === "error" && (
            <div className="space-y-6">
              <div className="text-center space-y-3">
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-rose-100 text-rose-600 border border-rose-200">
                  <XCircle className="h-8 w-8 text-rose-600" />
                </div>
                <div className="space-y-1">
                  <h2 className="text-xl font-bold tracking-tight text-slate-900">
                    Verification Link Expired
                  </h2>
                  <p className="text-xs text-slate-600">
                    We couldn't verify your email address with the provided token.
                  </p>
                </div>
              </div>

              <FormError className="text-xs">{message}</FormError>

              {/* Action Buttons */}
              <div className="pt-3 border-t border-slate-100 space-y-2.5">
                <Link href="/verify-email" className="block">
                  <Button
                    className="w-full h-10 rounded-[6px] bg-primary text-white hover:bg-[#2D4FD6] text-sm font-semibold shadow-sm transition-all flex items-center justify-center gap-2"
                  >
                    <Mail className="h-4 w-4" />
                    Request New Verification Link
                  </Button>
                </Link>

                <Link href="/login" className="block">
                  <Button
                    variant="outline"
                    className="w-full h-10 rounded-[6px] border-slate-200 text-slate-700 hover:bg-slate-100 font-semibold text-xs"
                  >
                    Return to Sign In
                  </Button>
                </Link>
              </div>
            </div>
          )}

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

export default function VerificationPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-surface-deep flex items-center justify-center text-white">
          <Loader2 className="h-8 w-8 animate-spin text-[#436CF4]" />
        </div>
      }
    >
      <VerificationContent />
    </Suspense>
  );
}
