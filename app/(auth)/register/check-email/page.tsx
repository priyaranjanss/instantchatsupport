"use client";

import { Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import AuthShell, { RegisterAside } from "@/components/auth/auth-shell";

/** Dedicated confirmation route, so refresh, back and shared links land on the check-email state. */
function CheckEmailContent() {
  const searchParams = useSearchParams();
  const email = searchParams.get("email") || "";
  const emailSent = searchParams.get("sent") !== "0";

  return (
    <AuthShell
      aside={<RegisterAside />}
      asideNote="Secure sign-up · Data encrypted in transit"
      title={emailSent ? "Check your email" : "Account created"}
      description="We sent a confirmation link. It expires in 24 hours."
      footer={
        <Link href="/login" className="font-medium text-primary hover:underline">
          Back to sign in
        </Link>
      }
    >
      <div className="space-y-4">
        {emailSent ? (
          <p className="rounded-md border border-border bg-muted/40 p-4 text-sm leading-6">
            Open the link we sent
            {email ? <> to <span className="font-medium text-foreground">{email}</span></> : ""}. Check spam if it is
            not in your inbox.
          </p>
        ) : (
          <Button asChild className="w-full">
            <Link href={`/verify-email?email=${encodeURIComponent(email)}`}>Request a confirmation link</Link>
          </Button>
        )}
        <Button asChild variant="outline" className="w-full">
          <Link href="/register">Use a different email</Link>
        </Button>
      </div>
    </AuthShell>
  );
}

export default function CheckEmailPage() {
  return (
    <Suspense fallback={null}>
      <CheckEmailContent />
    </Suspense>
  );
}
