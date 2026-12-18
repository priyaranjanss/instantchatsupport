"use client";

import { useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PasswordInput } from "@/components/ui/password-input";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription, FormError } from "@/components/ui/alert";
import AuthShell, { SignInAside } from "@/components/auth/auth-shell";
import { Field } from "@/components/console/page";
import { getPostLoginPath } from "@/lib/roles";
import { requestJson } from "@/lib/api-errors";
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
        "Sign-in failed. Try again."
      );

      if (apiError) {
        const needsVerification = Boolean(data?.requiresVerification);
        setRequiresVerification(needsVerification);
        if (!needsVerification) setError(apiError);
        return;
      }

      if (!data?.token || !data.user?.role) {
        setError("Sign-in failed. Try again.");
        return;
      }

      sessionStorage.removeItem("subscription_disclaimer_dismissed");

      window.location.replace(
        isSafeReturnPath(nextPath) ? nextPath : getPostLoginPath(data.user.role)
      );
    } catch {
      setError("Sign-in failed. Try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell
      title="Sign in"
      aside={<SignInAside />}
      description="Enter your email and password."
      footer={
        <>
          New to Instant Chat Support?{" "}
          <Link
            href={isSafeReturnPath(nextPath) ? `/register?next=${encodeURIComponent(nextPath)}` : "/register"}
            className="font-medium text-primary hover:underline"
          >
            Create an account
          </Link>
        </>
      }
    >
      <div className="space-y-4">
        {sessionExpired && (
          <Alert variant="warning">
            <AlertDescription>Your session ended. Sign in again.</AlertDescription>
          </Alert>
        )}
        {error && <FormError>{error}</FormError>}
        {requiresVerification && (
          <Alert>
            <AlertDescription>
              Confirm your email before signing in.{" "}
              <Link
                href={email ? `/verify-email?email=${encodeURIComponent(email.trim())}` : "/verify-email"}
                className="font-medium text-primary hover:underline"
              >
                Send a new link
              </Link>
            </AlertDescription>
          </Alert>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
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
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <Label htmlFor="password">Password</Label>
              <Link href="/forgot-password" className="text-xs font-medium text-primary hover:underline">
                Forgot password?
              </Link>
            </div>
            <PasswordInput
              id="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              autoComplete="current-password"
            />
          </div>
          <Button type="submit" disabled={loading} className="w-full">
            {loading ? "Signing in…" : "Sign in"}
          </Button>
        </form>
      </div>
    </AuthShell>
  );
}
