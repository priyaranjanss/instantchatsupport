"use client";

import { useEffect, useState, useRef, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import AuthShell from "@/components/auth/auth-shell";
import { parseApiResponse } from "@/lib/api-errors";
import { clearSessionCache } from "@/lib/client-auth";
import {
  AFTER_CONFIRM_PATH_KEY,
  DEFAULT_AFTER_CONFIRM_PATH,
  isSafeReturnPath,
} from "@/lib/auth-navigation";

function takeAfterConfirmPath(): string {
  try {
    const saved = window.localStorage.getItem(AFTER_CONFIRM_PATH_KEY);
    window.localStorage.removeItem(AFTER_CONFIRM_PATH_KEY);
    if (isSafeReturnPath(saved)) return saved.trim();
  } catch {
    // Storage can be blocked; fall through to the default.
  }
  return DEFAULT_AFTER_CONFIRM_PATH;
}

function VerificationContent() {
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
      setMessage("This link is incomplete. Request a new one.");
    }
  }, [tokenParam]);

  const verifyEmailToken = async (token: string) => {
    setStatus("loading");
    const response = await fetch("/api/auth/verify-email", {
      method: "POST",
      credentials: "same-origin",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token }),
    });

    const { data, error: apiError } = await parseApiResponse<{
      success?: boolean;
      token?: string;
      error?: string;
      message?: string;
    }>(response, "Could not confirm your email. Request a new link.");

    if (apiError) {
      setStatus("error");
      setMessage(apiError);
      return;
    }

    const isVerified = data?.success === true || !!data?.token;
    if (!isVerified) {
      setStatus("error");
      setMessage("This link has expired or was already used.");
      return;
    }

    setStatus("success");
    setMessage(data?.message || "Email confirmed.");
  };

  useEffect(() => {
    if (status !== "success") return;
    const timer = setTimeout(() => {
      clearSessionCache();
      window.location.assign(takeAfterConfirmPath());
    }, 1200);
    return () => clearTimeout(timer);
  }, [status]);

  return (
    <AuthShell
      title={status === "loading" ? "Confirming your email" : status === "success" ? "Email confirmed" : "Link not valid"}
      description={status === "loading" ? "Checking your link." : status === "error" ? message : undefined}
      footer={
        <Link href="/login" className="font-medium text-primary hover:underline">
          Back to sign in
        </Link>
      }
    >
      {status === "loading" ? (
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin" /> Confirming your link…
        </div>
      ) : status === "success" ? (
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin" /> Taking you to your dashboard.
        </div>
      ) : (
        <Button asChild className="w-full">
          <Link href="/verify-email">Request a new link</Link>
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
