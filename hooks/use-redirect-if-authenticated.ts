"use client";

import { useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { getClientPostLoginPath } from "@/lib/client-auth";
import { isSafeReturnPath } from "@/lib/auth-navigation";

/** If a valid cookie session exists, leave guest auth pages for the app home. */
export function useRedirectIfAuthenticated() {
  const router = useRouter();
  const searchParams = useSearchParams();

  useEffect(() => {
    const next = searchParams.get("next");
    getClientPostLoginPath().then((path) => {
      if (!path) return;
      router.replace(isSafeReturnPath(next) ? next : path);
    });
  }, [router, searchParams]);
}
