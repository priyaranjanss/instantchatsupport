"use client";

import Image from "next/image";
import { useEffect, useState, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { PasswordInput } from "@/components/ui/password-input";
import { Label } from "@/components/ui/label";
import { FormError } from "@/components/ui/alert";
import {
  KeyRound,
  ArrowRight,
  Lock,
  CheckCircle2,
  AlertTriangle,
  Loader2,
} from "lucide-react";
import { requestJson } from "@/lib/api-errors";
import { siteConfig } from "@/lib/site-settings";

function ResetPasswordContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [token, setToken] = useState<string | null>(null);
  const [validatingToken, setValidatingToken] = useState(true);
  const [tokenValid, setTokenValid] = useState(false);
  const [tokenError, setTokenError] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);

  const siteName = siteConfig.siteName;

  useEffect(() => {
    const tokenParam = searchParams.get("token");
    setToken(tokenParam);

    if (!tokenParam) {
      setValidatingToken(false);
      setTokenValid(false);
      setTokenError("Invalid or missing password reset link. Please request a new link.");
      return;
    }

    const validateToken = async () => {
      setValidatingToken(true);
      try {
        const res = await fetch(`/api/auth/reset-password?token=${encodeURIComponent(tokenParam)}`);
        if (!res.ok) {
          const data = await res.json().catch(() => ({}));
          setTokenValid(false);
          setTokenError(data.error || "This password reset link is invalid or has already been used.");
        } else {
          setTokenValid(true);
        }
      } catch {
        setTokenValid(false);
        setTokenError("Failed to validate password reset link. Please try again.");
      }
      setValidatingToken(false);
    };

    validateToken();
  }, [searchParams]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (password !== confirmPassword) {
      setError("Passwords do not match. Please re-enter both passwords.");
      return;
    }

    if (password.length < 8) {
      setError("Password must be at least 8 characters long.");
      return;
    }

    if (!token || !tokenValid) {
      setError("Invalid or expired reset token. Please request a new link.");
      return;
    }

    setLoading(true);

    const { error: apiError } = await requestJson(
      "/api/auth/reset-password",
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, password }),
      },
      "Failed to reset password"
    );

    if (apiError) {
      setError(apiError);
      setLoading(false);
      return;
    }

    setSuccess(true);
    setLoading(false);
    setTimeout(() => router.push("/login"), 3000);
  };

  return (
    <div className="min-h-screen bg-surface-deep flex flex-col justify-between p-4 sm:p-6 md:p-10 relative overflow-hidden text-white">
      {/* Background SVG Wave Graphics Overlay */}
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

      {/* Center Form Container */}
      <div className="w-full max-w-md mx-auto my-auto relative z-10 space-y-6 py-6 sm:py-8">
        
        {/* Header Badge */}
        <div className="text-center space-y-3">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-[6px] bg-amber-500/10 border border-amber-400/20 text-amber-300 w-fit mx-auto">
            <AlertTriangle className="h-3.5 w-3.5" />
            <span className="text-[11px] font-semibold uppercase tracking-wider">PASSWORD RECOVERY</span>
          </div>
        </div>

        {/* Main Card */}
        <div className="rounded-[6px] border border-slate-200/90 bg-white p-7 sm:p-9 shadow-2xl space-y-6 text-slate-900">
          <div className="space-y-6">
            <div className="text-center space-y-2">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-[6px] bg-[#436CF4]/10 text-[#436CF4]">
                <KeyRound className="h-6 w-6" />
              </div>
              <h2 className="text-2xl font-bold tracking-tight text-slate-900">
                {success ? "Password Reset Successful" : "Reset Your Password"}
              </h2>
              <p className="text-xs sm:text-sm text-slate-600">
                {success
                  ? "Your password has been updated. You will be redirected to sign in shortly."
                  : "Enter a strong new password to regain access to your account."
                }
              </p>
            </div>

            {validatingToken ? (
              <div className="py-8 flex flex-col items-center justify-center gap-3 text-slate-600">
                <Loader2 className="h-6 w-6 animate-spin text-[#436CF4]" />
                <p className="text-xs">Validating reset link...</p>
              </div>
            ) : success ? (
              <div className="space-y-4">
                <div className="rounded-[6px] border border-emerald-200 bg-emerald-50 p-4 text-left">
                  <div className="flex items-start gap-2.5">
                    <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0 mt-0.5" />
                    <div className="space-y-1 text-xs text-emerald-900">
                      <p className="font-semibold text-emerald-900">Password Updated Successfully!</p>
                      <p className="text-emerald-800 leading-relaxed">
                        You can now sign in using your new credentials. Redirecting to sign in page...
                      </p>
                    </div>
                  </div>
                </div>

                <Button
                  asChild
                  className="w-full h-10 text-sm font-semibold rounded-[6px] bg-primary text-white hover:bg-[#2D4FD6]"
                >
                  <Link href="/login">Return to Sign In</Link>
                </Button>
              </div>
            ) : !tokenValid ? (
              <div className="space-y-4 text-center">
                <div className="rounded-[6px] border border-amber-200 bg-amber-50 p-4 text-left">
                  <div className="flex items-start gap-2.5">
                    <AlertTriangle className="h-5 w-5 text-amber-600 shrink-0 mt-0.5" />
                    <div className="space-y-1 text-xs text-amber-900">
                      <p className="font-semibold text-amber-900">Link Invalid or Already Used</p>
                      <p className="text-amber-800 leading-relaxed">
                        {tokenError || "This password reset token is invalid, expired, or has already been used."}
                      </p>
                    </div>
                  </div>
                </div>

                <Button
                  asChild
                  className="w-full h-10 text-sm font-semibold rounded-[6px] bg-primary text-white hover:bg-[#2D4FD6]"
                >
                  <Link href="/forgot-password">Request New Reset Link</Link>
                </Button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                {error && <FormError className="text-xs">{error}</FormError>}

                <div className="space-y-1.5">
                  <Label htmlFor="password" className="text-xs font-semibold uppercase tracking-wider text-slate-700">
                    New Password
                  </Label>
                  <PasswordInput
                    id="password"
                    placeholder="Enter your new password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    minLength={8}
                    className="h-10 rounded-[6px] border-slate-200 bg-slate-50/50 px-3.5 text-slate-900 text-sm outline-none focus:outline-none focus-visible:bg-white focus-visible:ring-0 focus-visible:border-primary transition-all"
                  />
                  <p className="text-[11px] text-slate-500">
                    Must be at least 8 characters long
                  </p>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="confirmPassword" className="text-xs font-semibold uppercase tracking-wider text-slate-700">
                    Confirm New Password
                  </Label>
                  <PasswordInput
                    id="confirmPassword"
                    placeholder="Re-enter your new password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    required
                    minLength={8}
                    className="h-10 rounded-[6px] border-slate-200 bg-slate-50/50 px-3.5 text-slate-900 text-sm outline-none focus:outline-none focus-visible:bg-white focus-visible:ring-0 focus-visible:border-primary transition-all"
                  />
                </div>

                <Button
                  type="submit"
                  disabled={loading}
                  className="w-full h-10 text-sm font-semibold rounded-[6px] bg-primary text-white hover:bg-[#2D4FD6] shadow-sm transition-all flex items-center justify-center gap-2 group mt-2"
                >
                  {loading ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Resetting Password...
                    </>
                  ) : (
                    <>
                      Reset Password
                      <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                    </>
                  )}
                </Button>
              </form>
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

export default function ResetPasswordPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-surface-deep flex items-center justify-center text-white">
          <Loader2 className="h-8 w-8 animate-spin text-[#436CF4]" />
        </div>
      }
    >
      <ResetPasswordContent />
    </Suspense>
  );
}
