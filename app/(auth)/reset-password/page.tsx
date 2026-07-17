"use client";

import { useEffect, useState, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PasswordInput } from "@/components/ui/password-input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { MessageSquare, ArrowRight, Lock, CheckCircle2, XCircle } from "lucide-react";
import { FormError } from "@/components/ui/alert";
import { requestJson } from "@/lib/api-errors";
import { useSiteSettings } from "@/components/site-settings-provider";

function ResetPasswordContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [token, setToken] = useState<string | null>(null);
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  
  // Use site settings from context (server-side rendered)
  const { settings } = useSiteSettings();
  const siteSettings = {
    siteName: settings.siteName || "ChatFlow",
    logoUrl: settings.logoUrl || null,
  };

  useEffect(() => {
    const tokenParam = searchParams.get("token");
    setToken(tokenParam);
    if (!tokenParam) {
      setError("Invalid reset link. Please request a new password reset.");
    }
  }, [searchParams]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (password !== confirmPassword) {
      setError("Passwords do not match");
      return;
    }

    if (password.length < 6) {
      setError("Password must be at least 6 characters");
      return;
    }

    if (!token) {
      setError("Invalid reset token");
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
    setTimeout(() => router.push("/login"), 3000);
    setLoading(false);
  };

  return (
    <div className="min-h-screen bg-background bg-brand-mesh flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md">
        <Link href="/" className="flex items-center justify-center space-x-2 mb-8 group">
          {siteSettings.logoUrl ? (
            <Image
              src={siteSettings.logoUrl}
              alt={siteSettings.siteName}
              width={40}
              height={40}
              className="transition-transform group-hover:scale-110"
            />
          ) : (
            <div className="relative">
              <MessageSquare className="h-10 w-10 text-brand-blue transition-transform group-hover:scale-110" />
              <div className="absolute inset-0 bg-brand-blue/20 blur-xl rounded-full opacity-0 group-hover:opacity-100 transition-opacity" />
            </div>
          )}
          <span className="text-3xl font-bold bg-gradient-to-r from-brand-blue-light to-brand-blue-dark bg-clip-text text-transparent">{siteSettings.siteName}</span>
        </Link>

        <Card className="border-2 shadow-xl">
          <CardHeader className="space-y-1 text-center">
            <div className="flex justify-center mb-4">
              <div className={`w-16 h-16 rounded-full p-4 ${
                success 
                  ? "bg-green-100" 
                  : error && !token
                  ? "bg-destructive/10"
                  : "bg-gradient-to-br from-brand-blue to-brand-purple"
              }`}>
                {success ? (
                  <CheckCircle2 className="w-full h-full text-green-600" />
                ) : error && !token ? (
                  <XCircle className="w-full h-full text-destructive" />
                ) : (
                  <Lock className="w-full h-full text-white" />
                )}
              </div>
            </div>
            <CardTitle className="text-3xl font-bold">
              {success ? "Password Reset!" : "Reset Your Password"}
            </CardTitle>
            <CardDescription className="text-base">
              {success 
                ? "Your password has been successfully reset"
                : "Enter your new password below"
              }
            </CardDescription>
          </CardHeader>
          <CardContent>
            {success ? (
              <div className="space-y-5">
                <div className="bg-green-50 border border-green-200 rounded-lg p-6 text-center">
                  <h3 className="text-lg font-semibold text-green-900 mb-2">Success!</h3>
                  <p className="text-sm text-green-800 mb-4">
                    Your password has been reset successfully. You can now login with your new password.
                  </p>
                  <p className="text-xs text-green-700">
                    Redirecting to login page...
                  </p>
                </div>
                <Link href="/login">
                  <Button className="w-full">
                    Go to Login
                  </Button>
                </Link>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-5">
                {error && <FormError>{error}</FormError>}

                {!token ? (
                  <div className="text-center space-y-4">
                    <p className="text-sm text-muted-foreground">
                      Invalid or missing reset token. Please request a new password reset.
                    </p>
                    <Link href="/forgot-password">
                      <Button className="w-full">
                        Request New Reset Link
                      </Button>
                    </Link>
                    <Link href="/login">
                      <Button variant="ghost" className="w-full">
                        Back to Login
                      </Button>
                    </Link>
                  </div>
                ) : (
                  <>
                    <div className="space-y-2">
                      <Label htmlFor="password" className="text-sm font-semibold">New Password</Label>
                      <PasswordInput
                        id="password"
                        placeholder="Enter your new password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        required
                        minLength={6}
                        className="h-11"
                      />
                      <p className="text-xs text-muted-foreground">
                        Must be at least 6 characters long
                      </p>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="confirmPassword" className="text-sm font-semibold">Confirm Password</Label>
                      <PasswordInput
                        id="confirmPassword"
                        placeholder="Confirm your new password"
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        required
                        minLength={6}
                        className="h-11"
                      />
                    </div>

                    <Button 
                      type="submit" 
                      className="w-full h-11 text-base font-semibold shadow-lg shadow-primary/30 hover:shadow-primary/50 transition-all group" 
                      disabled={loading}
                    >
                      {loading ? "Resetting..." : "Reset Password"}
                      {!loading && <ArrowRight className="ml-2 h-4 w-4 group-hover:translate-x-1 transition-transform" />}
                    </Button>

                    <div className="text-center text-sm">
                      Remember your password?{" "}
                      <Link href="/login" className="text-primary hover:underline font-semibold">
                        Sign In
                      </Link>
                    </div>
                  </>
                )}
              </form>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={<div className="min-h-screen flex items-center justify-center">Loading...</div>}>
      <ResetPasswordContent />
    </Suspense>
  );
}






