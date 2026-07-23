"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PasswordInput } from "@/components/ui/password-input";
import { Label } from "@/components/ui/label";
import { FormError } from "@/components/ui/alert";
import {
  MessageSquare,
  ArrowRight,
  Sparkles,
  Mail,
  Rocket,
  Clock,
  TrendingUp,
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
  const logoUrl = siteConfig.logoUrl;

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
    <div className="h-dvh max-h-dvh flex flex-col bg-white overflow-hidden relative">
      <div className="absolute inset-0 pointer-events-none section-zone-violet" aria-hidden>
        <div className="absolute top-[8%] right-[6%] w-[18rem] h-[18rem] bg-brand-violet/14 rounded-full blur-[90px]" />
        <div className="absolute top-[18%] left-[8%] w-[20rem] h-[20rem] bg-brand-blue/12 rounded-full blur-[100px]" />
        <div className="absolute bottom-[8%] right-[30%] w-[16rem] h-[16rem] bg-brand-cyan/10 rounded-full blur-[80px]" />
      </div>

      <div className="relative z-10 flex-1 grid lg:grid-cols-2 min-h-0 w-full max-w-6xl xl:max-w-7xl mx-auto px-6 sm:px-10 lg:px-12">
        {/* Form panel — left */}
        <div className="flex items-center justify-center px-2 py-8 sm:px-4 min-h-0 overflow-y-auto">
          <div className="w-full max-w-md my-auto">
            <div className="rounded-2xl border-2 border-gray-200 bg-white p-5 sm:p-7 shadow-brand">
              <Link href="/" className="flex items-center justify-center gap-2.5 mb-5 group">
                {logoUrl ? (
                  <>
                    <div className="relative h-8 w-auto flex-shrink-0">
                      <Image
                        src={logoUrl}
                        alt={siteName}
                        width={120}
                        height={32}
                        className="h-8 w-auto object-contain"
                      />
                    </div>
                    <span className="text-size-brand bg-gradient-to-r from-brand-blue-light to-brand-blue-dark bg-clip-text text-transparent">
                      {siteName}
                    </span>
                  </>
                ) : (
                  <>
                    <MessageSquare className="h-8 w-8 text-brand-blue transition-transform group-hover:scale-110" />
                    <span className="text-size-brand bg-gradient-to-r from-brand-blue-light to-brand-blue-dark bg-clip-text text-transparent">
                      {siteName}
                    </span>
                  </>
                )}
              </Link>

              <div className="mb-5 text-center space-y-1">
                <h2 className="text-size-page-title text-gray-900">Create account</h2>
                <p className="text-size-muted">
                  Start your free trial — no credit card required.
                </p>
              </div>

              {success ? (
                <div className="space-y-5">
                  <div className="rounded-2xl border border-brand-emerald/30 bg-gradient-to-br from-brand-emerald/5 to-white p-5 text-center">
                    <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-brand-emerald/15 text-brand-emerald">
                      <Mail className="h-7 w-7" />
                    </div>
                    <h3 className="text-size-card-title mb-1.5">Check your email</h3>
                    <p className="text-size-card-body mb-3">{successMessage}</p>
                    <p className="text-xs text-gray-500">
                      We sent a verification link to{" "}
                      <span className="font-semibold text-gray-800">{email}</span>
                    </p>
                    {verificationUrl && (
                      <div className="mt-4 rounded-xl border border-brand-emerald/20 bg-white p-3 text-left">
                        <p className="text-xs font-semibold text-gray-900 mb-2">
                          Email not delivered? Verify directly:
                        </p>
                        <a
                          href={verificationUrl}
                          className="text-xs text-brand-blue break-all hover:underline"
                        >
                          {verificationUrl}
                        </a>
                        <Button
                          asChild
                          variant="ghost"
                          size="sm"
                          className="w-full mt-3 h-9 rounded-full text-sm font-semibold bg-gradient-to-r from-brand-green to-brand-teal text-white hover:bg-transparent hover:opacity-95"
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
                      className="w-full h-10 rounded-full border-gray-200"
                    >
                      Try again
                    </Button>
                    <Link href="/login" className="block">
                      <Button
                        variant="ghost"
                        className="w-full h-10 rounded-full text-brand-blue hover:bg-brand-blue/5 hover:text-brand-blue"
                      >
                        Go to login
                      </Button>
                    </Link>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-3.5">
                  {error && <FormError>{error}</FormError>}

                  <div className="space-y-1.5">
                    <Label htmlFor="name" className="text-sm font-semibold text-gray-900">
                      Full name
                    </Label>
                    <Input
                      id="name"
                      type="text"
                      placeholder="Your full name"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      required
                      autoComplete="name"
                      className="h-11 rounded-xl border-gray-200 focus-visible:ring-brand-blue"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="email" className="text-sm font-semibold text-gray-900">
                      Email
                    </Label>
                    <Input
                      id="email"
                      type="email"
                      placeholder="example@email.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      required
                      autoComplete="email"
                      className="h-11 rounded-xl border-gray-200 focus-visible:ring-brand-blue"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="password" className="text-sm font-semibold text-gray-900">
                      Password
                    </Label>
                    <PasswordInput
                      id="password"
                      placeholder="At least 6 characters"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      required
                      minLength={6}
                      autoComplete="new-password"
                      className="h-11 rounded-xl border-gray-200 focus-visible:ring-brand-blue"
                    />
                  </div>

                  <Button
                    type="submit"
                    variant="ghost"
                    disabled={loading}
                    className="w-full h-11 rounded-full text-sm font-semibold transition-all hover:bg-transparent hover:opacity-95 bg-gradient-to-r from-brand-violet to-brand-blue text-white shadow-brand-glow group"
                  >
                    {loading ? "Creating account..." : "Create account"}
                    {!loading && (
                      <ArrowRight className="ml-2 h-4 w-4 group-hover:translate-x-0.5 transition-transform" />
                    )}
                  </Button>

                  <p className="text-xs text-center text-gray-500 leading-relaxed">
                    By signing up, you agree to our{" "}
                    <Link
                      href="/terms-of-service"
                      className="font-medium text-brand-blue hover:underline"
                    >
                      Terms of Service
                    </Link>{" "}
                    and{" "}
                    <Link
                      href="/privacy-policy"
                      className="font-medium text-brand-blue hover:underline"
                    >
                      Privacy Policy
                    </Link>
                    .
                  </p>
                </form>
              )}

              {!success && (
                <p className="mt-5 text-center text-sm text-gray-500">
                  Already have an account?{" "}
                  <Link
                    href="/login"
                    className="font-semibold text-brand-blue hover:text-brand-blue-dark transition-colors"
                  >
                    Sign in
                  </Link>
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Visual panel — right */}
        <div className="hidden lg:flex flex-col justify-center items-start px-2 sm:px-4 py-12 relative overflow-hidden min-h-0">
          <div className="w-full max-w-lg space-y-7">
            <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-brand-violet/40 bg-brand-violet/5">
              <Rocket className="h-3.5 w-3.5 text-brand-violet" />
              <span className="text-size-badge text-brand-violet">Start free</span>
            </div>

            <div className="space-y-3">
              <h1 className="text-size-sub-heading text-gray-900 md:text-[1.75rem] lg:text-[2rem]">
                Launch AI support that{" "}
                <span className="bg-gradient-to-r from-brand-violet to-brand-blue bg-clip-text text-transparent">
                  feels on-brand
                </span>
              </h1>
            </div>

            <div className="space-y-4 max-w-md">
              <p className="text-sm font-semibold text-gray-900 tracking-tight">
                Why teams choose {siteName}
              </p>
              <ul className="space-y-3.5">
                {[
                  {
                    icon: Clock,
                    title: "Go live in minutes",
                    body: "Free trial with no credit card — create a bot, add knowledge, and embed the widget.",
                  },
                  {
                    icon: Sparkles,
                    title: "Production-ready AI",
                    body: "GPT and Gemini assistants with instructions, brand voice, and knowledge-base modes.",
                  },
                  {
                    icon: TrendingUp,
                    title: "Built to scale with you",
                    body: "Handle growing chat volume while keeping response quality and team workflows intact.",
                  },
                ].map(({ icon: Icon, title, body }) => (
                  <li key={title} className="flex items-start gap-3">
                    <span className="mt-0.5 flex h-9 w-9 items-center justify-center rounded-xl bg-brand-violet/10 text-brand-violet shrink-0">
                      <Icon className="h-4 w-4" />
                    </span>
                    <div className="min-w-0 space-y-0.5">
                      <p className="text-sm font-semibold text-gray-900">{title}</p>
                      <p className="text-size-card-body">{body}</p>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
