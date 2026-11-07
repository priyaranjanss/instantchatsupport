"use client";

import { useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PasswordInput } from "@/components/ui/password-input";
import { FormError } from "@/components/ui/alert";
import AuthShell, { RegisterAside } from "@/components/auth/auth-shell";
import { Field } from "@/components/console/page";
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
  const [emailSent, setEmailSent] = useState(true);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    setError("");
    setSuccess(false);
    setLoading(true);

    const { data, error: apiError } = await requestJson<{
      message?: string;
      emailSent?: boolean;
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
    setEmailSent(data?.emailSent ?? true);
    setSuccessMessage(
      data?.message || "Registration successful! Please check your email to verify your account."
    );
    setLoading(false);
  };

  const resetForm = () => {
    setSuccess(false);
    setName("");
    setEmail("");
    setPassword("");
  };

  if (success) {
    return (
      <AuthShell
        aside={<RegisterAside />}
        title={emailSent ? "Check your email" : "Account created"}
        description={successMessage}
        footer={
          <Link href="/login" className="font-medium text-primary hover:underline">
            Back to sign in
          </Link>
        }
      >
        <div className="space-y-4">
          {emailSent ? (
            <p className="rounded-md border border-border bg-muted/40 p-4 text-sm">
              We sent a verification link to <span className="font-medium">{email}</span>. Open it to activate your
              account.
            </p>
          ) : (
            <Button asChild className="w-full">
              <Link href={`/verify-email?email=${encodeURIComponent(email)}`}>Send verification link</Link>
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
