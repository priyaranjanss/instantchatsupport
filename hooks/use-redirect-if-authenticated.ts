"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { getClientPostLoginPath } from "@/lib/client-auth";

/** If already signed in (cookie session), send to app home. */
export function useRedirectIfAuthenticated() {
  const router = useRouter();

  useEffect(() => {
    const path = getClientPostLoginPath();
    if (!path) return;

    let cancelled = false;
    fetch("/api/subscription-check", { credentials: "include" })
      .then((res) => {
        if (!cancelled && res.ok) router.replace(path);
      })
      .catch(() => {});

    return () => {
      cancelled = true;
    };
  }, [router]);
}
