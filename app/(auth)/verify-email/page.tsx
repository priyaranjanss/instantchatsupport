"use client";

import Image from "next/image";
import { useEffect, useState, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { FormError } from "@/components/ui/alert";
import {
  CheckCircle2,
  Loader2,
  Mail,
  ArrowRight,
  AlertTriangle,
  RefreshCw,
  Lock,
} from "lucide-react";
import { siteConfig } from "@/lib/site-settings";
import { requestJson } from "@/lib/api-errors";

function VerifyEmailContent() {
  const searchParams = useSearchParams();
  const emailParam = searchParams.get("email");

  const [email, setEmail] = useState<string>(emailParam || "");
  const [resending, setResending] = useState(false);
  const [resendError, setResendError] = useState<string | null>(null);
  const [resendSuccess, setResendSuccess] = useState(false);
  const [emailSentStatus, setEmailSentStatus] = useState<boolean>(true);
  const [verificationUrl, setVerificationUrl] = useState<string>("");
  const [resendCooldown, setResendCooldown] = useState<number>(0);

  const siteName = siteConfig.siteName;

  const getStorageKey = (emailStr: string) => `lacon_resend_until_${emailStr.trim().toLowerCase()}`;

  // Calculate real remaining seconds from stored timestamp
  const syncCooldown = (targetEmail?: string) => {
    const activeEmail = targetEmail || email;
    if (!activeEmail || !activeEmail.trim()) return;
    try {
      const storedUntil = localStorage.getItem(getStorageKey(activeEmail));
      if (storedUntil) {
        const untilMs = parseInt(storedUntil, 10);
        const remaining = Math.max(0, Math.ceil((untilMs - Date.now()) / 1000));
        setResendCooldown(remaining);
        if (remaining <= 0) {
          localStorage.removeItem(getStorageKey(activeEmail));
        }
      }
    } catch {
      // Ignore storage errors
    }
  };

  const startCooldown = (seconds: number, targetEmail?: string) => {
    const activeEmail = targetEmail || email;
    const untilMs = Date.now() + seconds * 1000;
    setResendCooldown(seconds);
    if (activeEmail && activeEmail.trim()) {
      try {
        localStorage.setItem(getStorageKey(activeEmail), untilMs.toString());
      } catch {
        // Ignore storage errors
      }
    }
  };

  useEffect(() => {
    if (emailParam) {
      setEmail(emailParam);
    }
  }, [emailParam]);

  // Sync on initial load and when email changes
  useEffect(() => {
    syncCooldown();
  }, [email]);

  // Timer interval + window focus/tab visibility handler
  useEffect(() => {
    const checkTimer = () => syncCooldown();

    const interval = setInterval(checkTimer, 1000);
    window.addEventListener("focus", checkTimer);
    document.addEventListener("visibilitychange", checkTimer);

    return () => {
      clearInterval(interval);
      window.removeEventListener("focus", checkTimer);
      document.removeEventListener("visibilitychange", checkTimer);
    };
  }, [email]);

  const handleRequestLink = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!email || !email.trim()) {
      setResendError("Please provide a valid email address.");
      return;
    }

    setResending(true);
    setResendSuccess(false);
    setResendError(null);
    setVerificationUrl("");

    const { data, error: apiError } = await requestJson<{
      message?: string;
      retryAfter?: number;
      verificationUrl?: string;
      emailSent?: boolean;
    }>(
      "/api/auth/resend-verification",
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim() }),
      },
      "Failed to send verification email"
    );

    if (apiError) {
      if (data?.retryAfter) {
        startCooldown(data.retryAfter, email.trim());
      }
      setResendError(apiError);
    } else {
      setResendSuccess(true);
      setEmailSentStatus(data?.emailSent ?? true);
      if (data?.verificationUrl) {
        setVerificationUrl(data.verificationUrl);
      }
      startCooldown(60, email.trim()); // 60 seconds matching server rate limit
    }
    setResending(false);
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
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-[6px] bg-amber-500/10 border border-amber-400/20 text-amber-300 w-fit mx-auto">
            <AlertTriangle className="h-3.5 w-3.5" />
            <span className="text-[11px] font-semibold uppercase tracking-wider">EMAIL VERIFICATION</span>
          </div>
        </div>

        {/* Main Card */}
        <div className="rounded-[6px] border border-slate-200/90 bg-white p-7 sm:p-9 shadow-2xl space-y-6 text-slate-900">
          <div className="space-y-6">
            <div className="text-center space-y-2">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-[6px] bg-[#436CF4]/10 text-[#436CF4]">
                <Mail className="h-6 w-6" />
              </div>
              <h2 className="text-2xl font-bold tracking-tight text-slate-900">
                Request Verification Link
              </h2>
              <p className="text-xs sm:text-sm text-slate-600">
                Enter your registered email address to receive a fresh verification link.
              </p>
            </div>

            <form onSubmit={handleRequestLink} className="space-y-4">
              {resendError && <FormError className="text-xs">{resendError}</FormError>}

              <div className="space-y-1.5">
                <Label htmlFor="email" className="text-xs font-semibold uppercase tracking-wider text-slate-700">
                  Work Email Address
                </Label>
                <Input
                  id="email"
                  type="email"
                  placeholder="name@company.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  className="h-10 rounded-[6px] border-slate-200 bg-slate-50/50 px-3.5 text-slate-900 text-sm outline-none focus:outline-none focus-visible:bg-white focus-visible:ring-0 focus-visible:border-primary transition-all"
                />
              </div>

              <Button
                type="submit"
                disabled={resending || resendCooldown > 0}
                className="w-full h-10 text-sm font-semibold rounded-[6px] bg-primary text-white hover:bg-[#2D4FD6] shadow-sm transition-all flex items-center justify-center gap-2 group mt-2"
              >
                {resending ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Sending Link...
                  </>
                ) : resendCooldown > 0 ? (
                  <>
                    <RefreshCw className="h-4 w-4" />
                    Resend in {Math.floor(resendCooldown / 60)}:{String(resendCooldown % 60).padStart(2, '0')}
                  </>
                ) : (
                  <>
                    Send Verification Link
                    <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                  </>
                )}
              </Button>
            </form>

            {resendSuccess && (
              emailSentStatus ? (
                <div className="rounded-[6px] border border-emerald-200 bg-emerald-50 p-4 space-y-3 text-left">
                  <div className="flex items-start gap-2.5">
                    <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0 mt-0.5" />
                    <div className="space-y-1 text-xs text-emerald-900">
                      <p className="font-semibold text-emerald-900">Verification Email Sent!</p>
                      <p className="text-emerald-800 leading-relaxed">
                        We sent a fresh verification link to <span className="font-semibold">{email}</span>. Please check your inbox.
                      </p>
                    </div>
                  </div>

                  {verificationUrl && (
                    <div className="pt-2 border-t border-emerald-200/80 space-y-2">
                      <p className="text-xs font-semibold text-slate-900">
                        Direct Verification Link (Dev Mode):
                      </p>
                      <a
                        href={verificationUrl}
                        className="text-xs text-[#436CF4] hover:underline break-all block font-mono bg-white p-2 rounded border border-slate-200"
                      >
                        {verificationUrl}
                      </a>
                      <Button
                        asChild
                        className="w-full h-9 text-xs font-semibold bg-primary text-white hover:bg-[#2D4FD6]"
                      >
                        <a href={verificationUrl}>Verify Email Now</a>
                      </Button>
                    </div>
                  )}
                </div>
              ) : (
                <div className="rounded-[6px] border border-amber-200 bg-amber-50 p-4 space-y-3 text-left">
                  <div className="flex items-start gap-2.5">
                    <AlertTriangle className="h-5 w-5 text-amber-600 shrink-0 mt-0.5" />
                    <div className="space-y-1 text-xs text-amber-900">
                      <p className="font-semibold text-amber-900">Email Could Not Be Sent via SMTP</p>
                      <p className="text-amber-800 leading-relaxed">
                        SMTP server connection timed out while sending to <span className="font-semibold">{email}</span>. You can use the direct link below to verify your account.
                      </p>
                    </div>
                  </div>

                  {verificationUrl && (
                    <div className="pt-2 border-t border-amber-200/80 space-y-2">
                      <p className="text-xs font-semibold text-slate-900">
                        Direct Verification Link:
                      </p>
                      <a
                        href={verificationUrl}
                        className="text-xs text-[#436CF4] hover:underline break-all block font-mono bg-white p-2 rounded border border-slate-200"
                      >
                        {verificationUrl}
                      </a>
                      <Button
                        asChild
                        className="w-full h-9 text-xs font-semibold bg-primary text-white hover:bg-[#2D4FD6]"
                      >
                        <a href={verificationUrl}>Verify Email Now</a>
                      </Button>
                    </div>
                  )}
                </div>
              )
            )}

            <div className="pt-4 border-t border-slate-100 text-center text-sm">
              <Link href="/login" className="font-semibold text-[#436CF4] hover:text-[#2D4FD6] hover:underline transition-colors">
                Return to Sign In
              </Link>
            </div>
          </div>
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

export default function VerifyEmailPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-surface-deep flex items-center justify-center text-white">
          <Loader2 className="h-8 w-8 animate-spin text-[#436CF4]" />
        </div>
      }
    >
      <VerifyEmailContent />
    </Suspense>
  );
}
