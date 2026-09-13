"use client";

import { useEffect, useState, useRef, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { CheckCircle2, XCircle, Loader2, Mail } from "lucide-react";
import Link from "next/link";
import { FormError } from "@/components/ui/alert";
import { parseApiResponse, requestJson } from "@/lib/api-errors";

function VerifyEmailContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [status, setStatus] = useState<"loading" | "success" | "error">("loading");
  const [message, setMessage] = useState("");
  const [token, setToken] = useState<string | null>(null);
  const [email, setEmail] = useState<string | null>(null);
  const [resending, setResending] = useState(false);
  const [resendCooldown, setResendCooldown] = useState(0);
  const hasVerifiedRef = useRef(false);

  useEffect(() => {
    const tokenParam = searchParams.get("token");
    const emailParam = searchParams.get("email");
    setToken(tokenParam);
    setEmail(emailParam);

    // Only verify once - prevent multiple calls
    if (tokenParam && !hasVerifiedRef.current) {
      hasVerifiedRef.current = true;
      verifyEmail(tokenParam);
    } else if (!tokenParam) {
      setStatus("error");
      setMessage("Verification token is missing");
    }
  }, [searchParams]);

  // Cooldown timer
  useEffect(() => {
    if (resendCooldown > 0) {
      const timer = setTimeout(() => {
        setResendCooldown(resendCooldown - 1);
      }, 1000);
      return () => clearTimeout(timer);
    }
  }, [resendCooldown]);

  const verifyEmail = async (verificationToken: string) => {
    const response = await fetch("/api/auth/verify-email", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token: verificationToken }),
    });
    const { data, error: apiError } = await parseApiResponse<{
      success?: boolean;
      token?: string;
      error?: string;
      message?: string;
      email?: string;
    }>(response, "Failed to verify email");

    if (apiError) {
      setStatus((s) => (s === "success" ? s : "error"));
      setMessage(apiError);
      if (data?.email && !email) setEmail(data.email);
      return;
    }

    const isVerified = data?.success === true || !!data?.token;
    if (!isVerified) {
      setStatus("error");
      setMessage("Failed to verify email");
      return;
    }

    setStatus("success");
    setMessage(data?.message || "Email verified successfully!");
    if (!email && data?.email) setEmail(data.email);
    if (data?.token) {
      localStorage.setItem("token", data.token);
      setTimeout(() => router.push("/plans"), 2000);
    }
  };

  const resendVerificationEmail = async () => {
    if (!email) {
      setMessage("Email address is required to resend verification email");
      return;
    }

    setResending(true);

    const { data, error: apiError } = await requestJson<{ message?: string; retryAfter?: number }>(
      "/api/auth/resend-verification",
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      },
      "Failed to resend verification email"
    );

    if (apiError) {
      if (data?.retryAfter) {
        setResendCooldown(data.retryAfter);
      }
      setMessage(apiError);
    } else {
      setMessage(data?.message || "Verification email has been sent. Please check your inbox.");
      setResendCooldown(300);
    }
    setResending(false);
  };

  return (
    <div className="min-h-screen flex items-center justify-center px-4 bg-gradient-to-br from-background via-primary/5 to-background">
      <Card className="w-full max-w-md border-2 shadow-xl">
        <CardHeader className="space-y-1 text-center">
          <div className="flex justify-center mb-4">
            {status === "loading" && (
              <Loader2 className="h-12 w-12 text-primary animate-spin" />
            )}
            {status === "success" && (
              <CheckCircle2 className="h-12 w-12 text-green-500" />
            )}
            {status === "error" && (
              <XCircle className="h-12 w-12 text-destructive" />
            )}
          </div>
          <CardTitle className="text-lg">
            {status === "loading" && "Verifying Email..."}
            {status === "success" && "Email Verified!"}
            {status === "error" && "Verification Failed"}
          </CardTitle>
          <CardDescription className="text-sm">
            {status === "loading" && "Please wait while we verify your email address"}
            {status === "success" && "Your email has been successfully verified"}
            {status === "error" && "We couldn't verify your email address"}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {status === "success" && (
            <div className="space-y-3">
              <div className="bg-green-50 border border-green-200 rounded-md p-4">
                <p className="text-sm text-green-800 text-center font-medium">
                  {message || "Email verified successfully!"}
                </p>
              </div>
              <div className="bg-green-50 border border-green-200 rounded-md p-4">
                <p className="text-sm text-green-800 text-center">
                  Redirecting you to the plans page...
                </p>
              </div>
            </div>
          )}

          {status === "error" && (
            <div className="space-y-3">
              <FormError className="text-center [&_div]:text-center">{message}</FormError>
              
              {email && (
                <div className="text-center space-y-2">
                  <p className="text-sm text-muted-foreground">
                    Didn't receive the email? Check your spam folder or resend it.
                  </p>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={resendVerificationEmail}
                    disabled={resending || resendCooldown > 0}
                    className="w-full"
                  >
                    {resending ? (
                      <>
                        <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                        Sending...
                      </>
                    ) : resendCooldown > 0 ? (
                      `Resend Email (${Math.floor(resendCooldown / 60)}:${String(resendCooldown % 60).padStart(2, '0')})`
                    ) : (
                      "Resend Verification Email"
                    )}
                  </Button>
                </div>
              )}
              
              <div className="text-center space-y-2">
                <p className="text-sm text-muted-foreground">
                  Need help? Contact support or try registering again.
                </p>
                <div className="flex gap-2 justify-center">
                  <Link href="/register">
                    <Button variant="outline" size="sm">
                      Register Again
                    </Button>
                  </Link>
                  <Link href="/login">
                    <Button size="sm">
                      Go to Login
                    </Button>
                  </Link>
                </div>
              </div>
            </div>
          )}

          {status === "loading" && (
            <div className="flex items-center justify-center gap-2 text-sm text-muted-foreground">
              <Mail className="h-4 w-4" />
              <span>Verifying your email address...</span>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

export default function VerifyEmailPage() {
  return (
    <Suspense fallback={<div className="min-h-screen flex items-center justify-center"><Loader2 className="h-8 w-8 animate-spin" /></div>}>
      <VerifyEmailContent />
    </Suspense>
  );
}






