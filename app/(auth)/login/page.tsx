"use client";

import Image from "next/image";
import { useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PasswordInput } from "@/components/ui/password-input";
import { Label } from "@/components/ui/label";
import { AuthBackLink } from "@/components/auth-back-link";
import {
  ArrowRight,
  CheckCircle2,
  Sparkles,
  Shield,
  Zap,
  Mail,
} from "lucide-react";
import { getPostLoginPath } from "@/lib/roles";
import { requestJson } from "@/lib/api-errors";
import { FormError } from "@/components/ui/alert";
import { useSearchParams } from "next/navigation";
import { isSafeReturnPath } from "@/lib/auth-navigation";
import { useRedirectIfAuthenticated } from "@/hooks/use-redirect-if-authenticated";

export default function LoginPage() {
  useRedirectIfAuthenticated();
  const searchParams = useSearchParams();
  const nextPath = searchParams.get("next");
  const sessionExpired = searchParams.get("expired") === "1";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const [requiresVerification, setRequiresVerification] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setRequiresVerification(false);
    setLoading(true);

    try {
      const { data, error: apiError } = await requestJson<{
        token?: string;
        user?: { role: string };
        requiresVerification?: boolean;
      }>(
        "/api/auth/login",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email: email.trim(), password }),
        },
        "Login failed"
      );

      if (apiError) {
        setError(apiError);
        if (data?.requiresVerification || apiError.toLowerCase().includes("verify")) {
          setRequiresVerification(true);
        }
        return;
      }

      if (!data?.token || !data.user?.role) {
        setError("Could not start your session. Please try again.");
        return;
      }

      sessionStorage.removeItem("subscription_disclaimer_dismissed");

      window.location.replace(
        isSafeReturnPath(nextPath) ? nextPath : getPostLoginPath(data.user.role)
      );
    } catch {
      setError("Login failed. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen lg:h-dvh lg:max-h-dvh flex flex-col lg:flex-row bg-surface-deep text-white overflow-x-hidden relative">
      {/* Left Showcase Panel */}
      <div className="lg:w-1/2 flex flex-col justify-between p-6 sm:p-8 lg:p-12 xl:p-14 relative overflow-hidden bg-surface-deep min-h-full">
        {/* Subtle Curved Wave SVG Lines (Low Opacity) */}
        <div className="absolute inset-0 pointer-events-none opacity-10" aria-hidden>
          <svg className="w-full h-full" viewBox="0 0 800 800" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M-100 180 C 250 80, 450 380, 950 180" stroke="#FFFFFF" strokeWidth="1.5" />
            <path d="M-100 480 C 350 380, 550 680, 950 480" stroke="#FFFFFF" strokeWidth="1.5" />
          </svg>
        </div>

        {/* Soft corner glow */}
        <div className="absolute -top-24 -left-24 w-96 h-96 bg-[#436CF4]/15 rounded-full blur-3xl pointer-events-none" aria-hidden />

        {/* Top Header Bar: Back Button & ICS Site Name on SAME Horizontal Line */}
        <div className="relative z-10 flex items-center justify-between gap-4">
          <AuthBackLink />
          <Link href="/" className="flex items-center gap-2.5 text-base sm:text-lg lg:text-xl font-bold tracking-tight text-white hover:opacity-90 transition-opacity">
            <Image
              src="/icon.svg"
              alt="ICS"
              width={28}
              height={28}
              className="h-7 w-7 object-contain rounded-md invert"
            />
            <span>ICS - Instant Chat Support</span>
          </Link>
        </div>

        {/* Center Hero Content - Vertically Centered (y-center) */}
        <div className="relative z-10 max-w-md my-auto flex-1 flex flex-col justify-center space-y-6 py-8">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-[6px] bg-white/10 border border-white/15 text-white w-fit">
            <Sparkles className="h-3.5 w-3.5 text-[#436CF4]" />
            <span className="text-[11px] font-semibold uppercase tracking-wider">Welcome back</span>
          </div>

          <div className="space-y-2">
            <h1 className="text-2xl font-bold tracking-tight text-white leading-snug">
              Pick up where your{" "}
              <span className="text-white font-bold">
                AI support
              </span>{" "}
              left off
            </h1>
          </div>

          <div className="pt-1">
            <ul className="space-y-3.5">
              {[
                {
                  icon: Zap,
                  title: "AI Chatbots & Knowledge Base",
                  body: "Train assistants on your content and brand voice.",
                },
                {
                  icon: Shield,
                  title: "Secure & Encrypted",
                  body: "Role-based access controls and encrypted logs by default.",
                },
                {
                  icon: CheckCircle2,
                  title: "Unified Inbox & Tickets",
                  body: "Resolve tickets faster with live-agent handover.",
                },
              ].map(({ icon: Icon, title, body }) => (
                <li key={title} className="flex items-start gap-3">
                  <span className="mt-0.5 flex h-8 w-8 items-center justify-center rounded-[6px] bg-white/10 text-white border border-white/10 shrink-0">
                    <Icon className="h-3.5 w-3.5 text-[#436CF4]" />
                  </span>
                  <div className="space-y-0.5 min-w-0 flex-1">
                    <p className="text-xs sm:text-sm font-semibold text-white">{title}</p>
                    <p className="text-xs text-white/65 leading-normal truncate">{body}</p>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Bottom Status / Trust Footer */}
        <div className="relative z-10 pt-5 border-t border-white/10 hidden lg:flex items-center justify-between text-xs text-white/60">
          <span>&copy; {new Date().getFullYear()} ICS. All rights reserved.</span>
          <span className="inline-flex items-center gap-1.5 text-white/80">
            <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
            All systems operational
          </span>
        </div>
      </div>

      {/* Right Form Panel */}
      <div className="lg:w-1/2 flex items-center justify-center p-6 sm:p-8 lg:p-12 xl:p-14 bg-slate-50 relative">
        <div className="w-full max-w-md my-auto">
          <div className="rounded-[6px] border border-slate-200/90 bg-white p-7 sm:p-9 shadow-xl space-y-6 text-slate-900">
            {/* Header */}
            <div className="space-y-1.5 text-center lg:text-left">
              <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900">Sign in to your account</h2>
              <p className="text-xs text-slate-600">
                Enter your credentials to access your dashboard.
              </p>
            </div>

            {sessionExpired && (
              <div className="rounded-[6px] border border-amber-200 bg-amber-50/80 p-3.5 text-xs text-slate-800">
                <p className="font-semibold text-slate-900">
                  Your session expired
                </p>
                <p className="text-slate-600 leading-normal">
                  Please sign in again to continue.
                </p>
              </div>
            )}

            {error && <FormError>{error}</FormError>}

            {requiresVerification && (
              <div className="rounded-[6px] border border-blue-200 bg-blue-50/80 p-3.5 space-y-2 text-slate-800 text-xs">
                <p className="font-semibold text-slate-900">
                  Haven&apos;t verified your email yet?
                </p>
                <p className="text-slate-600 leading-normal">
                  Request a new verification link to activate your account.
                </p>
                <Link
                  href={email ? `/verify-email?email=${encodeURIComponent(email)}` : "/verify-email"}
                  className="block pt-1"
                >
                  <Button
                    type="button"
                    variant="outline"
                    className="w-full h-9 text-xs font-semibold rounded-[6px] border-blue-300 text-[#436CF4] hover:bg-blue-100/70 hover:text-[#2D4FD6]"
                  >
                    <Mail className="h-3.5 w-3.5 mr-1.5" />
                    Request Verification Link
                  </Button>
                </Link>
              </div>
            )}

            {/* Form */}
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="email" className="text-xs font-semibold uppercase tracking-wider text-slate-700">
                  Email Address
                </Label>
                <Input
                  id="email"
                  type="email"
                  placeholder="name@company.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  autoComplete="email"
                  className="h-10 rounded-[6px] border-slate-200 bg-slate-50/50 px-3.5 text-slate-900 text-sm outline-none focus:outline-none focus-visible:bg-white focus-visible:ring-0 focus-visible:border-primary transition-all"
                />
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <Label htmlFor="password" className="text-xs font-semibold uppercase tracking-wider text-slate-700">
                    Password
                  </Label>
                  <Link
                    href="/forgot-password"
                    className="text-xs font-semibold text-[#436CF4] hover:text-[#2D4FD6] hover:underline transition-colors"
                  >
                    Forgot password?
                  </Link>
                </div>
                <PasswordInput
                  id="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  autoComplete="current-password"
                  className="h-10 rounded-[6px] border-slate-200 bg-slate-50/50 text-slate-900 text-sm outline-none focus:outline-none focus-visible:bg-white focus-visible:ring-0 focus-visible:border-primary transition-all"
                />
              </div>

              <Button
                type="submit"
                disabled={loading}
                className="w-full h-10 text-sm font-semibold rounded-[6px] bg-primary text-white hover:bg-[#2D4FD6] shadow-sm transition-all flex items-center justify-center gap-2 group mt-2"
              >
                {loading ? "Signing in..." : "Sign In"}
                {!loading && (
                  <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                )}
              </Button>
            </form>

            {/* Footer switcher */}
            <div className="pt-4 border-t border-slate-100 text-center text-sm text-slate-600">
              Don&apos;t have an account?{" "}
              <Link
                href="/register"
                className="font-semibold text-[#436CF4] hover:text-[#2D4FD6] hover:underline transition-colors"
              >
                Start free trial
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
