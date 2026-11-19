"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PasswordInput } from "@/components/ui/password-input";
import { FormError } from "@/components/ui/alert";
import AuthShell, { RegisterAside } from "@/components/auth/auth-shell";
import { Field } from "@/components/console/page";
import { useRedirectIfAuthenticated } from "@/hooks/use-redirect-if-authenticated";
import { requestJson } from "@/lib/api-errors";

/**
 * Put ?sent=1 in the address bar right away. router.replace is a soft navigation that only updates the
 * URL after a server round trip, so the check-your-email screen was showing while the bar still said
 * /register. Next keeps useSearchParams in step with history.replaceState, so the screen follows too.
 */
function showSentUrl() {
  window.history.replaceState(null, "", "/register?sent=1");
}

function RegisterPageContent() {
  useRedirectIfAuthenticated();
  const searchParams = useSearchParams();
  const sent = searchParams.get("sent") === "1";
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [accountExists, setAccountExists] = useState(false);
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [successMessage, setSuccessMessage] = useState("");
  const [emailSent, setEmailSent] = useState(true);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    setError("");
    setAccountExists(false);
    setSuccess(false);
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

    setSuccess(true);
    showSentUrl();
    setEmailSent(data?.emailSent ?? true);
    setSuccessMessage(
      data?.message || "We sent a confirmation link. It expires in 24 hours."
    );
    setLoading(false);
  };

  const resetForm = () => {
    setSuccess(false);
    setName("");
    setEmail("");
    setPassword("");
    window.history.replaceState(null, "", "/register");
  };

  useEffect(() => {
    if (success && !sent) showSentUrl();
  }, [success, sent]);

  if (success || sent) {
    return (
      <AuthShell
        aside={<RegisterAside />}
        asideNote="Secure sign-up · Data encrypted in transit"
        title={emailSent ? "Check your email" : "Account created"}
        description={successMessage || "We sent a confirmation link. It expires in 24 hours."}
        footer={
          <Link href="/login" className="font-medium text-primary hover:underline">
            Back to sign in
          </Link>
        }
      >
        <div className="space-y-4">
          {emailSent ? (
            <p className="rounded-md border border-border bg-muted/40 p-4 text-sm leading-6">
              Open the link we sent{email ? <> to <span className="font-medium text-foreground">{email}</span></> : ""}. Check spam if it is
              not in your inbox.
            </p>
          ) : (
            <Button asChild className="w-full">
              <Link href={`/verify-email?email=${encodeURIComponent(email)}`}>Request a confirmation link</Link>
            </Button>
          )}
          <Button variant="outline" className="w-full" onClick={resetForm}>
            Use a different email
          </Button>
        </div>
      </AuthShell>
    );
  }

  return (
    <AuthShell
      title="Create your account"
      aside={<RegisterAside />}
      asideNote="Secure sign-up · Data encrypted in transit"
      description="Set up your workspace in a minute. No credit card required."
      footer={
        <>
          Already have an account?{" "}
          <Link href="/login" className="font-medium text-primary hover:underline">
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
