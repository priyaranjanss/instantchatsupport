"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { getClientPostLoginPath } from "@/lib/client-auth";

/**
 * Sends signed-in users to their app home without blocking the page render.
 * Uses replace so the auth/marketing page is not kept in history after redirect.
 */
export function useRedirectIfAuthenticated() {
  const router = useRouter();

  useEffect(() => {
    const path = getClientPostLoginPath();
    if (path) {
      router.replace(path);
    }
  }, [router]);
}
