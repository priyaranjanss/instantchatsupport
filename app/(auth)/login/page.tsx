"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import Image from "next/image";
import { useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PasswordInput } from "@/components/ui/password-input";
import { Label } from "@/components/ui/label";
import {
  MessageSquare,
  ArrowRight,
  CheckCircle2,
  Sparkles,
  Shield,
  Zap,
} from "lucide-react";
import { siteConfig } from "@/lib/site-settings";
import { DemoCredentialsInfo } from "@/components/demo-credentials-info";
import { getPostLoginPath } from "@/lib/roles";
import { requestJson } from "@/lib/api-errors";
import { FormError } from "@/components/ui/alert";
import { DEMO_ACCOUNT, type DemoAccount } from "@/lib/demo-credentials";
import { useRedirectIfAuthenticated } from "@/hooks/use-redirect-if-authenticated";

export default function LoginPage() {
  useRedirectIfAuthenticated();
  const searchParams = useSearchParams();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (searchParams.get("error") === "suspended") {
      setError("Your account has been suspended. Contact platform support for help.");
    }
  }, [searchParams]);

  const siteName = siteConfig.siteName;
  const logoUrl = siteConfig.logoUrl;

  const handleUseDemoAccount = (account: DemoAccount) => {
    setEmail(account.email);
    setPassword(account.password);
    setError("");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const { data, error: apiError } = await requestJson<{
        token?: string;
        user?: { role: string };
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
        return;
      }

      if (!data?.token || !data.user?.role) {
        setError("Could not start your session. Please try again.");
        return;
      }

      localStorage.setItem("token", data.token);
      sessionStorage.removeItem("subscription_disclaimer_dismissed");

      // Demo admin → /dashboard; Super Admin → /super-admin; Admin → /dashboard
      const isDemo =
        email.trim().toLowerCase() === DEMO_ACCOUNT.email &&
        password === DEMO_ACCOUNT.password;
      window.location.replace(isDemo ? "/dashboard" : getPostLoginPath(data.user.role));
    } catch {
      setError("Login failed. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="h-dvh max-h-dvh flex flex-col bg-white overflow-hidden relative">
      <div className="absolute inset-0 pointer-events-none section-zone-blue" aria-hidden>
        <div className="absolute top-[8%] left-[5%] w-[18rem] h-[18rem] bg-brand-blue/15 rounded-full blur-[90px]" />
        <div className="absolute top-[12%] right-[8%] w-[20rem] h-[20rem] bg-brand-cyan/12 rounded-full blur-[100px]" />
        <div className="absolute bottom-[10%] left-[35%] w-[16rem] h-[16rem] bg-brand-purple/10 rounded-full blur-[80px]" />
      </div>

      <div className="relative z-10 flex-1 grid lg:grid-cols-2 min-h-0 w-full max-w-6xl xl:max-w-7xl mx-auto px-6 sm:px-10 lg:px-12">
        <div className="hidden lg:flex flex-col justify-center items-end px-2 sm:px-4 py-12 relative overflow-hidden min-h-0">
          <div className="w-full max-w-lg space-y-7">
            <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-brand-blue/40 bg-brand-blue/5">
              <Sparkles className="h-3.5 w-3.5 text-brand-blue" />
              <span className="text-size-badge text-brand-blue">Welcome back</span>
            </div>

            <div className="space-y-3">
              <h1 className="text-size-sub-heading text-gray-900 md:text-[1.75rem] lg:text-[2rem]">
                Pick up where your{" "}
                <span className="bg-gradient-to-r from-brand-blue-light to-brand-blue-dark bg-clip-text text-transparent">
                  AI support
                </span>{" "}
                left off
              </h1>
            </div>

            <div className="space-y-4 max-w-md">
              <p className="text-sm font-semibold text-gray-900 tracking-tight">
                Everything in your workspace
              </p>
              <ul className="space-y-3.5">
                {[
                  {
                    icon: Zap,
                    title: "AI chatbots & knowledge base",
                    body: "Train assistants on your content and keep brand voice consistent across every reply.",
                  },
                  {
                    icon: Shield,
                    title: "Secure by default",
                    body: "Encrypted storage and access controls so customer conversations stay protected.",
                  },
                  {
                    icon: CheckCircle2,
                    title: "Inbox, tickets & analytics",
                    body: "Resolve conversations faster with a unified view of leads, tickets, and performance.",
                  },
                ].map(({ icon: Icon, title, body }) => (
                  <li key={title} className="flex items-start gap-3">
                    <span className="mt-0.5 flex h-9 w-9 items-center justify-center rounded-xl bg-brand-blue/10 text-brand-blue shrink-0">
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
                <h2 className="text-size-page-title text-gray-900">Sign in</h2>
                <p className="text-size-muted">
                  Access your dashboard and continue building support that scales.
                </p>
              </div>

              <DemoCredentialsInfo
                className="mb-4"
                onUseAccount={handleUseDemoAccount}
              />

              <form onSubmit={handleSubmit} className="space-y-3.5">
                {error && <FormError>{error}</FormError>}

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
                  <div className="flex items-center justify-between gap-2">
                    <Label htmlFor="password" className="text-sm font-semibold text-gray-900">
                      Password
                    </Label>
                    <Link
                      href="/forgot-password"
                      className="text-xs font-medium text-brand-blue hover:text-brand-blue-dark transition-colors"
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
                    className="h-11 rounded-xl border-gray-200 focus-visible:ring-brand-blue"
                  />
                </div>

                <Button
                  type="submit"
                  variant="ghost"
                  disabled={loading}
                  className="w-full h-11 rounded-full text-sm font-semibold transition-all hover:bg-transparent hover:opacity-95 bg-gradient-to-r from-brand-cyan-dark to-brand-blue text-white shadow-brand-glow group"
                >
                  {loading ? "Signing in..." : "Sign In"}
                  {!loading && (
                    <ArrowRight className="ml-2 h-4 w-4 group-hover:translate-x-0.5 transition-transform" />
                  )}
                </Button>
              </form>

              <p className="mt-5 text-center text-sm text-gray-500">
                Don&apos;t have an account?{" "}
                <Link
                  href="/register"
                  className="font-semibold text-brand-blue hover:text-brand-blue-dark transition-colors"
                >
                  Sign up
                </Link>
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
