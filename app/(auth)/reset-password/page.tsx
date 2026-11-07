"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState, Suspense } from "react";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PasswordInput } from "@/components/ui/password-input";
import { FormError } from "@/components/ui/alert";
import AuthShell from "@/components/auth/auth-shell";
import { Field } from "@/components/console/page";
import { requestJson } from "@/lib/api-errors";

function ResetPasswordContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [token, setToken] = useState<string | null>(null);
  const [validatingToken, setValidatingToken] = useState(true);
  const [tokenValid, setTokenValid] = useState(false);
  const [tokenError, setTokenError] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);


  useEffect(() => {
    const tokenParam = searchParams.get("token");
    setToken(tokenParam);

    if (!tokenParam) {
      setValidatingToken(false);
      setTokenValid(false);
      setTokenError("This link is incomplete. Request a new one.");
      return;
    }

    const validateToken = async () => {
      setValidatingToken(true);
      try {
        const res = await fetch(`/api/auth/reset-password?token=${encodeURIComponent(tokenParam)}`);
        if (!res.ok) {
          const data = await res.json().catch(() => ({}));
          setTokenValid(false);
          setTokenError(data.error || "This link has expired or was already used.");
        } else {
          setTokenValid(true);
        }
      } catch {
        setTokenValid(false);
        setTokenError("Could not check this link. Try again.");
      }
      setValidatingToken(false);
    };

    validateToken();
  }, [searchParams]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (password !== confirmPassword) {
      setError("Passwords don't match.");
      return;
    }

    if (password.length < 8) {
      setError("Use at least 8 characters.");
      return;
    }

    if (!token || !tokenValid) {
      setError("This link has expired or was already used.");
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
      "Could not update the password. Request a new link."
    );

    if (apiError) {
      setError(apiError);
      setLoading(false);
      return;
    }

    setSuccess(true);
    setLoading(false);
    setTimeout(() => router.push("/login"), 3000);
  };

  const title = validatingToken
    ? "Checking your link"
    : !tokenValid
      ? "Link expired"
      : success
        ? "Password updated"
        : "Choose a new password";

  const description = validatingToken
    ? "Checking your link."
    : !tokenValid
      ? tokenError
      : success
        ? "Password updated. You can sign in."
        : "Use at least 8 characters. Other devices will be signed out.";

  return (
    <AuthShell
      title={title}
      description={description}
      footer={
        <Link href="/login" className="font-medium text-primary hover:underline">
          Back to sign in
        </Link>
      }
    >
      {validatingToken ? (
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin" /> Verifying…
        </div>
      ) : !tokenValid ? (
        <Button asChild className="w-full">
          <Link href="/forgot-password">Request a new link</Link>
        </Button>
      ) : success ? (
        <Button asChild className="w-full">
          <Link href="/login">Sign in</Link>
        </Button>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          {error && <FormError>{error}</FormError>}
          <Field label="New password" htmlFor="password">
            <PasswordInput
              id="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              minLength={8}
              autoComplete="new-password"
            />
          </Field>
          <Field label="Confirm password" htmlFor="confirm-password">
            <PasswordInput
              id="confirm-password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              required
              minLength={8}
              autoComplete="new-password"
            />
          </Field>
          <Button type="submit" disabled={loading} className="w-full">
            {loading ? "Saving…" : "Update password"}
          </Button>
        </form>
      )}
    </AuthShell>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center">
          <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
        </div>
      }
    >
      <ResetPasswordContent />
    </Suspense>
  );
}
