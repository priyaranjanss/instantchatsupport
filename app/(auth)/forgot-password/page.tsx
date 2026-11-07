"use client";

import { useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import AuthShell from "@/components/auth/auth-shell";
import { Field } from "@/components/console/page";
import { FormError } from "@/components/ui/alert";
import { requestJson } from "@/lib/api-errors";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSuccess(false);
    setLoading(true);

    const { error: apiError } = await requestJson(
      "/api/auth/forgot-password",
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      },
      "Failed to send reset email"
    );

    if (apiError) {
      setError(apiError);
    } else {
      setSuccess(true);
    }
    setLoading(false);
  };

  return (
    <AuthShell
      title={success ? "Check your inbox" : "Reset your password"}
      description={
        success
          ? `If an account exists for ${email}, a reset link is on its way. It expires in one hour.`
          : "Enter the email you signed up with and we'll send you a link to choose a new password."
      }
      footer={
        <Link href="/login" className="font-medium text-primary hover:underline">
          Back to sign in
        </Link>
      }
    >
      {success ? (
        <Button variant="outline" className="w-full" onClick={() => setSuccess(false)}>
          Use a different email
        </Button>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          {error && <FormError>{error}</FormError>}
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
          <Button type="submit" disabled={loading} className="w-full">
            {loading ? "Sending…" : "Send reset link"}
          </Button>
        </form>
      )}
    </AuthShell>
  );
}
