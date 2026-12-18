"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PasswordInput } from "@/components/ui/password-input";
import { FormError } from "@/components/ui/alert";
import AuthShell, { RegisterAside } from "@/components/auth/auth-shell";
import { Field } from "@/components/console/page";
import { useRedirectIfAuthenticated } from "@/hooks/use-redirect-if-authenticated";
import { requestJson } from "@/lib/api-errors";
import { trackEvent } from "@/lib/ga";
import { AFTER_CONFIRM_PATH_KEY, isSafeReturnPath } from "@/lib/auth-navigation";

function RegisterPageContent() {
  useRedirectIfAuthenticated();
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextPath = searchParams.get("next");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [accountExists, setAccountExists] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    setError("");
    setAccountExists(false);
    setLoading(true);

    const { data, error: apiError } = await requestJson<{
      message?: string;
      emailSent?: boolean;
      accountExists?: boolean;
    }>(
      "/api/auth/register",
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, password }),
      },
      "Could not create the account. Try again."
    );

    if (apiError) {
      setAccountExists(Boolean(data?.accountExists));
      setError(apiError);
      setLoading(false);
      return;
    }

    trackEvent("signup");
    // Remember a trial or page the visitor asked for, so confirming the email
    // takes them there instead of making them choose again.
    try {
      if (isSafeReturnPath(nextPath)) {
        window.localStorage.setItem(AFTER_CONFIRM_PATH_KEY, nextPath.trim());
      } else {
        window.localStorage.removeItem(AFTER_CONFIRM_PATH_KEY);
      }
    } catch {
      // Storage can be blocked; the default landing page still works.
    }
    // A real route change: the URL and the screen move together, and refresh keeps the state.
    router.push(
      `/register/check-email?email=${encodeURIComponent(email)}&sent=${data?.emailSent === false ? "0" : "1"}`
    );
  };

  return (
    <AuthShell
      title="Create your account"
      aside={<RegisterAside />}
      asideNote="Secure sign-up · Data encrypted in transit"
      description="Set up your workspace in a minute. No credit card required."
      footer={
        <>
          Already have an account?{" "}
          <Link
            href={isSafeReturnPath(nextPath) ? `/login?next=${encodeURIComponent(nextPath)}` : "/login"}
            className="font-medium text-primary hover:underline"
          >
            Sign in
          </Link>
        </>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && <FormError>{error}</FormError>}
        {accountExists && (
          <p className="text-sm text-muted-foreground">
            <Link href="/login" className="font-medium text-primary hover:underline">
              Sign in
            </Link>
            {" or "}
            <Link href="/forgot-password" className="font-medium text-primary hover:underline">
              reset your password
            </Link>
            .
          </p>
        )}
        <Field label="Full name" htmlFor="name">
          <Input
            id="name"
            placeholder="Jane Doe"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
            autoComplete="name"
          />
        </Field>
        <Field label="Work email" htmlFor="email">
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
        <Field label="Password" htmlFor="password" hint="At least 8 characters.">
          <PasswordInput
            id="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            minLength={8}
            autoComplete="new-password"
          />
        </Field>
        <Button type="submit" disabled={loading} className="w-full">
          {loading ? "Creating account…" : "Create account"}
        </Button>
      </form>
    </AuthShell>
  );
}

export default function RegisterPage() {
  return (
    <Suspense fallback={null}>
      <RegisterPageContent />
    </Suspense>
  );
}
