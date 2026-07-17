"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PasswordInput } from "@/components/ui/password-input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { MessageSquare, ArrowRight, Sparkles, Shield, Zap } from "lucide-react";
import { useSiteSettings } from "@/components/site-settings-provider";
import { DemoCredentialsInfo } from "@/components/demo-credentials-info";
import { getPostLoginPath } from "@/lib/roles";
import { requestJson } from "@/lib/api-errors";
import { FormError } from "@/components/ui/alert";
import { useRedirectIfAuthenticated } from "@/hooks/use-redirect-if-authenticated";

export default function LoginPage() {
  const router = useRouter();
  useRedirectIfAuthenticated();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [isDemoMode, setIsDemoMode] = useState(false);

  // Use site settings from context (server-side rendered)
  const { settings } = useSiteSettings();
  const siteSettings = {
    siteName: settings.siteName || "ChatFlow",
    logoUrl: settings.logoUrl || null,
  };

  useEffect(() => {
    // Check if demo mode is enabled
    const checkDemoMode = async () => {
      try {
        const res = await fetch("/api/demo-mode");
        if (res.ok) {
          const data = await res.json();
          setIsDemoMode(data.isDemoMode || false);
        }
      } catch (error) {
        console.error("Demo mode check error:", error);
      }
    };
    checkDemoMode();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    const { data, error: apiError } = await requestJson<{
      token?: string;
      user?: { role: string };
    }>(
      "/api/auth/login",
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      },
      "Login failed"
    );

    if (apiError) {
      setError(apiError);
      setLoading(false);
      return;
    }

    if (!data?.token || !data.user?.role) {
      setError("Login failed");
      setLoading(false);
      return;
    }

    localStorage.setItem("token", data.token);
    sessionStorage.removeItem("subscription_disclaimer_dismissed");
    router.replace(getPostLoginPath(data.user.role));
    setLoading(false);
  };

  return (
    <div className="min-h-screen grid lg:grid-cols-2">
      {/* Left Side - Form */}
      <div className="flex items-center justify-center px-4 py-12 bg-background bg-brand-mesh">
        <div className="w-full max-w-md">
          <Link href="/" className="flex items-center justify-center gap-3 mb-8 group">
            {siteSettings.logoUrl ? (
              <>
                <div className="relative h-10 w-auto flex-shrink-0">
                  <Image
                    src={siteSettings.logoUrl}
                    alt={siteSettings.siteName}
                    width={120}
                    height={40}
                    className="h-10 w-auto object-contain"
                  />
                </div>
                <span className="text-3xl font-bold bg-gradient-to-r from-brand-blue-light to-brand-blue-dark bg-clip-text text-transparent whitespace-nowrap">
                  {siteSettings.siteName}
                </span>
              </>
            ) : (
              <>
                <div className="relative flex-shrink-0">
                  <MessageSquare className="h-10 w-10 text-brand-blue transition-transform group-hover:scale-110" />
                  <div className="absolute inset-0 bg-brand-blue/20 blur-xl rounded-full opacity-0 group-hover:opacity-100 transition-opacity" />
                </div>
                <span className="text-3xl font-bold bg-gradient-to-r from-brand-blue-light to-brand-blue-dark bg-clip-text text-transparent whitespace-nowrap">
                  {siteSettings.siteName}
                </span>
              </>
            )}
          </Link>

          <Card className="border-2 shadow-xl">
            <CardHeader className="space-y-1 text-center">
              <CardTitle className="text-3xl font-bold">Welcome Back</CardTitle>
              <CardDescription className="text-base">
                Sign in to your account to get started
              </CardDescription>
            </CardHeader>
            <CardContent>
              {isDemoMode && <DemoCredentialsInfo className="mb-5" />}
              <form onSubmit={handleSubmit} className="space-y-5">
                {error && <FormError>{error}</FormError>}

                <div className="space-y-2">
                  <Label htmlFor="email" className="text-sm font-semibold">Email</Label>
                  <Input
                    id="email"
                    type="email"
                    placeholder="example@email.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                    className="h-11"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="password" className="text-sm font-semibold">Password</Label>
                  <PasswordInput
                    id="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    className="h-11"
                  />
                  <div className="flex justify-end">
                    <Link href="/forgot-password" className="text-xs text-primary hover:underline">
                      Forgot password?
                    </Link>
                  </div>
                </div>

                <Button
                  type="submit"
                  className="w-full h-11 text-base font-semibold shadow-lg shadow-primary/30 hover:shadow-primary/50 transition-all group"
                  disabled={loading}
                >
                  {loading ? "Signing in..." : "Sign In"}
                  {!loading && <ArrowRight className="ml-2 h-4 w-4 group-hover:translate-x-1 transition-transform" />}
                </Button>

                <div className="relative my-6">
                  <div className="absolute inset-0 flex items-center">
                    <div className="w-full border-t"></div>
                  </div>
                  <div className="relative flex justify-center text-xs uppercase">
                    <span className="bg-background px-2 text-muted-foreground">or</span>
                  </div>
                </div>

                <div className="text-center text-sm">
                  Don't have an account?{" "}
                  <Link href="/register" className="text-primary hover:underline font-semibold">
                    Sign Up
                  </Link>
                </div>
              </form>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Right Side - Info/Image */}
      <div className="hidden lg:flex items-center justify-center p-12 bg-brand-hero relative overflow-hidden">
        <div className="absolute inset-0 bg-grid-white/10 [mask-image:radial-gradient(white,transparent_70%)]" />

        <div className="relative z-10 max-w-lg text-white">
          <h2 className="text-4xl font-bold mb-6">
            Take Your Customer Support to the Next Level
          </h2>
          <p className="text-lg mb-8 text-white/90">
            Provide 24/7 customer support with our AI-powered chatbot platform and grow your business.
          </p>

          <div className="space-y-4">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-lg bg-white/20 backdrop-blur-sm flex items-center justify-center shrink-0">
                <Sparkles className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-semibold mb-1">AI-Powered</h3>
                <p className="text-sm text-white/80">Smart responses powered by OpenAI GPT</p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-lg bg-white/20 backdrop-blur-sm flex items-center justify-center shrink-0">
                <Zap className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-semibold mb-1">Quick Setup</h3>
                <p className="text-sm text-white/80">Integrate into your website in 5 minutes</p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-lg bg-white/20 backdrop-blur-sm flex items-center justify-center shrink-0">
                <Shield className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-semibold mb-1">Secure & Private</h3>
                <p className="text-sm text-white/80">GDPR compliant, encrypted data storage</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
