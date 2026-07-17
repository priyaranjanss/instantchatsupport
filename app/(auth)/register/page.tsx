"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import Image from "next/image";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PasswordInput } from "@/components/ui/password-input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert, AlertDescription, FormError } from "@/components/ui/alert";
import { MessageSquare, ArrowRight, CheckCircle2, Sparkles, TrendingUp, AlertCircle } from "lucide-react";
import { useSiteSettings } from "@/components/site-settings-provider";
import { DemoCredentialsInfo } from "@/components/demo-credentials-info";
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
  const [isDemoMode, setIsDemoMode] = useState(false);
  
  // Use site settings from context (server-side rendered)
  const { settings } = useSiteSettings();
  const siteSettings = {
    siteName: settings.siteName || "ChatFlow",
    logoUrl: settings.logoUrl || null,
  };

  useEffect(() => {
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
    
    // Block registration in demo mode
    if (isDemoMode) {
      setError("Registration is disabled in demo mode. Please use the provided demo accounts.");
      return;
    }
    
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

  return (
    <div className="min-h-screen grid lg:grid-cols-2">
      {/* Left Side - Info/Image */}
      <div className="hidden lg:flex items-center justify-center p-12 bg-brand-hero relative overflow-hidden">
        <div className="absolute inset-0 bg-grid-white/10 [mask-image:radial-gradient(white,transparent_70%)]" />
        
        <div className="relative z-10 max-w-lg text-white">
          <h2 className="text-4xl font-bold mb-6">
            Start Today, Grow Tomorrow
          </h2>
          <p className="text-lg mb-8 text-white/90">
            Thousands of businesses have automated their customer support with {siteSettings.siteName} and grown.
          </p>
          
          <div className="space-y-4">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-lg bg-white/20 backdrop-blur-sm flex items-center justify-center shrink-0">
                <CheckCircle2 className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-semibold mb-1">Start Free</h3>
                <p className="text-sm text-white/80">No credit card required, start immediately</p>
              </div>
            </div>
            
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-lg bg-white/20 backdrop-blur-sm flex items-center justify-center shrink-0">
                <Sparkles className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-semibold mb-1">Ready in 5 Minutes</h3>
                <p className="text-sm text-white/80">Quick setup, ready to use instantly</p>
              </div>
            </div>
            
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-lg bg-white/20 backdrop-blur-sm flex items-center justify-center shrink-0">
                <TrendingUp className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-semibold mb-1">40% More Conversion</h3>
                <p className="text-sm text-white/80">Average user conversion increase</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Right Side - Form */}
      <div className="flex items-center justify-center px-4 py-12 bg-background bg-brand-mesh">
        <div className="w-full max-w-md">
          <Link href="/" className="flex items-center justify-center space-x-2 mb-8 group">
            {siteSettings.logoUrl ? (
              <>
                <div className="relative h-10 w-auto">
                  <Image 
                    src={siteSettings.logoUrl} 
                    alt={siteSettings.siteName}
                    width={120}
                    height={40}
                    className="h-10 w-auto object-contain"
                  />
                </div>
                <span className="text-3xl font-bold bg-gradient-to-r from-brand-blue-light to-brand-blue-dark bg-clip-text text-transparent">
                  {siteSettings.siteName}
                </span>
              </>
            ) : (
              <>
                <div className="relative">
                  <MessageSquare className="h-10 w-10 text-brand-blue transition-transform group-hover:scale-110" />
                  <div className="absolute inset-0 bg-brand-blue/20 blur-xl rounded-full opacity-0 group-hover:opacity-100 transition-opacity" />
                </div>
                <span className="text-3xl font-bold bg-gradient-to-r from-brand-blue-light to-brand-blue-dark bg-clip-text text-transparent">
                  {siteSettings.siteName}
                </span>
              </>
            )}
          </Link>

          <Card className="border-2 shadow-xl">
            <CardHeader className="space-y-1 text-center">
              <CardTitle className="text-3xl font-bold">Create Account</CardTitle>
              <CardDescription className="text-base">
                Start with a free trial, no credit card required
              </CardDescription>
            </CardHeader>
            <CardContent>

              {isDemoMode && (
                <div className="mb-5 space-y-3">
                  <Alert variant="warning">
                    <AlertCircle />
                    <AlertDescription>
                      <strong>Demo Mode Active:</strong> Registration is disabled.
                    </AlertDescription>
                  </Alert>
                  <DemoCredentialsInfo showLoginLink />
                </div>
              )}
              {success ? (
                <div className="space-y-5">
                  <div className="bg-green-50 border border-green-200 rounded-lg p-6 text-center">
                    <div className="flex justify-center mb-4">
                      <div className="w-16 h-16 rounded-full bg-green-100 flex items-center justify-center">
                        <svg className="w-8 h-8 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                        </svg>
                      </div>
                    </div>
                    <h3 className="text-lg font-semibold text-green-900 mb-2">Check Your Email!</h3>
                    <p className="text-sm text-green-800 mb-4">{successMessage}</p>
                    <p className="text-xs text-green-700">
                      We've sent a verification link to <strong>{email}</strong>
                    </p>
                    <p className="text-xs text-green-700 mt-2">
                      Click the link in the email to verify your account and complete registration.
                    </p>
                    {verificationUrl && (
                      <div className="mt-4 p-3 bg-white border border-green-200 rounded-lg text-left">
                        <p className="text-xs font-semibold text-green-900 mb-2">
                          Email not delivered? Verify directly:
                        </p>
                        <a
                          href={verificationUrl}
                          className="text-xs text-primary break-all hover:underline"
                        >
                          {verificationUrl}
                        </a>
                        <Button asChild className="w-full mt-3" size="sm">
                          <a href={verificationUrl}>Verify Email Now</a>
                        </Button>
                      </div>
                    )}
                  </div>
                  <div className="text-center space-y-2">
                    <p className="text-sm text-muted-foreground">
                      Didn't receive the email? Check your spam folder or
                    </p>
                    <Button
                      variant="outline"
                      onClick={() => {
                        setSuccess(false);
                        setName("");
                        setEmail("");
                        setPassword("");
                        setVerificationUrl("");
                      }}
                      className="w-full"
                    >
                      Try Again
                    </Button>
                    <Link href="/login">
                      <Button variant="ghost" className="w-full">
                        Go to Login
                      </Button>
                    </Link>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-5">
                  {error && <FormError>{error}</FormError>}

                <div className="space-y-2">
                  <Label htmlFor="name" className="text-sm font-semibold">Full Name</Label>
                  <Input
                    id="name"
                    type="text"
                    placeholder="Your full name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    required
                    className="h-11"
                  />
                </div>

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
                    placeholder="At least 6 characters"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    minLength={6}
                    className="h-11"
                  />
                </div>

                <Button 
                  type="submit" 
                  className="w-full h-11 text-base font-semibold shadow-lg shadow-primary/30 hover:shadow-primary/50 transition-all group" 
                  disabled={loading || isDemoMode}
                >
                  {loading
                    ? "Creating account..."
                    : isDemoMode
                      ? "Registration Disabled"
                      : "Create Admin Account"}
                  {!loading && !isDemoMode && <ArrowRight className="ml-2 h-4 w-4 group-hover:translate-x-1 transition-transform" />}
                </Button>

                <p className="text-xs text-center text-muted-foreground">
                  By signing up, you agree to our{" "}
                  <Link href="/terms-of-service" className="text-primary hover:underline">
                    Terms of Service
                  </Link>
                  {" "}and{" "}
                  <Link href="/privacy-policy" className="text-primary hover:underline">
                    Privacy Policy
                  </Link>
                  .
                </p>

                <div className="relative my-6">
                  <div className="absolute inset-0 flex items-center">
                    <div className="w-full border-t"></div>
                  </div>
                  <div className="relative flex justify-center text-xs uppercase">
                    <span className="bg-background px-2 text-muted-foreground">or</span>
                  </div>
                </div>

                <div className="text-center text-sm">
                  Already have an account?{" "}
                  <Link href="/login" className="text-primary hover:underline font-semibold">
                    Sign In
                  </Link>
                </div>
              </form>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
