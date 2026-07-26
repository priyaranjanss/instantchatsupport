"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { getClientPostLoginPath } from "@/lib/client-auth";

/** If a valid session token exists, leave guest auth pages for the app home. */
export function useRedirectIfAuthenticated() {
  const router = useRouter();

  useEffect(() => {
    const path = getClientPostLoginPath();
    if (path) router.replace(path);
  }, [router]);
}
