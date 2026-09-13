"use client";

import Image from "next/image";
import { useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PasswordInput } from "@/components/ui/password-input";
import { Label } from "@/components/ui/label";
import { FormError } from "@/components/ui/alert";
import { AuthBackLink } from "@/components/auth-back-link";
import {
  ArrowRight,
  Sparkles,
  Mail,
  Rocket,
  Clock,
  TrendingUp,
  CheckCircle2,
} from "lucide-react";
import { siteConfig } from "@/lib/site-settings";
import { useRedirectIfAuthenticated } from "@/hooks/use-redirect-if-authenticated";
import { requestJson } from "@/lib/api-errors";

export default function RegisterPage() {
  useRedirectIfAuthenticated();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [successMessage, setSuccessMessage] = useState("");
  const [verificationUrl, setVerificationUrl] = useState("");

  const siteName = siteConfig.siteName;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    setError("");
    setSuccess(false);
    setVerificationUrl("");
    setLoading(true);

    const { data, error: apiError } = await requestJson<{
      message?: string;
      verificationUrl?: string;
    }>(
      "/api/auth/register",
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, password }),
      },
      "Registration failed"
    );

    if (apiError) {
      setError(apiError);
      setLoading(false);
      return;
    }

    setSuccess(true);
    setSuccessMessage(
      data?.message || "Registration successful! Please check your email to verify your account."
    );
    if (data?.verificationUrl) {
      setVerificationUrl(data.verificationUrl);
    }
    setLoading(false);
  };

  const resetForm = () => {
    setSuccess(false);
    setName("");
    setEmail("");
    setPassword("");
    setVerificationUrl("");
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
              alt={siteName}
              width={28}
              height={28}
              className="h-7 w-7 object-contain rounded-md invert"
            />
            <span>{siteName} - Instant Chat Support</span>
          </Link>
        </div>

        {/* Center Hero Content - Vertically Centered (y-center) */}
        <div className="relative z-10 max-w-md my-auto flex-1 flex flex-col justify-center space-y-6 py-8">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-[6px] bg-white/10 border border-white/15 text-white w-fit">
            <Rocket className="h-3.5 w-3.5 text-[#436CF4]" />
            <span className="text-[11px] font-semibold uppercase tracking-wider">Start 14-day free trial</span>
          </div>

          <div className="space-y-2">
            <h1 className="text-2xl font-bold tracking-tight text-white leading-snug">
              Launch AI support that{" "}
              <span className="text-white font-bold">
                feels on-brand
              </span>
            </h1>
          </div>

          <div className="pt-1">
            <ul className="space-y-3.5">
              {[
                {
                  icon: Clock,
                  title: "Go Live in Minutes",
                  body: "Set up your assistant and embed the widget instantly.",
                },
                {
                  icon: Sparkles,
                  title: "Production-Ready AI",
                  body: "Powered by modern LLMs with custom knowledge search.",
                },
                {
                  icon: TrendingUp,
                  title: "Built to Scale",
                  body: "Handle high customer chat volume effortlessly.",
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

        {/* Bottom Footer */}
        <div className="relative z-10 pt-5 border-t border-white/10 hidden lg:flex items-center justify-between text-xs text-white/60">
          <span>&copy; {new Date().getFullYear()} {siteName}. All rights reserved.</span>
          <span className="inline-flex items-center gap-1.5 text-white/80">
            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
            No credit card required
          </span>
        </div>
      </div>

      {/* Right Form Panel */}
      <div className="lg:w-1/2 flex items-center justify-center p-6 sm:p-8 lg:p-12 xl:p-14 bg-slate-50 relative">
        <div className="w-full max-w-md my-auto">
          <div className="rounded-[6px] border border-slate-200/90 bg-white p-7 sm:p-9 shadow-xl space-y-6 text-slate-900">
            {/* Header */}
            <div className="space-y-1.5 text-center lg:text-left">
              <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900">Create your free account</h2>
              <p className="text-xs text-slate-600">
                Get started in 60 seconds. Full feature access included.
              </p>
            </div>

            {success ? (
              <div className="space-y-5">
                <div className="rounded-[6px] border border-emerald-200 bg-emerald-50/50 p-5 text-center space-y-2.5">
                  <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-emerald-100 text-emerald-600">
                    <Mail className="h-5 w-5" />
                  </div>
                  <h3 className="text-base font-bold text-slate-900">Check your email</h3>
                  <p className="text-xs text-slate-700 leading-relaxed">{successMessage}</p>
                  <p className="text-xs text-slate-500">
                    We sent a verification link to{" "}
                    <span className="font-semibold text-slate-800">{email}</span>
                  </p>

                  {verificationUrl && (
                    <div className="mt-3 rounded-[6px] border border-slate-200 bg-white p-3 text-left space-y-2">
                      <p className="text-xs font-semibold text-slate-900">
                        Email not delivered? Verify directly:
                      </p>
                      <a
                        href={verificationUrl}
                        className="text-xs text-[#436CF4] hover:text-[#2D4FD6] break-all hover:underline block font-mono"
                      >
                        {verificationUrl}
                      </a>
                      <Button
                        asChild
                        className="w-full mt-2 h-9 rounded-[6px] text-xs font-semibold bg-primary text-white hover:bg-[#2D4FD6]"
                      >
                        <a href={verificationUrl}>Verify Email Now</a>
                      </Button>
                    </div>
                  )}
                </div>

                <div className="space-y-2">
                  <Button
                    variant="outline"
                    onClick={resetForm}
                    className="w-full h-10 rounded-[6px] border-slate-200 text-slate-700 text-sm font-semibold hover:bg-blue-50/80 hover:text-primary hover:border-primary/40 transition-colors"
                  >
                    Try another email
                  </Button>
                  <Link href="/login" className="block">
                    <Button
                      variant="ghost"
                      className="w-full h-10 rounded-[6px] text-[#436CF4] hover:text-[#2D4FD6] font-semibold text-sm hover:bg-slate-100"
                    >
                      Return to login
                    </Button>
                  </Link>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                {error && <FormError>{error}</FormError>}

                <div className="space-y-1.5">
                  <Label htmlFor="name" className="text-xs font-semibold uppercase tracking-wider text-slate-700">
                    Full Name
                  </Label>
                  <Input
                    id="name"
                    type="text"
                    placeholder="John Doe"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    required
                    autoComplete="name"
                    className="h-10 rounded-[6px] border-slate-200 bg-slate-50/50 px-3.5 text-slate-900 text-sm outline-none focus:outline-none focus-visible:bg-white focus-visible:ring-0 focus-visible:border-primary transition-all"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="email" className="text-xs font-semibold uppercase tracking-wider text-slate-700">
                    Work Email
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
                  <Label htmlFor="password" className="text-xs font-semibold uppercase tracking-wider text-slate-700">
                    Password
                  </Label>
                  <PasswordInput
                    id="password"
                    placeholder="At least 8 characters"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    minLength={8}
                    autoComplete="new-password"
                    className="h-10 rounded-[6px] border-slate-200 bg-slate-50/50 text-slate-900 text-sm outline-none focus:outline-none focus-visible:bg-white focus-visible:ring-0 focus-visible:border-primary transition-all"
                  />
                </div>

                <Button
                  type="submit"
                  disabled={loading}
                  className="w-full h-10 text-sm font-semibold rounded-[6px] bg-primary text-white hover:bg-[#2D4FD6] shadow-sm transition-all flex items-center justify-center gap-2 group mt-2"
                >
                  {loading ? "Creating account..." : "Start Free Trial"}
                  {!loading && (
                    <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                  )}
                </Button>

                <p className="text-xs text-center text-slate-500 leading-relaxed pt-1">
                  By signing up, you agree to our{" "}
                  <Link href="/terms-of-service" className="font-semibold text-[#436CF4] hover:text-[#2D4FD6] hover:underline">
                    Terms of Service
                  </Link>{" "}
                  and{" "}
                  <Link href="/privacy-policy" className="font-semibold text-[#436CF4] hover:text-[#2D4FD6] hover:underline">
                    Privacy Policy
                  </Link>
                  .
                </p>
              </form>
            )}

            {!success && (
              <div className="pt-4 border-t border-slate-100 text-center text-sm text-slate-600">
                Already have an account?{" "}
                <Link
                  href="/login"
                  className="font-semibold text-[#436CF4] hover:text-[#2D4FD6] hover:underline transition-colors"
                >
                  Sign in
                </Link>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
