"use client";

import { useEffect, useState, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Alert, AlertDescription, FormError } from "@/components/ui/alert";
import AuthShell from "@/components/auth/auth-shell";
import { Field } from "@/components/console/page";
import { requestJson } from "@/lib/api-errors";

function VerifyEmailContent() {
  const searchParams = useSearchParams();
  const emailParam = searchParams.get("email");

  const [email, setEmail] = useState<string>(emailParam || "");
  const [resending, setResending] = useState(false);
  const [resendError, setResendError] = useState<string | null>(null);
  const [resendSuccess, setResendSuccess] = useState(false);
  const [resendCooldown, setResendCooldown] = useState<number>(0);


  const getStorageKey = (emailStr: string) => `ics_resend_until_${emailStr.trim().toLowerCase()}`;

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

    const { data, error: apiError } = await requestJson<{
      message?: string;
      retryAfter?: number;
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
      startCooldown(60, email.trim()); // 60 seconds matching server rate limit
    }
    setResending(false);
  };

  return (
    <AuthShell
      title="Verify your email"
      description="Enter the email you registered with and we'll send a fresh verification link."
      footer={
        <Link href="/login" className="font-medium text-primary hover:underline">
          Back to sign in
        </Link>
      }
    >
      <form onSubmit={handleRequestLink} className="space-y-4">
        {resendError && <FormError>{resendError}</FormError>}
        {resendSuccess && (
          <Alert>
            <AlertDescription>
              Link sent. Check your inbox (and spam folder) for a message from us.
            </AlertDescription>
          </Alert>
        )}
        <Field label="Email" htmlFor="email">
          <Input
            id="email"
            type="email"
            placeholder="name@company.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            autoComplete="email"
          />
        </Field>
        <Button type="submit" disabled={resending || resendCooldown > 0} className="w-full">
          {resending ? "Sending…" : resendCooldown > 0 ? `Send again in ${resendCooldown}s` : "Send verification link"}
        </Button>
      </form>
    </AuthShell>
  );
}

export default function VerifyEmailPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center">
          <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
        </div>
      }
    >
      <VerifyEmailContent />
    </Suspense>
  );
}
