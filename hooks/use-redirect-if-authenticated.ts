"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { getClientPostLoginPath } from "@/lib/client-auth";

/** If a valid cookie session exists, leave guest auth pages for the app home. */
export function useRedirectIfAuthenticated() {
  const router = useRouter();

  useEffect(() => {
    getClientPostLoginPath().then((path) => {
      if (path) router.replace(path);
    });
  }, [router]);
}
