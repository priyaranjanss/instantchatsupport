"use client";

import { useEffect, useState, useRef, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import AuthShell from "@/components/auth/auth-shell";
import { parseApiResponse } from "@/lib/api-errors";

function VerificationContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const tokenParam = searchParams.get("token");

  const [status, setStatus] = useState<"loading" | "success" | "error">("loading");
  const [message, setMessage] = useState("");
  const hasVerifiedRef = useRef(false);


  useEffect(() => {
    if (tokenParam && !hasVerifiedRef.current) {
      hasVerifiedRef.current = true;
      verifyEmailToken(tokenParam);
    } else if (!tokenParam) {
      setStatus("error");
      setMessage("Verification token is missing from the link.");
    }
  }, [tokenParam]);

  const verifyEmailToken = async (token: string) => {
    setStatus("loading");
    const response = await fetch("/api/auth/verify-email", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token }),
    });

    const { data, error: apiError } = await parseApiResponse<{
      success?: boolean;
      token?: string;
      error?: string;
      message?: string;
    }>(response, "Failed to verify email");

    if (apiError) {
      setStatus("error");
      setMessage(apiError);
      return;
    }

    const isVerified = data?.success === true || !!data?.token;
    if (!isVerified) {
      setStatus("error");
      setMessage("Failed to verify email token");
      return;
    }

    setStatus("success");
    setMessage(data?.message || "Email verified successfully!");
    if (data?.token) {
      setTimeout(() => router.push("/plans"), 2000);
    }
  };

  return (
    <AuthShell
      title={status === "loading" ? "Verifying your email" : status === "success" ? "Email verified" : "Verification failed"}
      description={
        status === "loading"
          ? "This only takes a moment."
          : status === "success"
            ? `${message} Next, choose a plan for your workspace.`
            : message
      }
      footer={
        <Link href="/login" className="font-medium text-primary hover:underline">
          Back to sign in
        </Link>
      }
    >
      {status === "loading" ? (
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin" /> Checking your link…
        </div>
      ) : status === "success" ? (
        <Button className="w-full" onClick={() => router.push("/plans")}>
          Choose a plan
        </Button>
      ) : (
        <Button asChild className="w-full">
          <Link href="/verify-email">Send a new link</Link>
        </Button>
      )}
    </AuthShell>
  );
}

export default function VerificationPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center">
          <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
        </div>
      }
    >
      <VerificationContent />
    </Suspense>
  );
}
